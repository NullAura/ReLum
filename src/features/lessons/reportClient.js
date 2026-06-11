const DEFAULT_API_BASE = 'http://127.0.0.1:4174';
const STORAGE_KEY = 'relum-next-task-reports-v1';

function getApiBase() {
  return import.meta.env.VITE_RELUM_LOCAL_API_URL || DEFAULT_API_BASE;
}

function readLocalReports() {
  try {
    return JSON.parse(window.localStorage.getItem(STORAGE_KEY) || '[]');
  } catch {
    return [];
  }
}

function writeLocalReports(reports) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reports.slice(0, 50)));
}

function filterReports(reports, { lessonId, taskId }) {
  return reports
    .filter((report) => (!lessonId || report.lessonId === lessonId) && (!taskId || report.taskId === taskId))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

function createLocalReport(payload) {
  const createdAt = new Date().toISOString();
  return {
    id: `local-report-${Date.now()}`,
    ...payload,
    createdAt,
    updatedAt: createdAt,
  };
}

export async function fetchTaskReports(filter) {
  try {
    const params = new URLSearchParams();
    if (filter.lessonId) params.set('lessonId', filter.lessonId);
    if (filter.taskId) params.set('taskId', filter.taskId);

    const response = await fetch(`${getApiBase()}/api/reports?${params.toString()}`);

    if (!response.ok) {
      throw new Error(`本地服务返回 ${response.status}`);
    }

    const result = await response.json();

    return {
      source: 'local-api',
      reports: result.reports || [],
    };
  } catch {
    return {
      source: 'local-storage',
      reports: filterReports(readLocalReports(), filter),
    };
  }
}

export async function submitTaskReport(payload) {
  try {
    const response = await fetch(`${getApiBase()}/api/reports`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      throw new Error(`本地服务返回 ${response.status}`);
    }

    const result = await response.json();

    return {
      source: 'local-api',
      report: result.report,
    };
  } catch {
    const report = createLocalReport(payload);
    writeLocalReports([report, ...readLocalReports()]);

    return {
      source: 'local-storage',
      report,
    };
  }
}
