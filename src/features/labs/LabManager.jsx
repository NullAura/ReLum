import { Container, FileJson2, ShieldAlert } from 'lucide-react';
import { labManifest } from '../../content/built-in/catalog';
import { Badge } from '../../shared/components/Status';
import { analyzeLabManifest, getSeverityTone } from './labRuntime';

export function LabManager() {
  const report = analyzeLabManifest(labManifest);

  return (
    <section className="view-page">
      <div className="panel panel-pad">
        <div className="panel-header">
          <h2 className="section-title"><Container size={18} /> Labs</h2>
          <button type="button" className="primary-btn">添加 Docker/Compose 靶场</button>
        </div>

        <div className="board-grid labs-grid">
          <article className="board-card">
            <h3>{labManifest.title}</h3>
            <p>Manifest 驱动，声明服务、端口、健康检查、重置策略和安全边界。</p>
            <div className="lesson-meta">
              <Badge tone="lime">{labManifest.status}</Badge>
              <Badge>{labManifest.runtime}</Badge>
              <Badge>{labManifest.services.length} services</Badge>
            </div>
          </article>
          <article className="board-card">
            <h3>Compose 导入向导</h3>
            <p>解析 services、ports、volumes、privileged、host network 和 Docker socket 风险项。</p>
            <div className="lesson-meta">
              <Badge tone="cyan">Wizard</Badge>
              <Badge>Safety Review</Badge>
            </div>
          </article>
          <article className="board-card">
            <h3>运行时策略</h3>
            <p>默认隔离网络、禁止 Docker socket、自动端口、CPU 1、Memory 512MB。</p>
            <div className="lesson-meta">
              <Badge tone="lime">Safe by default</Badge>
            </div>
          </article>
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
  id: labManifest.id,
  runtime: labManifest.runtime,
  services: labManifest.services.map((service) => service.name),
  reset: labManifest.reset.strategy,
  safety: labManifest.safety,
}, null, 2)}
            </pre>
          </div>
        </div>
      </div>
    </section>
  );
}
