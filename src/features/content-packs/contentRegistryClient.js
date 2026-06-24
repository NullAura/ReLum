import { requestLocalJson } from '../../shared/api/localApiClient';

export function createUnavailableContentRegistryReport(reason = '本地服务未连接') {
  return {
    connection: 'unavailable',
    generatedAt: null,
    error: reason,
    packs: [],
    activeReport: null,
  };
}

export async function fetchContentRegistryReport() {
  return requestLocalJson('/api/content-packs');
}
