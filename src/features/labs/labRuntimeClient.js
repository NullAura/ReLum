import { labManifest } from '../../content/built-in/catalog';
import { createLabRuntimeSnapshot } from './labRuntime';

const DEFAULT_API_BASE = 'http://127.0.0.1:4174';

function getApiBase() {
  return import.meta.env.VITE_RELUM_LOCAL_API_URL || DEFAULT_API_BASE;
}

export function createStaticLabSnapshot(manifest = labManifest) {
  return createLabRuntimeSnapshot(manifest, {
    connection: 'static-fallback',
    docker: { available: false, detail: '本地服务未连接，当前显示离线预览' },
    compose: { available: false, detail: '本地服务未连接，启动、停止和重置需要本地服务' },
    status: manifest.status,
  });
}

export async function fetchLabRuntimeSnapshot(labId = labManifest.id) {
  const response = await fetch(`${getApiBase()}/api/labs/${labId}/runtime`);

  if (!response.ok) {
    throw new Error(`本地服务返回 ${response.status}`);
  }

  return response.json();
}

export async function requestLabAction(labId, action, options = {}) {
  const response = await fetch(`${getApiBase()}/api/labs/${labId}/actions/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ execute: options.execute !== false }),
  });

  if (!response.ok) {
    throw new Error(`本地服务返回 ${response.status}`);
  }

  return response.json();
}
