import { listContentPacks, validateContentPack } from '../../src/features/content-packs/contentRegistry.js';

export function getContentRegistryReport() {
  return {
    connection: 'local-api',
    generatedAt: new Date().toISOString(),
    packs: listContentPacks(),
    activeReport: validateContentPack(),
  };
}

export function getContentPackReport(packId) {
  const report = validateContentPack();

  if (report.pack.packId !== packId) {
    const error = new Error(`Unknown content pack: ${packId}`);
    error.statusCode = 404;
    throw error;
  }

  return {
    connection: 'local-api',
    generatedAt: new Date().toISOString(),
    activeReport: report,
  };
}
