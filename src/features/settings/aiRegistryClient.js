import { buildAiRegistry } from './aiRegistry';

const DEFAULT_API_BASE = 'http://127.0.0.1:4174';

function getApiBase() {
  return import.meta.env.VITE_RELUM_LOCAL_API_URL || DEFAULT_API_BASE;
}

export function createStaticAiRegistryReport() {
  return {
    connection: 'static-fallback',
    generatedAt: null,
    ...buildAiRegistry({}),
  };
}

export async function fetchAiRegistryReport() {
  const response = await fetch(`${getApiBase()}/api/ai/providers`);

  if (!response.ok) {
    throw new Error(`本地服务返回 ${response.status}`);
  }

  return response.json();
}

export async function requestAiProviderCheck(providerId) {
  const response = await fetch(`${getApiBase()}/api/ai/providers/${providerId}/check`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dryRun: true }),
  });

  if (!response.ok) {
    throw new Error(`本地服务返回 ${response.status}`);
  }

  return response.json();
}
