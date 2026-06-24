import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInitialProgress, normalizeProgressState } from '../../src/features/progress/progressModel.js';

const serviceDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(serviceDir, '..', '..');
const defaultDataDir = resolve(projectRoot, 'data');
const progressFileName = 'progress.json';
const schemaVersion = 1;

function getDataDir(dataDir = process.env.RELUM_DATA_DIR || defaultDataDir) {
  return resolve(dataDir);
}

function getProgressPath(dataDir) {
  return join(getDataDir(dataDir), progressFileName);
}

function normalizeProgress(progress) {
  return normalizeProgressState(progress);
}

export async function loadProgressRecord(dataDir) {
  const filePath = getProgressPath(dataDir);

  try {
    const raw = await readFile(filePath, 'utf8');
    const parsed = JSON.parse(raw);

    return {
      schemaVersion,
      storage: {
        mode: 'json-store',
        path: filePath,
      },
      updatedAt: parsed.updatedAt || null,
      progress: normalizeProgress(parsed.progress || parsed),
    };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;

    return {
      schemaVersion,
      storage: {
        mode: 'json-store',
        path: filePath,
      },
      updatedAt: null,
      progress: createInitialProgress(),
    };
  }
}

export async function saveProgressRecord(progress, dataDir) {
  const filePath = getProgressPath(dataDir);
  const record = {
    schemaVersion,
    updatedAt: new Date().toISOString(),
    progress: normalizeProgress(progress),
  };

  await mkdir(dirname(filePath), { recursive: true });

  const tempPath = `${filePath}.tmp`;
  await writeFile(tempPath, `${JSON.stringify(record, null, 2)}\n`, 'utf8');
  await rename(tempPath, filePath);

  return {
    ...record,
    storage: {
      mode: 'json-store',
      path: filePath,
    },
  };
}

export async function saveClientProgressRecord(progress, dataDir) {
  const currentRecord = await loadProgressRecord(dataDir);

  return saveProgressRecord({
    ...currentRecord.progress,
    selectedTaskId: progress?.selectedTaskId || currentRecord.progress.selectedTaskId,
  }, dataDir);
}

export async function resetProgressRecord(dataDir) {
  return saveProgressRecord(createInitialProgress(), dataDir);
}
