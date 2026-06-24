import { BookOpen, GraduationCap, LockKeyhole, Map, ShieldCheck } from 'lucide-react';
import { challenges, modules, paths } from '../../content/built-in/catalog';
import { getSolvedChallengeCount } from '../progress/progressModel';
import { Badge } from '../../shared/components/Status';

const activePath = paths[0];

export function AcademyPanel({ progress }) {
  const solvedChallenges = progress ? getSolvedChallengeCount(progress) : 0;
  const pathProgress = Math.round((solvedChallenges / challenges.length) * 100);

  return (
    <section className="panel panel-pad" aria-label="学习路线">
      <div className="panel-header">
        <h2 className="section-title">
          <Map size={18} aria-hidden="true" />
          学习路线
        </h2>
        <span className="caption">{activePath.moduleCount} 模块</span>
      </div>

      <div className="path-card">
        <div className="path-title-row">
          <div>
            <h2>{activePath.titleZh}</h2>
            <span className="caption">{activePath.title}</span>
          </div>
          <ShieldCheck size={24} color="var(--cyan)" aria-hidden="true" />
        </div>

        <div className="progress-row">
          <span>Flag 题目 {solvedChallenges} / {challenges.length}</span>
          <span>{pathProgress}%</span>
        </div>
        <div className="meter" aria-hidden="true"><span style={{ width: `${pathProgress}%` }} /></div>

        <div className="lesson-meta">
          <Badge tone="cyan"><BookOpen size={13} /> {activePath.lessonCount} 章节</Badge>
          <Badge tone="lime"><GraduationCap size={13} /> {activePath.challengeCount} 挑战</Badge>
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
                {module.id === 'injection' ? `${solvedChallenges} / ${challenges.length}` : module.progress}
                {module.status === 'locked' && <LockKeyhole size={12} aria-hidden="true" />}
              </span>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
