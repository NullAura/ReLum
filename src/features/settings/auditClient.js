import { requestLocalJson } from '../../shared/api/localApiClient';

export function createUnavailableAuditReport(reason = '本地服务未连接') {
  return {
    connection: 'unavailable',
    storage: {
      mode: 'unavailable',
      path: '',
      exists: false,
      reason,
    },
    events: [],
  };
}

export async function fetchAuditReport(limit = 80) {
  const result = await requestLocalJson(`/api/audit?limit=${limit}`);

  return {
    connection: 'local-api',
    ...result,
  };
}
