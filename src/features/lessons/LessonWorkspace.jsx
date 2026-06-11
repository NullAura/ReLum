import { CheckCircle2, Clock3, FileCheck2, Lightbulb } from 'lucide-react';
import { useMemo } from 'react';
import { lesson } from '../../content/built-in/catalog';
import { Badge } from '../../shared/components/Status';
import { TaskGuide } from './TaskGuide';
import { TaskReportPanel } from './TaskReportPanel';

export function LessonWorkspace({ progress, dispatchProgress }) {
  const activeTaskId = progress.selectedTaskId;
  const activeTask = useMemo(
    () => lesson.tasks.find((task) => task.id === activeTaskId) || lesson.tasks[0],
    [activeTaskId],
  );

  return (
    <article className="lesson-document" id="lesson-main" aria-label="当前章节">
      <header className="lesson-doc-header">
        <span className="doc-breadcrumb">Web 安全 / 注入攻击 / {lesson.step}</span>
        <h1>{lesson.titleZh}</h1>
        <p>{lesson.summary}</p>
        <div className="lesson-meta">
          <Badge>{lesson.title}</Badge>
          <Badge><Clock3 size={13} /> 预计 {lesson.estimatedMinutes} 分钟</Badge>
          <Badge tone="amber"><Lightbulb size={13} /> {lesson.difficulty}</Badge>
          {lesson.tags.map((tag) => (
            <Badge tone="cyan" key={tag}>{tag}</Badge>
          ))}
        </div>
      </header>

      <section className="task-reading">
        <h3>
          <FileCheck2 size={16} aria-hidden="true" />
          {activeTask.title}
        </h3>
        <p>{activeTask.detail}</p>
        <TaskGuide task={activeTask} />
      </section>

      <section className="task-reading report-reading" aria-label="任务证据与报告">
        <TaskReportPanel lessonId={lesson.id} task={activeTask} />
        {progress.taskStatus[activeTask.id] !== 'done' && (
          <button
            type="button"
            className="primary-btn"
            onClick={() => dispatchProgress({ type: 'COMPLETE_TASK', taskId: activeTask.id })}
          >
            <CheckCircle2 size={15} aria-hidden="true" />
            标记任务完成
          </button>
        )}
      </section>
    </article>
  );
}
