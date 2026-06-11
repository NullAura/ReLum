import { labManifest } from '../../content/built-in/catalog';
import { createLabRuntimeSnapshot } from './labRuntime';

const DEFAULT_API_BASE = 'http://127.0.0.1:4174';

function getApiBase() {
  return import.meta.env.VITE_RELUM_LOCAL_API_URL || DEFAULT_API_BASE;
}

export function createStaticLabSnapshot(manifest = labManifest) {
  return createLabRuntimeSnapshot(manifest, {
    connection: 'static-fallback',
    docker: { available: false, detail: '未连接本地 API，当前显示静态运行时模型' },
    compose: { available: false, detail: '未连接本地 API，启动/停止/重置需要 local-api' },
    status: manifest.status,
  });
}

export async function fetchLabRuntimeSnapshot(labId = labManifest.id) {
  const response = await fetch(`${getApiBase()}/api/labs/${labId}/runtime`);

  if (!response.ok) {
    throw new Error(`Local API returned ${response.status}`);
  }

  return response.json();
}

export async function requestLabAction(labId, action) {
  const response = await fetch(`${getApiBase()}/api/labs/${labId}/actions/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ dryRun: true }),
  });

  if (!response.ok) {
    throw new Error(`Local API returned ${response.status}`);
  }

  return response.json();
}
