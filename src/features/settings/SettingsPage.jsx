import { Bot, Cpu, Database, History, PlugZap, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { labManifest, lesson } from '../../content/built-in/catalog';
import { Badge, ConnectionBadge } from '../../shared/components/Status';
import { createUnavailableAuditReport, fetchAuditReport } from './auditClient';
import { createUnavailableAiRegistryReport, fetchAiRegistryReport, requestAiProviderCheck } from './aiRegistryClient';
import { createUnavailableRuntimeReport, fetchRuntimeConfigReport } from './runtimeConfigClient';

const providerKindLabels = {
  local: '本地',
  cloud: '云端',
  custom: '自定义',
};

const providerStatusLabels = {
  configured: '可用',
  'needs-config': '待配置',
  missing: '待配置',
};

const auditTypeLabels = {
  TASK_COMPLETED: '旧任务记录',
  HINT_UNLOCKED: '提示解锁',
  FLAG_SUBMITTED: 'Flag 提交',
  LAB_STARTED: '靶场启动',
  LAB_ACTION_PLANNED: '靶场计划',
  LAB_ACTION_EXECUTED: '靶场执行',
  LAB_ACTION_BLOCKED: '安全阻断',
  REPORT_SAVED: '复盘保存',
  AI_PROVIDER_CHECK: 'AI 检查',
  AI_CHAT_COMPLETED: 'AI 响应',
  AI_CHAT_FALLBACK: 'AI 离线响应',
};

function getProviderEndpointLabel(provider) {
  if (provider.baseUrl) return provider.baseUrl;
  if (provider.baseUrlSource === 'missing') return '未配置服务地址';
  return provider.baseUrlSource;
}

function getAuditMessage(event) {
  if (event.type === 'TASK_COMPLETED') {
    const taskId = event.message.match(/^完成任务\s+(.+)$/)?.[1];
    const taskTitle = lesson.tasks.find((task) => task.id === taskId)?.title;
    return taskTitle ? `旧记录：${taskTitle}` : event.message;
  }

  if (event.type === 'HINT_UNLOCKED') {
    return event.message.replace('解锁 hint-1', '解锁提示：观察响应长度和登录状态。');
  }

  if (event.type === 'LAB_STARTED') {
    return event.message.replace('启动 lab-web-sqli-basic', `启动 ${labManifest.title}`);
  }

  return event.message;
}

function formatBoolean(value) {
  if (typeof value !== 'boolean') return '未读取';
  return value ? '开启' : '关闭';
}

function formatBytes(value) {
  if (!Number.isFinite(value)) return '0 B';
  if (value < 1024) return `${value} B`;
  if (value < 1024 * 1024) return `${(value / 1024).toFixed(1)} KB`;
  return `${(value / 1024 / 1024).toFixed(1)} MB`;
}

function formatDate(value) {
  if (!value) return '未创建';
  return new Date(value).toLocaleString('zh-CN');
}

function getStorageTone(record) {
  if (!record.exists) return 'amber';
  return 'lime';
}

export function SettingsPage() {
  const [runtimeReport, setRuntimeReport] = useState(() => createUnavailableRuntimeReport());
  const [aiRegistry, setAiRegistry] = useState(() => createUnavailableAiRegistryReport());
  const [auditReport, setAuditReport] = useState(() => createUnavailableAuditReport());
  const [aiError, setAiError] = useState('');
  const [runtimeError, setRuntimeError] = useState('');
  const [providerCheck, setProviderCheck] = useState(null);

  useEffect(() => {
    let active = true;

    fetchRuntimeConfigReport()
      .then((report) => {
        if (!active) return;
        setRuntimeReport(report);
        setRuntimeError('');
      })
      .catch((error) => {
        if (!active) return;
        setRuntimeReport(createUnavailableRuntimeReport(error.message));
        setRuntimeError(error.message);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    fetchAiRegistryReport()
      .then((report) => {
        if (!active) return;
        setAiRegistry(report);
        setAiError('');
      })
      .catch((error) => {
        if (!active) return;
        setAiRegistry(createUnavailableAiRegistryReport(error.message));
        setAiError(error.message);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;

    fetchAuditReport()
      .then((report) => {
        if (!active) return;
        setAuditReport(report);
      })
      .catch((error) => {
        if (!active) return;
        setAuditReport(createUnavailableAuditReport(error.message));
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleProviderCheck(providerId) {
    try {
      setProviderCheck(await requestAiProviderCheck(providerId));
      setAiError('');
    } catch (error) {
      setProviderCheck({
        providerId,
        dryRun: true,
        canConnect: false,
        reason: `本地服务未连接：${error.message}`,
      });
      setAiError(error.message);
    }
  }

  const runtime = runtimeReport.runtime;
  const runtimeSettings = runtimeReport.config.effective.runtime || {};
  const aiSettings = runtimeReport.ai || {};
  const securitySettings = runtimeReport.security || {};
  const configRecord = runtimeReport.config;

  return (
    <section className="view-page">
      <div className="panel panel-pad">
        <div className="panel-header">
          <h2 className="section-title">设置</h2>
          <div className="lesson-meta compact-meta">
            <ConnectionBadge connection={runtimeReport.connection} />
            <ConnectionBadge connection={aiRegistry.connection} />
            {runtimeError && <Badge tone="amber">运行时未连接</Badge>}
            {aiError && <Badge tone="amber">模型服务未连接</Badge>}
          </div>
        </div>

        <div className="board-grid">
          <section className="board-card">
            <h3><Cpu size={16} /> 运行时</h3>
            <p>Docker: {runtime.docker.resolvedPath || runtime.docker.command || '未检测'}</p>
            <p>Compose: {runtime.compose.command || '未检测'}</p>
            <p>端口范围：{runtime.portRange || runtimeSettings.defaultPortRange || '未读取'}</p>
            <div className="lesson-meta">
              <Badge tone={runtime.docker.available ? 'lime' : 'amber'}>
                Docker {runtime.docker.available ? '可用' : '不可用'}
              </Badge>
              <Badge tone={runtime.compose.available ? 'lime' : 'amber'}>
                Compose {runtime.compose.available ? '可用' : '不可用'}
              </Badge>
              <Badge>{runtime.resourceLimits?.cpu || runtimeSettings.defaultCpuLimit || '-'} CPU</Badge>
              <Badge>{runtime.resourceLimits?.memory || runtimeSettings.defaultMemoryLimit || '-'}</Badge>
            </div>
          </section>

          <section className="board-card">
            <h3><Bot size={16} /> AI 助手</h3>
            <p>默认接入：{aiSettings.defaultProvider || aiRegistry.defaultProviderId || '未读取'}</p>
            <p>本地优先：{formatBoolean(aiSettings.localFirst)}</p>
            <p>发送前脱敏：{formatBoolean(aiSettings.redactBeforeSend)}</p>
            <div className="lesson-meta">
              <Badge tone={aiSettings.localFirst ? 'lime' : 'amber'}>{aiSettings.localFirst ? '本地优先' : '未启用本地优先'}</Badge>
              <Badge>{aiSettings.maxContextTokens || '-'} tokens</Badge>
              <Badge>{aiRegistry.summary.total} 个接入项</Badge>
            </div>
          </section>

          <section className="board-card">
            <h3><ShieldCheck size={16} /> 安全策略</h3>
            <p>特权容器：{securitySettings.allowPrivileged ? '允许' : '禁止'}</p>
            <p>主机网络：{securitySettings.allowHostNetwork ? '允许' : '禁止'}</p>
            <p>Docker socket：{securitySettings.allowDockerSocketMount ? '允许' : '禁止'}</p>
            <div className="lesson-meta">
              <Badge tone={!securitySettings.allowPrivileged && !securitySettings.allowHostNetwork && !securitySettings.allowDockerSocketMount ? 'lime' : 'amber'}>
                {!securitySettings.allowPrivileged && !securitySettings.allowHostNetwork && !securitySettings.allowDockerSocketMount ? '隔离开启' : '需复核'}
              </Badge>
            </div>
          </section>
        </div>

        <div className="mini-panel">
          <div className="panel-header">
            <h3><Database size={17} /> 本机配置与存储</h3>
            <div className="lesson-meta compact-meta">
              <Badge>{runtimeReport.storage.mode}</Badge>
              <Badge>{configRecord.source}</Badge>
            </div>
          </div>
          <div className="command-grid">
            <div>
              <span className="caption">配置文件</span>
              <code className="command-preview">{configRecord.path || '本地 API 未连接'}</code>
              <p className="ai-copy">
                {configRecord.exists
                  ? `已读取，更新时间 ${formatDate(configRecord.updatedAt)}`
                  : configRecord.error || '未创建配置文件，当前使用默认值和环境变量。'}
              </p>
            </div>
            <div>
              <span className="caption">Local API</span>
              <code className="command-preview">
                {runtimeReport.localApi.pid ? `pid ${runtimeReport.localApi.pid} · ${runtimeReport.localApi.node}` : '未连接'}
              </code>
              <p className="ai-copy">{runtimeReport.localApi.dataDir || '无法读取数据目录。'}</p>
            </div>
          </div>
          <div className="review-list" style={{ marginTop: 12 }}>
            {runtimeReport.storage.records.map((record) => (
              <div className="review-row compact" key={record.id}>
                <Badge tone={getStorageTone(record)}>{record.mode}</Badge>
                <span>
                  {record.label}
                  <small>{record.path} · {record.exists ? `${record.fileCount} 文件 / ${formatBytes(record.byteSize)} / ${formatDate(record.updatedAt)}` : '未创建'}</small>
                </span>
              </div>
            ))}
            {!runtimeReport.storage.records.length && (
              <p className="ai-copy">本地 API 未连接，无法读取磁盘存储记录。</p>
            )}
          </div>
        </div>

        <div className="mini-panel">
          <div className="panel-header">
            <h3><PlugZap size={17} /> 模型接入</h3>
            <div className="lesson-meta compact-meta">
              <Badge tone="lime">{aiRegistry.summary.local} 本地</Badge>
              <Badge>{aiRegistry.summary.cloud} 云端</Badge>
              <Badge>{aiRegistry.summary.configured} 已配置</Badge>
            </div>
          </div>
          <div className="provider-grid">
            {aiRegistry.providers.map((provider) => (
              <article className="provider-card" key={provider.id}>
                <div className="provider-card-head">
                  <div>
                    <strong>{provider.name}</strong>
                    <span>{provider.protocol}</span>
                  </div>
                  <Badge tone={provider.status === 'configured' ? 'lime' : 'amber'}>
                    {providerStatusLabels[provider.status] || provider.status}
                  </Badge>
                </div>
                <p>{getProviderEndpointLabel(provider)}</p>
                <div className="lesson-meta">
                  <Badge>{providerKindLabels[provider.kind] || provider.kind}</Badge>
                  <Badge>{provider.secretEnv ? provider.secretEnv : '无需密钥'}</Badge>
                </div>
                <button
                  type="button"
                  className="ghost-btn"
                  onClick={() => handleProviderCheck(provider.id)}
                >
                  检查连接计划
                </button>
              </article>
            ))}
          </div>
          {!aiRegistry.providers.length && (
            <p className="ai-copy">本地 API 未连接，无法读取 AI Provider 注册表和环境变量配置状态。</p>
          )}
          {providerCheck && (
            <div className="command-grid" style={{ marginTop: 12 }}>
              <div>
                <span className="caption">检查目标</span>
                <code className="command-preview">{providerCheck.target || providerCheck.providerId}</code>
              </div>
              <div>
                <span className="caption">结果</span>
                <p className="ai-copy">{providerCheck.reason}</p>
              </div>
            </div>
          )}
        </div>

        <div className="mini-panel">
          <div className="panel-header">
            <h3><History size={17} /> 审计日志</h3>
            <div className="lesson-meta compact-meta">
              <ConnectionBadge connection={auditReport.connection} />
              <Badge>{auditReport.storage.mode}</Badge>
            </div>
          </div>
          <div className="review-list">
            {auditReport.events.slice(0, 8).map((event) => (
              <div className="review-row compact" key={event.id}>
                <Badge tone={event.severity === 'warning' ? 'amber' : 'cyan'}>
                  {auditTypeLabels[event.type] || event.type}
                </Badge>
                <span>{getAuditMessage(event)}</span>
              </div>
            ))}
            {!auditReport.events.length && (
              <p className="ai-copy">暂无审计事件。启动靶场、提交 Flag 或保存复盘后会记录到本机审计日志。</p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
