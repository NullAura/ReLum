import { ShieldAlert } from 'lucide-react';
import { cases } from '../../content/built-in/catalog';
import { Badge } from '../../shared/components/Status';

export function CaseBoard() {
  return (
    <section className="view-page">
      <div className="panel panel-pad">
        <div className="panel-header">
          <h2 className="section-title"><ShieldAlert size={18} /> Blue Team Cases</h2>
          <span className="caption">证据、时间线、IOC、检测规则和报告</span>
        </div>
        <div className="board-grid">
          {cases.map((item) => (
            <article className="board-card" key={item.id}>
              <h3>{item.title}</h3>
              <p>证据：{item.evidence.join(' / ')}</p>
              <p>任务：{item.tasks.join('；')}</p>
              <div className="lesson-meta">
                <Badge tone={item.severity === 'High' ? 'amber' : 'cyan'}>{item.severity}</Badge>
                <Badge>{item.evidence.length} evidence</Badge>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
