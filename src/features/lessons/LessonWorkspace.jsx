import { Clock3, FileCheck2, Lightbulb } from 'lucide-react';
import { useMemo } from 'react';
import { lesson } from '../../content/built-in/catalog';
import { Badge } from '../../shared/components/Status';
import { TaskGuide } from './TaskGuide';
import { TaskReportPanel } from './TaskReportPanel';

export function LessonWorkspace({ progress }) {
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
        <p className="ai-copy">题目完成只以右侧 Challenge 的 Flag 本地校验正确为准；证据和复盘只作为学习记录保存。</p>
      </section>
    </article>
  );
}
