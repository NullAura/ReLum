import { Boxes, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge, ConnectionBadge } from '../../shared/components/Status';
import { createUnavailableContentRegistryReport, fetchContentRegistryReport } from './contentRegistryClient';

const packStatusLabels = {
  valid: '可安装',
  invalid: '需修复',
};

export function ContentPackPage() {
  const [registryReport, setRegistryReport] = useState(() => createUnavailableContentRegistryReport());
  const [registryError, setRegistryError] = useState('');
  const report = registryReport.activeReport;

  useEffect(() => {
    let active = true;

    fetchContentRegistryReport()
      .then((nextReport) => {
        if (!active) return;
        setRegistryReport(nextReport);
        setRegistryError('');
      })
      .catch((error) => {
        if (!active) return;
        setRegistryReport(createUnavailableContentRegistryReport(error.message));
        setRegistryError(error.message);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <section className="view-page">
      <div className="panel panel-pad">
        <div className="panel-header">
          <h2 className="section-title"><Boxes size={18} /> 内容包</h2>
          <div className="lesson-meta compact-meta">
            <ConnectionBadge connection={registryReport.connection} />
            {registryError && <Badge tone="amber">本地服务未连接</Badge>}
          </div>
        </div>

        {!report && (
          <div className="mini-panel">
            <p className="ai-copy">本地 API 未连接，无法读取内容包安装记录和校验结果。</p>
          </div>
        )}

        {report && <div className="two-column-section">
          <div className="mini-panel">
            <h3><FileCheck2 size={17} aria-hidden="true" /> {report.pack.name}</h3>
            <p className="ai-copy">{report.pack.description}</p>
            <div className="lesson-meta">
              <Badge tone="lime">{packStatusLabels[report.status] || report.status}</Badge>
              <Badge>{report.pack.version}</Badge>
              <Badge>{report.pack.license}</Badge>
              <Badge>{report.registry.capabilities.length} 项能力</Badge>
            </div>

            <div className="content-pack-stats">
              <div><strong>{report.summary.pathCount}</strong><span>路线</span></div>
              <div><strong>{report.summary.moduleCount}</strong><span>模块</span></div>
              <div><strong>{report.summary.challengeCount}</strong><span>挑战</span></div>
              <div><strong>{report.summary.labCount}</strong><span>靶场</span></div>
              <div><strong>{report.summary.failedChecks}</strong><span>问题</span></div>
            </div>
          </div>

          <div className="mini-panel">
            <h3><ShieldCheck size={17} aria-hidden="true" /> 安装前校验</h3>
            <div className="review-list">
              {report.checks.map((check) => (
                <div className="review-row compact" key={check.id}>
                  <CheckCircle2 size={16} color={check.pass ? 'var(--lime)' : 'var(--red)'} aria-hidden="true" />
                  <span>{check.label}<small>{check.detail}</small></span>
                </div>
              ))}
            </div>
          </div>
        </div>}

        {report && <div className="mini-panel">
          <h3>已安装内容</h3>
          <div className="board-grid">
            {registryReport.packs.map((pack) => (
              <div className="board-card compact-card" key={pack.packId}>
                <h3>{pack.name}</h3>
                <p>{pack.packId}</p>
                <div className="lesson-meta">
                  <Badge tone={pack.status === 'valid' ? 'lime' : 'amber'}>{packStatusLabels[pack.status] || pack.status}</Badge>
                  <Badge>{pack.version}</Badge>
                  <Badge>{pack.installed ? '已安装' : '可安装'}</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>}

        {report && <div className="mini-panel">
          <h3>安全说明</h3>
          <div className="board-grid">
            {report.pack.safetyNotes.map((note) => (
              <div className="board-card" key={note}>
                <p>{note}</p>
              </div>
            ))}
          </div>
        </div>}
      </div>
    </section>
  );
}
