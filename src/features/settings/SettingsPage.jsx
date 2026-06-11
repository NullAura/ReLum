import { Bot, Cpu, History, ShieldCheck } from 'lucide-react';
import { Badge } from '../../shared/components/Status';
import { aiSettings, runtimeSettings } from './settingsModel';

export function SettingsPage({ progress }) {
  return (
    <section className="view-page">
      <div className="panel panel-pad">
        <div className="panel-header">
          <h2 className="section-title">Settings</h2>
          <span className="caption">本地运行时、AI、安全策略和审计日志</span>
        </div>

        <div className="board-grid">
          <section className="board-card">
            <h3><Cpu size={16} /> Runtime</h3>
            <p>Docker: {runtimeSettings.dockerPath}</p>
            <p>Compose: {runtimeSettings.composePath}</p>
            <p>端口范围：{runtimeSettings.defaultPortRange}</p>
            <div className="lesson-meta">
              <Badge>{runtimeSettings.defaultCpuLimit} CPU</Badge>
              <Badge>{runtimeSettings.defaultMemoryLimit}</Badge>
            </div>
          </section>

          <section className="board-card">
            <h3><Bot size={16} /> AI Tutor</h3>
            <p>默认 Provider：{aiSettings.defaultProvider}</p>
            <p>本地优先：{aiSettings.localFirst ? '开启' : '关闭'}</p>
            <p>发送前脱敏：{aiSettings.redactBeforeSend ? '开启' : '关闭'}</p>
            <div className="lesson-meta">
              <Badge tone="lime">Local first</Badge>
              <Badge>{aiSettings.maxContextTokens} tokens</Badge>
            </div>
          </section>

          <section className="board-card">
            <h3><ShieldCheck size={16} /> Safety Policy</h3>
            <p>Privileged：{runtimeSettings.allowPrivileged ? '允许' : '禁止'}</p>
            <p>Host network：{runtimeSettings.allowHostNetwork ? '允许' : '禁止'}</p>
            <p>Docker socket：{runtimeSettings.allowDockerSocketMount ? '允许' : '禁止'}</p>
            <div className="lesson-meta">
              <Badge tone="lime">Safe by default</Badge>
            </div>
          </section>
        </div>

        <div className="mini-panel">
          <h3><History size={17} /> Audit Log</h3>
          <div className="review-list">
            {progress.auditLog.slice(0, 8).map((event) => (
              <div className="review-row compact" key={event.id}>
                <Badge tone={event.severity === 'warning' ? 'amber' : 'cyan'}>{event.type}</Badge>
                <span>{event.message}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
