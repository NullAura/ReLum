const DEFAULT_API_BASE = 'http://127.0.0.1:4174';

function getApiBase() {
  return import.meta.env.VITE_RELUM_LOCAL_API_URL || DEFAULT_API_BASE;
}

function normalizeProgressAuditEvent(event) {
  return {
    id: event.id,
    type: event.type,
    severity: event.severity || 'info',
    message: event.message,
    target: '',
    createdAt: event.createdAt || event.id?.replace('audit-', '') || '',
    metadata: {},
  };
}

export function createStaticAuditReport(progressAuditLog = []) {
  return {
    connection: 'static-fallback',
    storage: {
      mode: 'progress-fallback',
      path: 'browser/localStorage',
    },
    events: progressAuditLog.map(normalizeProgressAuditEvent),
  };
}

export async function fetchAuditReport(limit = 80) {
  const response = await fetch(`${getApiBase()}/api/audit?limit=${limit}`);

  if (!response.ok) {
    throw new Error(`本地服务返回 ${response.status}`);
  }

  const result = await response.json();

  return {
    connection: 'local-api',
    ...result,
  };
}
