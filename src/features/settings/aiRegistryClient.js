import { requestLocalJson } from '../../shared/api/localApiClient';

export function createUnavailableAiRegistryReport(reason = '本地服务未连接') {
  return {
    connection: 'unavailable',
    generatedAt: null,
    error: reason,
    policy: {},
    defaultProviderId: '',
    providers: [],
    summary: {
      total: 0,
      local: 0,
      cloud: 0,
      custom: 0,
      configured: 0,
    },
  };
}

export async function fetchAiRegistryReport() {
  return requestLocalJson('/api/ai/providers');
}

export async function requestAiProviderCheck(providerId) {
  return requestLocalJson(`/api/ai/providers/${providerId}/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dryRun: true }),
  });
}
