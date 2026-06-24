import { Container, ExternalLink, ScrollText, Settings, TerminalSquare } from 'lucide-react';
import { useEffect, useState } from 'react';
import { lab } from '../../content/built-in/catalog';
import { Badge, ConnectionBadge } from '../../shared/components/Status';
import { createUnavailableLabSnapshot, fetchLabRuntimeSnapshot } from './labRuntimeClient';

export function LabRuntimePanel({ compact = false, onOpenTerminal }) {
  const [snapshot, setSnapshot] = useState(() => createUnavailableLabSnapshot(lab));

  useEffect(() => {
    let active = true;

    fetchLabRuntimeSnapshot(lab.id)
      .then((nextSnapshot) => {
        if (active) setSnapshot(nextSnapshot);
      })
      .catch(() => {
        if (active) setSnapshot(createUnavailableLabSnapshot(lab));
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="mini-panel">
      <div className="panel-header">
        <h3>
          <Container size={17} color="var(--lime)" aria-hidden="true" />
          靶场运行时
        </h3>
        <ConnectionBadge connection={snapshot.connection} />
      </div>

      <div className="runtime-pill" style={{ marginBottom: 12 }}>
        <span className="status-dot" aria-hidden="true" />
        <div>
          <strong>{snapshot.runtime}</strong>
          <span className={snapshot.status === 'healthy' ? 'healthy' : ''}>{snapshot.status} · {snapshot.uptime}</span>
        </div>
      </div>

      {!compact && (
        <table className="service-table">
          <thead>
            <tr>
              <th>服务</th>
              <th>状态</th>
              <th>端口</th>
            </tr>
          </thead>
          <tbody>
            {snapshot.services.map((service) => (
              <tr key={service.name}>
                <td>{service.name}</td>
                <td><span className="status-dot" /> {service.status}</td>
                <td>{service.bind ? `${service.bind}:${service.port}` : service.port}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      {!compact && (
        <div className="health-list">
          {snapshot.healthChecks.map((check) => (
            <div className="health-row" key={check.id}>
              <span>{check.id}</span>
              <Badge tone={check.status === 'passing' ? 'lime' : 'cyan'}>{check.status}</Badge>
            </div>
          ))}
        </div>
      )}

      <div className="lesson-meta">
        <button type="button" className="ghost-btn"><ScrollText size={14} /> 查看日志</button>
        <button type="button" className="ghost-btn" onClick={onOpenTerminal}><TerminalSquare size={14} /> 打开终端</button>
        <button type="button" className="ghost-btn"><ExternalLink size={14} /> 打开 Web</button>
        <button type="button" className="ghost-btn"><Settings size={14} /> 管理</button>
      </div>
    </div>
  );
}
