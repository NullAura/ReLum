const DEFAULT_API_BASE = 'http://127.0.0.1:4174';

export function getLocalApiBase() {
  return import.meta.env.VITE_RELUM_LOCAL_API_URL || DEFAULT_API_BASE;
}

export async function requestLocalJson(path, options = {}) {
  const response = await fetch(`${getLocalApiBase()}${path}`, options);

  if (!response.ok) {
    throw new Error(`本地服务返回 ${response.status}`);
  }

  return response.json();
}
