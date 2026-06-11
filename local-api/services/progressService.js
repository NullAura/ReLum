import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createInitialProgress } from '../../src/features/progress/progressModel.js';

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
  const initial = createInitialProgress();
  const next = {
    ...initial,
    ...progress,
    taskStatus: { ...initial.taskStatus, ...(progress?.taskStatus || {}) },
    challengeStatus: { ...initial.challengeStatus, ...(progress?.challengeStatus || {}) },
    unlockedHints: { ...initial.unlockedHints, ...(progress?.unlockedHints || {}) },
    flagSubmissions: Array.isArray(progress?.flagSubmissions) ? progress.flagSubmissions.slice(0, 16) : initial.flagSubmissions,
    auditLog: Array.isArray(progress?.auditLog) ? progress.auditLog.slice(0, 100) : initial.auditLog,
  };

  return {
    ...next,
    completedTasks: Object.values(next.taskStatus).filter((status) => status === 'done').length,
  };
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

export async function resetProgressRecord(dataDir) {
  return saveProgressRecord(createInitialProgress(), dataDir);
}
