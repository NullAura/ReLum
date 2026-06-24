export const LAB_ACTIONS = ['start', 'stop', 'reset', 'logs'];

function splitCommandLine(commandLine) {
  return String(commandLine || '').trim().split(/\s+/).filter(Boolean);
}

export function analyzeLabManifest(manifest) {
  const findings = [];

  if (!manifest.healthChecks?.length) {
    findings.push({
      id: 'NO_HEALTH_CHECK',
      severity: 'medium',
      title: '未配置健康检查',
      detail: 'Running 不能等同于 Healthy，建议至少配置 HTTP 或 TCP 检查。',
    });
  }

  if (manifest.safety?.hostNetwork) {
    findings.push({
      id: 'HOST_NETWORK',
      severity: 'high',
      title: '启用了 host network',
      detail: 'host network 会扩大靶场暴露范围，默认应阻止。',
    });
  }

  if (manifest.safety?.privileged) {
    findings.push({
      id: 'PRIVILEGED_CONTAINER',
      severity: 'high',
      title: '启用了 privileged 容器',
      detail: 'privileged 会显著提高逃逸风险，需要管理员确认。',
    });
  }

  if (manifest.safety?.dockerSocketMount) {
    findings.push({
      id: 'DOCKER_SOCKET',
      severity: 'critical',
      title: '挂载 Docker Socket',
      detail: 'Docker socket 等同于宿主机控制权，默认禁止保存。',
    });
  }

  for (const volume of manifest.safety?.hostVolumes || []) {
    findings.push({
      id: `HOST_VOLUME_${volume.target}`,
      severity: volume.readOnly ? 'low' : 'medium',
      title: volume.readOnly ? '只读宿主机挂载' : '可写宿主机挂载',
      detail: `${volume.source} -> ${volume.target}${volume.readOnly ? ' (read-only)' : ''}`,
    });
  }

  if (manifest.safety?.allowOutbound) {
    findings.push({
      id: 'ALLOW_OUTBOUND',
      severity: 'medium',
      title: '允许外联',
      detail: '本地学习靶场默认应禁止不必要外联。',
    });
  }

  return {
    status: findings.some((finding) => finding.severity === 'critical' || finding.severity === 'high') ? 'blocked' : 'valid',
    findings,
    serviceCount: manifest.services.length,
    exposedPortCount: manifest.ports.filter((port) => port.host !== 'internal').length,
    healthCheckCount: manifest.healthChecks.length,
  };
}

export function getSeverityTone(severity) {
  if (severity === 'critical' || severity === 'high') return 'amber';
  if (severity === 'medium') return 'cyan';
  return 'lime';
}

export function getComposeCommandPlan(manifest, action, runtimeSettings = {}) {
  const actionArgs = {
    start: ['up', '-d'],
    stop: ['stop'],
    reset: ['down', '--volumes', '--remove-orphans'],
    logs: ['logs', '--tail', '80'],
  }[action];

  if (!actionArgs) {
    throw new Error(`Unsupported lab action: ${action}`);
  }

  const composeParts = splitCommandLine(runtimeSettings.composePath || 'docker compose');
  const executable = composeParts[0] || runtimeSettings.dockerPath || 'docker';
  const composeArgs = composeParts.length > 1 ? composeParts.slice(1) : ['compose'];
  const args = [...composeArgs, '-p', manifest.project, '-f', manifest.composeFile, ...actionArgs];

  return {
    action,
    executable,
    args,
    display: [executable, ...args].join(' '),
    composeFile: manifest.composeFile,
    cwd: '.',
  };
}

export function createLabCommandPlans(manifest, runtimeSettings = {}) {
  return Object.fromEntries(
    LAB_ACTIONS.map((action) => [action, getComposeCommandPlan(manifest, action, runtimeSettings)]),
  );
}

export function createLabRuntimeSnapshot(manifest, options = {}) {
  const safetyReport = analyzeLabManifest(manifest);
  const docker = options.docker || { available: false, detail: '本地服务未连接' };
  const compose = options.compose || { available: false, detail: '本地服务未连接' };
  const serviceStatuses = options.serviceStatuses || {};
  const status = options.status || 'not-ready';

  return {
    id: manifest.id,
    title: manifest.title,
    runtime: manifest.runtime,
    status,
    uptime: status === 'healthy' ? options.uptime || 'not-tracked' : 'not-running',
    connection: options.connection || 'unavailable',
    generatedAt: options.generatedAt || new Date().toISOString(),
    docker,
    compose,
    composeProject: options.composeProject || { services: [], detail: '未读取 Compose project 状态' },
    install: manifest.install,
    services: manifest.services.map((service) => ({
      ...service,
      status: serviceStatuses[service.name]?.status || 'unknown',
      bind: manifest.ports.find((port) => port.service === service.name)?.bind,
    })),
    healthChecks: manifest.healthChecks.map((check) => ({
      ...check,
      status: status === 'healthy' ? 'passing' : 'pending',
    })),
    reset: manifest.reset,
    safetyReport,
    commandPlans: createLabCommandPlans(manifest, options.runtimeSettings),
  };
}
