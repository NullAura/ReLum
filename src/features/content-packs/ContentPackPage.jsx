import { Boxes, CheckCircle2, FileCheck2, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Badge } from '../../shared/components/Status';
import { createStaticContentRegistryReport, fetchContentRegistryReport } from './contentRegistryClient';

export function ContentPackPage() {
  const [registryReport, setRegistryReport] = useState(() => createStaticContentRegistryReport());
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
        setRegistryReport(createStaticContentRegistryReport());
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
          <h2 className="section-title"><Boxes size={18} /> Content Packs</h2>
          <div className="lesson-meta compact-meta">
            <Badge tone={registryReport.connection === 'local-api' ? 'lime' : 'amber'}>
              {registryReport.connection === 'local-api' ? 'Local API' : 'Static fallback'}
            </Badge>
            {registryError && <Badge tone="amber">API offline</Badge>}
          </div>
        </div>

        <div className="two-column-section">
          <div className="mini-panel">
            <h3><FileCheck2 size={17} aria-hidden="true" /> {report.pack.name}</h3>
            <p className="ai-copy">{report.pack.description}</p>
            <div className="lesson-meta">
              <Badge tone="lime">{report.status}</Badge>
              <Badge>{report.pack.version}</Badge>
              <Badge>{report.pack.license}</Badge>
              <Badge>{report.registry.capabilities.length} capabilities</Badge>
            </div>

            <div className="content-pack-stats">
              <div><strong>{report.summary.pathCount}</strong><span>Paths</span></div>
              <div><strong>{report.summary.moduleCount}</strong><span>Modules</span></div>
              <div><strong>{report.summary.challengeCount}</strong><span>Challenges</span></div>
              <div><strong>{report.summary.labCount}</strong><span>Labs</span></div>
              <div><strong>{report.summary.failedChecks}</strong><span>Failed</span></div>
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
        </div>

        <div className="mini-panel">
          <h3>Registry 索引</h3>
          <div className="board-grid">
            {registryReport.packs.map((pack) => (
              <div className="board-card compact-card" key={pack.packId}>
                <h3>{pack.name}</h3>
                <p>{pack.packId}</p>
                <div className="lesson-meta">
                  <Badge tone={pack.status === 'valid' ? 'lime' : 'amber'}>{pack.status}</Badge>
                  <Badge>{pack.version}</Badge>
                  <Badge>{pack.installed ? 'installed' : 'available'}</Badge>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="mini-panel">
          <h3>安全说明</h3>
          <div className="board-grid">
            {report.pack.safetyNotes.map((note) => (
              <div className="board-card" key={note}>
                <p>{note}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
