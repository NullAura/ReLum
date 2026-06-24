import { CheckCircle2, Circle, LockKeyhole, PlayCircle } from 'lucide-react';

export function StatusIcon({ status }) {
  if (status === 'done' || status === 'healthy') {
    return <CheckCircle2 size={16} color="var(--lime)" aria-hidden="true" />;
  }

  if (status === 'active' || status === 'started') {
    return <PlayCircle size={16} color="var(--cyan)" aria-hidden="true" />;
  }

  if (status === 'locked') {
    return <LockKeyhole size={14} color="var(--subtle)" aria-hidden="true" />;
  }

  return <Circle size={16} color="var(--muted)" aria-hidden="true" />;
}

export function Badge({ children, tone = '' }) {
  return <span className={`badge ${tone}`}>{children}</span>;
}

export function ConnectionBadge({ connection }) {
  const connected = connection === 'local-api';

  return (
    <Badge tone={connected ? 'lime' : 'amber'}>
      {connected ? '本地服务已连接' : '本地服务未连接'}
    </Badge>
  );
}
