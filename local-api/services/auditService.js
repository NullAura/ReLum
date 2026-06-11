import { randomUUID } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const serviceDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(serviceDir, '..', '..');
const defaultDataDir = resolve(projectRoot, 'data');
const auditFileName = 'audit.log';
const schemaVersion = 1;

function getDataDir(dataDir = process.env.RELUM_DATA_DIR || defaultDataDir) {
  return resolve(dataDir);
}

function getAuditPath(dataDir) {
  return join(getDataDir(dataDir), auditFileName);
}

function normalizeText(value, maxLength = 600) {
  return String(value || '').trim().slice(0, maxLength);
}

function normalizeSeverity(value) {
  return ['info', 'warning', 'error'].includes(value) ? value : 'info';
}

function normalizeAuditEvent(event) {
  const createdAt = event.createdAt || new Date().toISOString();
  const type = normalizeText(event.type, 80) || 'AUDIT_EVENT';

  return {
    schemaVersion,
    id: event.id || `audit-${Date.now()}-${randomUUID().slice(0, 8)}`,
    type,
    severity: normalizeSeverity(event.severity),
    message: normalizeText(event.message),
    target: normalizeText(event.target, 160),
    createdAt,
    metadata: event.metadata && typeof event.metadata === 'object' ? event.metadata : {},
  };
}

export async function appendAuditEvent(event, dataDir) {
  const auditPath = getAuditPath(dataDir);
  const record = normalizeAuditEvent(event);

  await mkdir(dirname(auditPath), { recursive: true });
  await writeFile(auditPath, `${JSON.stringify(record)}\n`, { encoding: 'utf8', flag: 'a' });

  return record;
}

export async function listAuditEvents(options = {}, dataDir) {
  const auditPath = getAuditPath(dataDir);
  const limit = Number.isFinite(options.limit) ? Math.max(1, Math.min(options.limit, 200)) : 80;

  try {
    const raw = await readFile(auditPath, 'utf8');

    return raw
      .split('\n')
      .filter(Boolean)
      .map((line) => normalizeAuditEvent(JSON.parse(line)))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return [];
  }
}

export function getAuditStorageInfo(dataDir) {
  return {
    schemaVersion,
    storage: {
      mode: 'jsonl-audit-log',
      path: getAuditPath(dataDir),
    },
  };
}
