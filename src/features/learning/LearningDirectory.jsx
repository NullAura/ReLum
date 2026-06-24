import { BookOpen, CheckCircle2, Circle, LockKeyhole } from 'lucide-react';
import { challenges, lesson, modules, paths } from '../../content/built-in/catalog';
import { getSolvedChallengeCount } from '../progress/progressModel';
import { Badge, StatusIcon } from '../../shared/components/Status';

const activePath = paths[0];

export function LearningDirectory({ progress, dispatchProgress }) {
  const solvedChallenges = getSolvedChallengeCount(progress);
  const pathProgress = Math.round((solvedChallenges / challenges.length) * 100);

  return (
    <aside className="learning-directory" aria-label="课程目录">
      <div className="directory-block">
        <span className="caption">当前路径</span>
        <h2>{activePath.titleZh}</h2>
        <div className="directory-progress">
          <span>{solvedChallenges} / {challenges.length} 题目</span>
          <span>{activePath.moduleCount} 模块</span>
        </div>
        <div className="meter" aria-hidden="true">
          <span style={{ width: `${pathProgress}%` }} />
        </div>
      </div>

      <nav className="directory-block" aria-label="模块目录">
        <div className="directory-heading">
          <BookOpen size={15} aria-hidden="true" />
          <span>模块</span>
        </div>
        <div className="directory-list">
          {modules.map((module) => (
            <a className={`directory-link ${module.status === 'active' ? 'active' : ''}`} href="#lesson-main" key={module.id}>
              <span className="directory-icon" aria-hidden="true">
                {module.status === 'locked' ? <LockKeyhole size={13} /> : <Circle size={13} />}
              </span>
              <span>
                <strong>{module.title}</strong>
                <small>{module.id === 'injection' ? `${solvedChallenges} / ${challenges.length} Flag` : module.progress}</small>
              </span>
            </a>
          ))}
        </div>
      </nav>

      <nav className="directory-block" aria-label="任务目录">
        <div className="directory-heading">
          <CheckCircle2 size={15} aria-hidden="true" />
          <span>本章任务</span>
          <Badge tone="cyan">{lesson.step}</Badge>
        </div>
        <div className="directory-list">
          {lesson.tasks.map((task, index) => (
            <button
              type="button"
              className={`directory-link task-link ${task.id === progress.selectedTaskId ? 'active' : ''}`}
              key={task.id}
              onClick={() => dispatchProgress({ type: 'SELECT_TASK', taskId: task.id })}
            >
              <span className="directory-number">{index + 1}</span>
              <span>
                <strong>{task.title}</strong>
                <small>{task.detail}</small>
              </span>
              <StatusIcon status={task.id === progress.selectedTaskId ? 'active' : progress.taskStatus[task.id]} />
            </button>
          ))}
        </div>
      </nav>
    </aside>
  );
}
