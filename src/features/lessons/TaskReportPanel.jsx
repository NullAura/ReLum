import { ClipboardCheck, Save } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { labManifest } from '../../content/built-in/catalog';
import { evidenceLabels } from './evidenceLabels';
import { fetchTaskReports, submitTaskReport } from './reportClient';

const emptyForm = {
  observation: '',
  impact: '',
  fixPlan: '',
};

function formatTime(value) {
  return new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(value));
}

function hasReportContent(form) {
  return form.observation.trim() || form.impact.trim() || form.fixPlan.trim();
}

export function TaskReportPanel({ lessonId, task }) {
  const [form, setForm] = useState(emptyForm);
  const [reports, setReports] = useState([]);
  const [source, setSource] = useState('local-api');
  const [status, setStatus] = useState('idle');
  const [message, setMessage] = useState('');

  const evidenceItems = useMemo(() => task.evidence || [], [task]);

  useEffect(() => {
    let active = true;

    fetchTaskReports({ lessonId, taskId: task.id })
      .then((result) => {
        if (!active) return;
        setReports(result.reports);
        setSource(result.source);
        setStatus('idle');
      });

    return () => {
      active = false;
    };
  }, [lessonId, task.id]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!hasReportContent(form)) {
      setMessage('先写下至少一条观察、影响或复测说明。');
      setStatus('warning');
      return;
    }

    setStatus('saving');
    const result = await submitTaskReport({
      lessonId,
      taskId: task.id,
      taskTitle: task.title,
      labId: labManifest.id,
      evidence: evidenceItems,
      ...form,
    });

    setReports((current) => [result.report, ...current].slice(0, 5));
    setSource(result.source);
    setForm(emptyForm);
    setMessage(result.source === 'local-api' ? '复盘已保存到本机报告目录。' : '本地服务未连接，已暂存到浏览器。');
    setStatus('saved');
  }

  return (
    <div className="task-detail report-panel">
      <div className="panel-header">
        <h3>
          <ClipboardCheck size={16} aria-hidden="true" />
          证据与复盘
        </h3>
        <span className="caption">{source === 'local-api' ? '本机报告目录' : '浏览器本地暂存'}</span>
      </div>

      <div className="evidence-chip-list" aria-label="需要保留的证据">
        {evidenceItems.map((item) => (
          <span className="badge" key={item}>{evidenceLabels[item] || item}</span>
        ))}
      </div>

      <form className="report-form" onSubmit={handleSubmit}>
        <label>
          <span>观察证据</span>
          <textarea
            className="report-textarea"
            value={form.observation}
            onChange={(event) => updateField('observation', event.target.value)}
            placeholder="记录页面文案、响应长度、状态码、日志关键字或截图路径。"
          />
        </label>
        <label>
          <span>影响判断</span>
          <textarea
            className="report-textarea"
            value={form.impact}
            onChange={(event) => updateField('impact', event.target.value)}
            placeholder="说明是否造成登录绕过、权限提升、数据读取或其他影响。"
          />
        </label>
        <label>
          <span>修复复测</span>
          <textarea
            className="report-textarea"
            value={form.fixPlan}
            onChange={(event) => updateField('fixPlan', event.target.value)}
            placeholder="写下参数化查询、权限校验、错误响应收敛等修复和复测结果。"
          />
        </label>

        <div className="report-actions">
          <span className={`caption report-message ${status}`}>{message || '保存后会出现在本任务的最近复盘中。'}</span>
          <button type="submit" className="primary-btn" disabled={status === 'saving'}>
            <Save size={14} aria-hidden="true" />
            {status === 'saving' ? '保存中' : '保存复盘'}
          </button>
        </div>
      </form>

      <div className="report-list" aria-label="最近复盘">
        {reports.slice(0, 3).map((report) => (
          <article className="report-card" key={report.id}>
            <div className="report-card-head">
              <strong>{report.taskTitle || task.title}</strong>
              <span className="caption">{formatTime(report.createdAt)}</span>
            </div>
            {report.observation && <p><span>观察：</span>{report.observation}</p>}
            {report.impact && <p><span>影响：</span>{report.impact}</p>}
            {report.fixPlan && <p><span>复测：</span>{report.fixPlan}</p>}
          </article>
        ))}
        {!reports.length && (
          <p className="ai-copy">还没有复盘记录。完成一次验证后，把关键证据和修复复测写在这里。</p>
        )}
      </div>
    </div>
  );
}
