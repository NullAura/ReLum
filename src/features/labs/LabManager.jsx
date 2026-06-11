import { Container } from 'lucide-react';
import { lab } from '../../content/built-in/catalog';
import { Badge } from '../../shared/components/Status';

export function LabManager() {
  return (
    <section className="view-page">
      <div className="panel panel-pad">
        <div className="panel-header">
          <h2 className="section-title"><Container size={18} /> Labs</h2>
          <button type="button" className="primary-btn">添加 Docker/Compose 靶场</button>
        </div>
        <div className="board-grid">
          <article className="board-card">
            <h3>{lab.title}</h3>
            <p>Manifest 驱动，声明服务、端口、健康检查、重置策略和安全边界。</p>
            <div className="lesson-meta">
              <Badge tone="lime">{lab.status}</Badge>
              <Badge>{lab.runtime}</Badge>
              <Badge>{lab.services.length} services</Badge>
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
      </div>
    </section>
  );
}
