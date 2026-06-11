import { Container, ExternalLink, ScrollText, Settings, TerminalSquare } from 'lucide-react';
import { lab } from '../../content/built-in/catalog';

export function LabRuntimePanel({ onOpenTerminal }) {
  return (
    <div className="mini-panel">
      <div className="panel-header">
        <h3>
          <Container size={17} color="var(--lime)" aria-hidden="true" />
          靶场运行时
        </h3>
        <button type="button" className="ghost-btn">
          <Settings size={13} />
          管理环境
        </button>
      </div>

      <div className="runtime-pill" style={{ marginBottom: 12 }}>
        <span className="status-dot" aria-hidden="true" />
        <div>
          <strong>{lab.runtime}</strong>
          <span className="healthy">healthy · {lab.uptime}</span>
        </div>
      </div>

      <table className="service-table">
        <thead>
          <tr>
            <th>服务</th>
            <th>状态</th>
            <th>端口</th>
          </tr>
        </thead>
        <tbody>
          {lab.services.map((service) => (
            <tr key={service.name}>
              <td>{service.name}</td>
              <td><span className="status-dot" /> {service.status}</td>
              <td>{service.port}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="lesson-meta">
        <button type="button" className="ghost-btn"><ScrollText size={14} /> 查看日志</button>
        <button type="button" className="ghost-btn" onClick={onOpenTerminal}><TerminalSquare size={14} /> 打开终端</button>
        <button type="button" className="ghost-btn"><ExternalLink size={14} /> 打开 Web</button>
      </div>
    </div>
  );
}
