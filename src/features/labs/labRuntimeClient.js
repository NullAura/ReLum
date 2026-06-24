import { labManifest } from '../../content/built-in/catalog';
import { createLabRuntimeSnapshot } from './labRuntime';
import { requestLocalJson } from '../../shared/api/localApiClient';

export function createUnavailableLabSnapshot(manifest = labManifest, reason = '本地服务未连接') {
  return createLabRuntimeSnapshot(manifest, {
    connection: 'unavailable',
    docker: { available: false, detail: reason },
    compose: { available: false, detail: reason },
    status: 'api-unavailable',
  });
}

export async function fetchLabRuntimeSnapshot(labId = labManifest.id) {
  return requestLocalJson(`/api/labs/${labId}/runtime`);
}

export async function requestLabAction(labId, action, options = {}) {
  return requestLocalJson(`/api/labs/${labId}/actions/${action}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ execute: options.execute !== false }),
  });
}
