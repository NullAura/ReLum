import { listContentPacks, validateContentPack } from './contentRegistry';

const DEFAULT_API_BASE = 'http://127.0.0.1:4174';

function getApiBase() {
  return import.meta.env.VITE_RELUM_LOCAL_API_URL || DEFAULT_API_BASE;
}

export function createStaticContentRegistryReport() {
  return {
    connection: 'static-fallback',
    packs: listContentPacks(),
    activeReport: validateContentPack(),
  };
}

export async function fetchContentRegistryReport() {
  const response = await fetch(`${getApiBase()}/api/content-packs`);

  if (!response.ok) {
    throw new Error(`Local API returned ${response.status}`);
  }

  return response.json();
}
