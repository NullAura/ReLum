import { Container, FileJson2, Play, RotateCcw, ShieldAlert, Square, TerminalSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { labManifest } from '../../content/built-in/catalog';
import { Badge, ConnectionBadge } from '../../shared/components/Status';
import { getSeverityTone } from './labRuntime';
import { createUnavailableLabSnapshot, fetchLabRuntimeSnapshot, requestLabAction } from './labRuntimeClient';

const actionOptions = [
  { id: 'start', label: '启动', icon: Play },
  { id: 'stop', label: '停止', icon: Square },
  { id: 'reset', label: '重置', icon: RotateCcw },
  { id: 'logs', label: '日志计划', icon: TerminalSquare },
];

const safetyStatusLabels = {
  valid: '通过',
  blocked: '阻止',
};

export function LabManager() {
  const [snapshot, setSnapshot] = useState(() => createUnavailableLabSnapshot(labManifest));
  const [actionResult, setActionResult] = useState(null);
  const [runtimeError, setRuntimeError] = useState('');
  const report = snapshot.safetyReport;

  useEffect(() => {
    let active = true;

    fetchLabRuntimeSnapshot(labManifest.id)
      .then((nextSnapshot) => {
        if (!active) return;
        setSnapshot(nextSnapshot);
        setRuntimeError('');
      })
      .catch((error) => {
        if (!active) return;
        setSnapshot(createUnavailableLabSnapshot(labManifest, error.message));
        setRuntimeError(error.message);
      });

    return () => {
      active = false;
    };
  }, []);

async function handleAction(action) {
    try {
      const result = await requestLabAction(labManifest.id, action, { execute: true });
      setActionResult(result);
      setRuntimeError('');
    } catch (error) {
      setActionResult({
        action,
        dryRun: true,
        executed: false,
        reason: '本地服务未连接，未执行本次操作。',
        plan: snapshot.commandPlans[action],
      });
      setRuntimeError(error.message);
    }
  }

  return (
    <section className="view-page">
      <article className="lesson-document lab-document">
        <header className="lesson-doc-header">
          <span className="doc-breadcrumb">靶场 / 本地运行时</span>
          <div className="lab-title-row">
            <div>
              <h1>靶场</h1>
              <p>{snapshot.title}，用于启动、停止、重置和检查本机 Docker Compose 练习环境。</p>
            </div>
            <div className="lesson-meta compact-meta">
              <ConnectionBadge connection={snapshot.connection} />
              {runtimeError && <Badge tone="amber">本地服务未连接</Badge>}
            </div>
          </div>
          <div className="lesson-meta">
            <Badge tone={snapshot.status === 'healthy' ? 'lime' : 'amber'}>{snapshot.status}</Badge>
            <Badge>{snapshot.runtime}</Badge>
            <Badge>{snapshot.services.length} services</Badge>
            <Badge>{snapshot.install?.bindAddress || '127.0.0.1'}</Badge>
          </div>
        </header>

        <section className="task-reading">
          <div className="panel-header">
            <h3><TerminalSquare size={17} aria-hidden="true" /> 靶场操作</h3>
            <div className="action-toolbar">
              {actionOptions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    type="button"
                    className="ghost-btn"
                    key={action.id}
                    onClick={() => handleAction(action.id)}
                  >
                    <Icon size={14} />
                    {action.label}
                  </button>
                );
              })}
            </div>
          </div>
          <div className="command-grid">
            <div>
              <span className="caption">当前命令计划</span>
              <code className="command-preview">
                {(actionResult?.plan || snapshot.commandPlans.start).display}
              </code>
            </div>
            <div>
              <span className="caption">执行结果</span>
              <p className="ai-copy">
                {actionResult?.reason || '点击启动、停止、重置或日志后，本地服务会执行固定的 Compose 操作。'}
              </p>
              {actionResult?.execution?.stderr && (
                <code className="command-preview">{actionResult.execution.stderr}</code>
              )}
              {actionResult?.execution?.stdout && (
                <code className="command-preview">{actionResult.execution.stdout}</code>
              )}
            </div>
          </div>
        </section>

        <section className="task-reading">
          <h3><Container size={17} aria-hidden="true" /> 运行摘要</h3>
          <div className="lab-status-list">
            <div>
              <span>Docker</span>
              <Badge tone={snapshot.docker.available ? 'lime' : 'amber'}>{snapshot.docker.available ? '可用' : '不可用'}</Badge>
            </div>
            <div>
              <span>Compose</span>
              <Badge tone={snapshot.compose.available ? 'lime' : 'amber'}>{snapshot.compose.available ? '可用' : '不可用'}</Badge>
            </div>
            <div>
              <span>端口绑定</span>
              <Badge>{snapshot.install?.bindAddress || '127.0.0.1'}</Badge>
            </div>
            <div>
              <span>资源限制</span>
              <Badge>CPU {snapshot.install?.resourceCpu || '1'} / Memory 512MB</Badge>
            </div>
          </div>
        </section>

        <section className="task-reading disclosure-stack">
          <details className="disclosure-panel">
            <summary>
              <span><ShieldAlert size={17} aria-hidden="true" /> 安全检查</span>
              <Badge tone={report.status === 'valid' ? 'lime' : 'amber'}>
                {safetyStatusLabels[report.status] || report.status}
              </Badge>
            </summary>
            <div className="review-summary">
              <Badge>{report.serviceCount} 个服务</Badge>
              <Badge>{report.exposedPortCount} 个外部端口</Badge>
              <Badge>{report.healthCheckCount} 个健康检查</Badge>
            </div>
            <div className="review-list">
              {report.findings.map((finding) => (
                <div className="review-row" key={finding.id}>
                  <Badge tone={getSeverityTone(finding.severity)}>{finding.severity}</Badge>
                  <div>
                    <strong>{finding.title}</strong>
                    <p>{finding.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </details>

          <details className="disclosure-panel">
            <summary>
              <span><FileJson2 size={17} aria-hidden="true" /> 靶场配置摘要</span>
              <Badge>{labManifest.schemaVersion}</Badge>
            </summary>
            <pre className="manifest-preview">
{JSON.stringify({
  schemaVersion: labManifest.schemaVersion,
  id: snapshot.id,
  runtime: snapshot.runtime,
  composeFile: labManifest.composeFile,
  services: snapshot.services.map((service) => service.name),
  healthChecks: snapshot.healthChecks.map((check) => check.id),
  reset: snapshot.reset.strategy,
  safety: labManifest.safety,
}, null, 2)}
            </pre>
          </details>
        </section>
      </article>
    </section>
  );
}
