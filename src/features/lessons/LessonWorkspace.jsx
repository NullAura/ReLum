import { Clock3, Code2, FileCheck2, Lightbulb, NotebookTabs, Target } from 'lucide-react';
import { useMemo } from 'react';
import { lesson } from '../../content/built-in/catalog';
import { Badge, StatusIcon } from '../../shared/components/Status';

export function LessonWorkspace({ progress, dispatchProgress }) {
  const activeTaskId = progress.selectedTaskId;
  const activeTask = useMemo(
    () => lesson.tasks.find((task) => task.id === activeTaskId) || lesson.tasks[0],
    [activeTaskId],
  );

  return (
    <section className="panel panel-pad" aria-label="当前任务">
      <div className="panel-header">
        <h2 className="section-title">
          <Target size={18} aria-hidden="true" />
          当前任务
        </h2>
        <button type="button" className="ghost-btn">
          <NotebookTabs size={14} />
          打开教材
        </button>
      </div>

      <div className="lesson-hero">
        <Badge tone="cyan">{lesson.step}</Badge>
        <h1>{lesson.title}</h1>
        <p>{lesson.summary}</p>
        <div className="lesson-meta">
          <Badge><Clock3 size={13} /> 预计 {lesson.estimatedMinutes} 分钟</Badge>
          <Badge tone="amber"><Lightbulb size={13} /> {lesson.difficulty}</Badge>
          {lesson.tags.map((tag) => (
            <Badge tone="cyan" key={tag}>{tag}</Badge>
          ))}
        </div>
      </div>

      <div className="task-detail">
        <h3>任务清单</h3>
        <div className="task-list">
          {lesson.tasks.map((task, index) => (
            <button
              type="button"
              className={`task-item ${progress.taskStatus[task.id] === 'done' ? 'done' : ''} ${task.id === activeTask.id ? 'active' : ''}`}
              key={task.id}
              onClick={() => dispatchProgress({ type: 'SELECT_TASK', taskId: task.id })}
            >
              <span className="task-index">{index + 1}</span>
              <span className="task-copy">
                <strong>{task.title}</strong>
                <span>{task.detail}</span>
              </span>
              <StatusIcon status={task.id === activeTask.id ? 'active' : progress.taskStatus[task.id]} />
            </button>
          ))}
        </div>
      </div>

      <div className="task-detail">
        <h3>
          <FileCheck2 size={16} aria-hidden="true" />
          {activeTask.title}
        </h3>
        <p>{activeTask.detail}</p>
        <ul>
          {activeTask.evidence.map((item) => (
            <li key={item}>需要采集证据：{item}</li>
          ))}
        </ul>
        {activeTask.sample && (
          <code>
            <Code2 size={14} aria-hidden="true" />
            {activeTask.sample}
          </code>
        )}
        {progress.taskStatus[activeTask.id] !== 'done' && (
          <button
            type="button"
            className="primary-btn"
            style={{ marginTop: 12 }}
            onClick={() => dispatchProgress({ type: 'COMPLETE_TASK', taskId: activeTask.id })}
          >
            标记任务完成
          </button>
        )}
      </div>
    </section>
  );
}
