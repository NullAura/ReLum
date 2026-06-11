import { BookOpen, GraduationCap, LockKeyhole, Map, ShieldCheck } from 'lucide-react';
import { modules, paths } from '../../content/built-in/catalog';
import { Badge } from '../../shared/components/Status';

const activePath = paths[0];

export function AcademyPanel() {
  return (
    <section className="panel panel-pad" aria-label="学习路线">
      <div className="panel-header">
        <h2 className="section-title">
          <Map size={18} aria-hidden="true" />
          学习路线
        </h2>
        <span className="caption">{activePath.completedModules} / {activePath.moduleCount} modules</span>
      </div>

      <div className="path-card">
        <div className="path-title-row">
          <div>
            <h2>{activePath.title}</h2>
            <span className="caption">{activePath.titleZh}</span>
          </div>
          <ShieldCheck size={24} color="var(--cyan)" aria-hidden="true" />
        </div>

        <div className="progress-row">
          <span>模块进度 {activePath.completedModules} / {activePath.moduleCount}</span>
          <span>{activePath.progress}%</span>
        </div>
        <div className="meter" aria-hidden="true"><span style={{ width: `${activePath.progress}%` }} /></div>

        <div className="lesson-meta">
          <Badge tone="cyan"><BookOpen size={13} /> {activePath.lessonCount} Lessons</Badge>
          <Badge tone="lime"><GraduationCap size={13} /> {activePath.challengeCount} Challenges</Badge>
        </div>

        <div className="module-list">
          {modules.map((module, index) => (
            <div className={`module-node ${module.status === 'active' ? 'active' : ''}`} key={module.id}>
              <span className="module-index">{index + 1}</span>
              <div>
                <strong>{module.title}</strong>
                <small>{module.lessons.slice(0, 2).join(' / ')}</small>
              </div>
              <span className="caption">
                {module.progress}
                {module.status === 'locked' && <LockKeyhole size={12} aria-hidden="true" />}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
