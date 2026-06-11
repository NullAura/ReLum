import { Container, FileJson2, Play, RotateCcw, ShieldAlert, Square, TerminalSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { labManifest } from '../../content/built-in/catalog';
import { Badge } from '../../shared/components/Status';
import { getSeverityTone } from './labRuntime';
import { createStaticLabSnapshot, fetchLabRuntimeSnapshot, requestLabAction } from './labRuntimeClient';

const actionOptions = [
  { id: 'start', label: '启动', icon: Play },
  { id: 'stop', label: '停止', icon: Square },
  { id: 'reset', label: '重置', icon: RotateCcw },
  { id: 'logs', label: '日志计划', icon: TerminalSquare },
];

export function LabManager() {
  const [snapshot, setSnapshot] = useState(() => createStaticLabSnapshot(labManifest));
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
        setSnapshot(createStaticLabSnapshot(labManifest));
        setRuntimeError(error.message);
      });

    return () => {
      active = false;
    };
  }, []);

  async function handleAction(action) {
    try {
      const result = await requestLabAction(labManifest.id, action);
      setActionResult(result);
      setRuntimeError('');
    } catch (error) {
      setActionResult({
        action,
        dryRun: true,
        executed: false,
        reason: 'Local API 未连接，显示前端静态命令计划。',
        plan: snapshot.commandPlans[action],
      });
      setRuntimeError(error.message);
    }
  }

  return (
    <section className="view-page">
      <div className="panel panel-pad">
        <div className="panel-header">
          <h2 className="section-title"><Container size={18} /> Labs</h2>
          <div className="lesson-meta compact-meta">
            <Badge tone={snapshot.connection === 'local-api' ? 'lime' : 'amber'}>
              {snapshot.connection === 'local-api' ? 'Local API' : 'Static fallback'}
            </Badge>
            {runtimeError && <Badge tone="amber">API offline</Badge>}
          </div>
        </div>

        <div className="board-grid labs-grid">
          <article className="board-card">
            <h3>{snapshot.title}</h3>
            <p>Manifest 驱动，声明服务、端口、健康检查、重置策略和安全边界。</p>
            <div className="lesson-meta">
              <Badge tone={snapshot.status === 'healthy' ? 'lime' : 'amber'}>{snapshot.status}</Badge>
              <Badge>{snapshot.runtime}</Badge>
              <Badge>{snapshot.services.length} services</Badge>
            </div>
          </article>
          <article className="board-card">
            <h3>本机运行时探测</h3>
            <p>Local API 探测 Docker 与 Compose，不在前端拼接或执行 shell 命令。</p>
            <div className="lesson-meta">
              <Badge tone={snapshot.docker.available ? 'lime' : 'amber'}>Docker</Badge>
              <Badge tone={snapshot.compose.available ? 'lime' : 'amber'}>Compose</Badge>
            </div>
          </article>
          <article className="board-card">
            <h3>运行时策略</h3>
            <p>默认隔离网络、禁止 Docker socket、自动端口、CPU {snapshot.install?.resourceCpu || '1'}、Memory 512MB。</p>
            <div className="lesson-meta">
              <Badge tone="lime">Safe by default</Badge>
              <Badge>{snapshot.install?.bindAddress || '127.0.0.1'}</Badge>
            </div>
          </article>
        </div>

        <div className="mini-panel">
          <div className="panel-header">
            <h3><TerminalSquare size={17} aria-hidden="true" /> Lab 操作计划</h3>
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
              <span className="caption">执行策略</span>
              <p className="ai-copy">
                {actionResult?.reason || '默认 dry-run，Local API 返回命令计划和安全审查结果，真实执行将在后端受控开启。'}
              </p>
            </div>
          </div>
        </div>

        <div className="two-column-section">
          <div className="mini-panel">
            <h3><ShieldAlert size={17} aria-hidden="true" /> Manifest 安全审查</h3>
            <div className="review-summary">
              <Badge tone={report.status === 'valid' ? 'lime' : 'amber'}>{report.status}</Badge>
              <Badge>{report.serviceCount} services</Badge>
              <Badge>{report.exposedPortCount} exposed ports</Badge>
              <Badge>{report.healthCheckCount} health checks</Badge>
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
          </div>

          <div className="mini-panel">
            <h3><FileJson2 size={17} aria-hidden="true" /> Lab Manifest 摘要</h3>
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
          </div>
        </div>
      </div>
    </section>
  );
}
