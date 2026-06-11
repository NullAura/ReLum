import { CheckCircle2, Code2, Crosshair, FileCheck2, FlaskConical, ShieldCheck, Waypoints } from 'lucide-react';
import { Badge } from '../../shared/components/Status';
import { evidenceLabels } from './evidenceLabels';

const guideSections = [
  { id: 'concept', title: '概念', icon: Waypoints },
  { id: 'trigger', title: '触发条件', icon: Crosshair },
  { id: 'steps', title: '实操步骤', icon: FlaskConical },
  { id: 'example', title: '示例', icon: Code2 },
  { id: 'validation', title: '验收', icon: FileCheck2 },
  { id: 'defense', title: '防护', icon: ShieldCheck },
];

export function TaskGuide({ task }) {
  return (
    <div className="task-guide">
      <nav className="guide-nav" aria-label="任务章节">
        {guideSections.map((section) => {
          const Icon = section.icon;

          return (
            <a href={`#guide-${task.id}-${section.id}`} key={section.id}>
              <Icon size={14} aria-hidden="true" />
              <span>{section.title}</span>
            </a>
          );
        })}
      </nav>

      <div className="guide-content">
        {guideSections.map((section) => (
          <GuideSection
            key={section.id}
            section={section}
            taskId={task.id}
            content={task.guide?.[section.id]}
            sample={section.id === 'example' ? task.sample : null}
          />
        ))}

        <div className="guide-evidence">
          <div>
            <strong>本任务需要保留的证据</strong>
            <p>完成后用这些证据复盘，避免只记 payload 不记观察过程。</p>
          </div>
          <div className="lesson-meta compact-meta">
            {task.evidence.map((item) => (
              <Badge tone="cyan" key={item}>
                <CheckCircle2 size={13} aria-hidden="true" />
                {evidenceLabels[item] || item}
              </Badge>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function GuideSection({ section, taskId, content, sample }) {
  const Icon = section.icon;
  const paragraphs = Array.isArray(content) ? content : [content].filter(Boolean);

  return (
    <section className="guide-section" id={`guide-${taskId}-${section.id}`}>
      <h4>
        <Icon size={15} aria-hidden="true" />
        {section.title}
      </h4>
      {paragraphs.map((item) => (
        <p key={item}>{item}</p>
      ))}
      {sample && <code className="inline-sample">{sample}</code>}
    </section>
  );
}
