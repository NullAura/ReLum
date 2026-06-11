import { Boxes, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';
import { Badge } from '../../shared/components/Status';
import { validateContentPack } from './contentRegistry';

export function ContentPackPage() {
  const report = validateContentPack();

  return (
    <section className="view-page">
      <div className="panel panel-pad">
        <div className="panel-header">
          <h2 className="section-title"><Boxes size={18} /> Content Packs</h2>
          <button type="button" className="primary-btn">导入内容包</button>
        </div>

        <div className="two-column-section">
          <div className="mini-panel">
            <h3><FileCheck2 size={17} aria-hidden="true" /> {report.pack.name}</h3>
            <p className="ai-copy">{report.pack.description}</p>
            <div className="lesson-meta">
              <Badge tone="lime">{report.status}</Badge>
              <Badge>{report.pack.version}</Badge>
              <Badge>{report.pack.license}</Badge>
            </div>

            <div className="content-pack-stats">
              <div><strong>{report.summary.pathCount}</strong><span>Paths</span></div>
              <div><strong>{report.summary.lessonCount}</strong><span>Lessons</span></div>
              <div><strong>{report.summary.challengeCount}</strong><span>Challenges</span></div>
              <div><strong>{report.summary.labCount}</strong><span>Labs</span></div>
              <div><strong>{report.summary.caseCount}</strong><span>Cases</span></div>
            </div>
          </div>

          <div className="mini-panel">
            <h3><ShieldCheck size={17} aria-hidden="true" /> 安装前校验</h3>
            <div className="review-list">
              {report.checks.map((check) => (
                <div className="review-row compact" key={check.id}>
                  <CheckCircle2 size={16} color={check.pass ? 'var(--lime)' : 'var(--red)'} aria-hidden="true" />
                  <span>{check.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="mini-panel">
          <h3>安全说明</h3>
          <div className="board-grid">
            {report.pack.safetyNotes.map((note) => (
              <div className="board-card" key={note}>
                <p>{note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
