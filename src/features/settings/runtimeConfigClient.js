import { requestLocalJson } from '../../shared/api/localApiClient';

export function createUnavailableRuntimeReport(reason = '本地服务未连接') {
  return {
    connection: 'unavailable',
    generatedAt: null,
    projectRoot: '',
    localApi: {
      pid: null,
      node: '',
      port: null,
      dataDir: '',
    },
    config: {
      exists: false,
      source: 'unavailable',
      path: '',
      updatedAt: null,
      bytes: 0,
      error: reason,
      sources: { env: {} },
      effective: {
        runtime: {},
        security: {},
        ai: {},
      },
    },
    runtime: {
      docker: { available: false, command: '', resolvedPath: '', detail: reason },
      compose: { available: false, command: '', resolvedPath: '', detail: reason },
      portRange: '',
      labNetworkPrefix: '',
      resourceLimits: {},
    },
    ai: {},
    security: {},
    storage: {
      mode: 'unavailable',
      records: [],
    },
  };
}

export async function fetchRuntimeConfigReport() {
  return requestLocalJson('/api/runtime');
}
