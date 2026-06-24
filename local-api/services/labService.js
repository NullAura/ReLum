import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { labManifest } from '../../src/content/built-in/catalog.js';
import { createLabRuntimeSnapshot, getComposeCommandPlan, LAB_ACTIONS } from '../../src/features/labs/labRuntime.js';
import { getEffectiveLocalSettings } from './runtimeConfigService.js';

const serviceDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(serviceDir, '..', '..');
const labs = [labManifest];

function findLab(labId) {
  const lab = labs.find((item) => item.id === labId);

  if (!lab) {
    const error = new Error(`Unknown lab: ${labId}`);
    error.statusCode = 404;
    throw error;
  }

  return lab;
}

function splitCommandLine(commandLine) {
  return String(commandLine || '').trim().split(/\s+/).filter(Boolean);
}

function detectCommand(commandLine, args = []) {
  const commandParts = splitCommandLine(commandLine);
  const executable = commandParts[0] || commandLine;
  const result = spawnSync(executable, [...commandParts.slice(1), ...args], { encoding: 'utf8' });

  if (result.error) {
    return {
      command: commandLine,
      available: false,
      detail: result.error.code || result.error.message,
    };
  }

  return {
    command: commandLine,
    available: result.status === 0,
    detail: (result.stdout || result.stderr || '').trim(),
  };
}

function truncateOutput(value) {
  return String(value || '').slice(0, 6000);
}

function parseComposePsOutput(output) {
  const trimmed = output.trim();
  if (!trimmed) return [];

  try {
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return trimmed
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  }
}

function normalizeServiceStatus(row) {
  const state = String(row.State || row.Status || '').toLowerCase();
  const health = String(row.Health || '').toLowerCase();

  if (health.includes('unhealthy')) return 'unhealthy';
  if (health.includes('healthy')) return 'healthy';
  if (state.includes('running')) return 'running';
  if (state.includes('exit')) return 'exited';
  return state || 'unknown';
}

function detectComposeProject(manifest, runtimeSettings) {
  const plan = getComposeCommandPlan(manifest, 'start', runtimeSettings);
  const composeArgs = plan.args.slice(0, -2);
  const result = spawnSync(plan.executable, [...composeArgs, 'ps', '--format', 'json'], {
    cwd: projectRoot,
    encoding: 'utf8',
  });

  if (result.error) {
    return {
      status: 'not-running',
      detail: result.error.code || result.error.message,
      services: [],
      serviceStatuses: {},
    };
  }

  if (result.status !== 0) {
    return {
      status: 'not-running',
      detail: (result.stderr || result.stdout || '').trim(),
      services: [],
      serviceStatuses: {},
    };
  }

  const rows = parseComposePsOutput(result.stdout || '');
  const serviceStatuses = Object.fromEntries(
    rows.map((row) => [row.Service, {
      status: normalizeServiceStatus(row),
      raw: row,
    }]),
  );
  const expectedServices = manifest.services.map((service) => service.name);
  const runningServices = expectedServices.filter((service) => ['healthy', 'running'].includes(serviceStatuses[service]?.status));

  if (!rows.length) {
    return {
      status: 'not-running',
      detail: 'No Compose services are running for this project.',
      services: rows,
      serviceStatuses,
    };
  }

  if (runningServices.length === expectedServices.length) {
    return {
      status: 'healthy',
      detail: `${runningServices.length}/${expectedServices.length} services running.`,
      services: rows,
      serviceStatuses,
    };
  }

  return {
    status: runningServices.length > 0 ? 'partial' : 'stopped',
    detail: `${runningServices.length}/${expectedServices.length} services running.`,
    services: rows,
    serviceStatuses,
  };
}

export function detectDockerEnvironment() {
  const settings = getEffectiveLocalSettings();

  return {
    docker: detectCommand(settings.runtime.dockerPath, ['--version']),
    compose: detectCommand(settings.runtime.composePath, ['version']),
  };
}

export function listLabs() {
  return labs.map((lab) => ({
    id: lab.id,
    title: lab.title,
    runtime: lab.runtime,
    composeFile: lab.composeFile,
    services: lab.services.length,
    status: lab.status,
  }));
}

export function getLabRuntimeSnapshot(labId) {
  const lab = findLab(labId);
  const settings = getEffectiveLocalSettings();
  const environment = detectDockerEnvironment();
  const composeProject = environment.docker.available && environment.compose.available
    ? detectComposeProject(lab, settings.runtime)
    : { status: 'not-ready', detail: 'Docker or Compose is unavailable.', services: [], serviceStatuses: {} };

  return createLabRuntimeSnapshot(lab, {
    connection: 'local-api',
    docker: environment.docker,
    compose: environment.compose,
    status: composeProject.status,
    composeProject,
    serviceStatuses: composeProject.serviceStatuses,
    runtimeSettings: settings.runtime,
  });
}

export function planLabAction(labId, action) {
  const lab = findLab(labId);

  if (!LAB_ACTIONS.includes(action)) {
    const error = new Error(`Unsupported action: ${action}`);
    error.statusCode = 400;
    throw error;
  }

  const snapshot = getLabRuntimeSnapshot(labId);
  const settings = getEffectiveLocalSettings();
  const plan = getComposeCommandPlan(lab, action, settings.runtime);
  const blocked = snapshot.safetyReport.status === 'blocked';

  return {
    labId,
    action,
    executed: false,
    dryRun: true,
    blocked,
    reason: blocked ? '安全检查阻止了本次操作。' : '当前只生成操作计划；真实执行需要在本地服务中开启受控执行。',
    projectRoot,
    plan: { ...plan, cwd: projectRoot },
    safetyReport: snapshot.safetyReport,
    docker: snapshot.docker,
    compose: snapshot.compose,
  };
}

export function runLabAction(labId, action, options = {}) {
  const planned = planLabAction(labId, action);

  if (!options.execute) {
    return planned;
  }

  if (planned.blocked) {
    return planned;
  }

  if (!planned.docker.available || !planned.compose.available) {
    return {
      ...planned,
      reason: 'Docker 或 Compose 不可用，未执行本次操作。',
      execution: {
        status: null,
        stdout: '',
        stderr: planned.docker.available ? planned.compose.detail : planned.docker.detail,
      },
    };
  }

  const result = spawnSync(planned.plan.executable, planned.plan.args, {
    cwd: projectRoot,
    encoding: 'utf8',
    timeout: action === 'start' ? 180000 : 60000,
  });

  const succeeded = !result.error && result.status === 0;

  return {
    ...planned,
    executed: true,
    dryRun: false,
    succeeded,
    reason: succeeded ? '本地服务已执行该 Compose 操作。' : 'Compose 操作执行失败，请查看输出。',
    execution: {
      status: result.status,
      signal: result.signal,
      stdout: truncateOutput(result.stdout),
      stderr: truncateOutput(result.stderr || result.error?.message),
    },
  };
}
