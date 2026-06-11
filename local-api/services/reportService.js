import { randomUUID } from 'node:crypto';
import { mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serviceDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(serviceDir, '..', '..');
const defaultDataDir = resolve(projectRoot, 'data');
const schemaVersion = 1;

function getDataDir(dataDir = process.env.RELUM_DATA_DIR || defaultDataDir) {
  return resolve(dataDir);
}

function getReportsDir(dataDir) {
  return join(getDataDir(dataDir), 'reports');
}

function normalizeText(value, maxLength = 2000) {
  return String(value || '').trim().slice(0, maxLength);
}

function normalizeEvidence(evidence) {
  if (!Array.isArray(evidence)) return [];

  return evidence
    .map((item) => normalizeText(item, 80))
    .filter(Boolean)
    .slice(0, 12);
}

function normalizeId(value) {
  const id = normalizeText(value, 120);

  if (!id || !/^report-[a-zA-Z0-9-]+$/.test(id)) {
    return `report-${Date.now()}-${randomUUID().slice(0, 8)}`;
  }

  return id;
}

function normalizeReport(payload) {
  const createdAt = payload.createdAt || new Date().toISOString();

  return {
    schemaVersion,
    id: normalizeId(payload.id),
    lessonId: normalizeText(payload.lessonId, 120),
    taskId: normalizeText(payload.taskId, 120),
    taskTitle: normalizeText(payload.taskTitle, 160),
    labId: normalizeText(payload.labId, 120),
    evidence: normalizeEvidence(payload.evidence),
    observation: normalizeText(payload.observation),
    impact: normalizeText(payload.impact),
    fixPlan: normalizeText(payload.fixPlan),
    createdAt,
    updatedAt: payload.updatedAt || createdAt,
  };
}

function matchesFilter(report, filter = {}) {
  return (!filter.lessonId || report.lessonId === filter.lessonId)
    && (!filter.taskId || report.taskId === filter.taskId);
}

export async function listReportRecords(filter = {}, dataDir) {
  const reportsDir = getReportsDir(dataDir);

  try {
    const fileNames = await readdir(reportsDir);
    const records = await Promise.all(
      fileNames
        .filter((fileName) => fileName.endsWith('.json'))
        .map(async (fileName) => {
          const raw = await readFile(join(reportsDir, fileName), 'utf8');
          return normalizeReport(JSON.parse(raw));
        }),
    );

    return records
      .filter((record) => matchesFilter(record, filter))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, 50);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return [];
  }
}

export async function createReportRecord(payload, dataDir) {
  const report = normalizeReport(payload);
  const reportsDir = getReportsDir(dataDir);

  if (!report.lessonId || !report.taskId) {
    const error = new Error('lessonId 和 taskId 是必填项');
    error.statusCode = 400;
    throw error;
  }

  await mkdir(reportsDir, { recursive: true });
  await writeFile(join(reportsDir, `${report.id}.json`), `${JSON.stringify(report, null, 2)}\n`, 'utf8');

  return {
    schemaVersion,
    storage: {
      mode: 'json-reports',
      path: reportsDir,
    },
    report,
  };
}

export function getReportStorageInfo(dataDir) {
  return {
    schemaVersion,
    storage: {
      mode: 'json-reports',
      path: getReportsDir(dataDir),
    },
  };
}
