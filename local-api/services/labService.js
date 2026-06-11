import { spawnSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { labManifest } from '../../src/content/built-in/catalog.js';
import { createLabRuntimeSnapshot, getComposeCommandPlan, LAB_ACTIONS } from '../../src/features/labs/labRuntime.js';

const serviceDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(serviceDir, '..', '..');
const labs = [labManifest];

function findLab(labId) {
  const lab = labs.find((item) => item.id === labId);

  if (!lab) {
    const error = new Error(`Unknown lab: ${labId}`);
    error.statusCode = 404;
    throw error;
  }

  return lab;
}

function detectCommand(command, args) {
  const result = spawnSync(command, args, { encoding: 'utf8' });

  if (result.error) {
    return {
      available: false,
      detail: result.error.code || result.error.message,
    };
  }

  return {
    available: result.status === 0,
    detail: (result.stdout || result.stderr || '').trim(),
  };
}

function parseComposePsOutput(output) {
  const trimmed = output.trim();
  if (!trimmed) return [];

  try {
    const parsed = JSON.parse(trimmed);
    return Array.isArray(parsed) ? parsed : [parsed];
  } catch {
    return trimmed
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => JSON.parse(line));
  }
}

function normalizeServiceStatus(row) {
  const state = String(row.State || row.Status || '').toLowerCase();
  const health = String(row.Health || '').toLowerCase();

  if (health.includes('unhealthy')) return 'unhealthy';
  if (health.includes('healthy')) return 'healthy';
  if (state.includes('running')) return 'running';
  if (state.includes('exit')) return 'exited';
  return state || 'unknown';
}

function detectComposeProject(manifest) {
  const result = spawnSync('docker', ['compose', '-p', manifest.project, '-f', manifest.composeFile, 'ps', '--format', 'json'], {
    cwd: projectRoot,
    encoding: 'utf8',
  });

  if (result.error) {
    return {
      status: 'not-running',
      detail: result.error.code || result.error.message,
      services: [],
      serviceStatuses: {},
    };
  }

  if (result.status !== 0) {
    return {
      status: 'not-running',
      detail: (result.stderr || result.stdout || '').trim(),
      services: [],
      serviceStatuses: {},
    };
  }

  const rows = parseComposePsOutput(result.stdout || '');
  const serviceStatuses = Object.fromEntries(
    rows.map((row) => [row.Service, {
      status: normalizeServiceStatus(row),
      raw: row,
    }]),
  );
  const expectedServices = manifest.services.map((service) => service.name);
  const runningServices = expectedServices.filter((service) => ['healthy', 'running'].includes(serviceStatuses[service]?.status));

  if (!rows.length) {
    return {
      status: 'not-running',
      detail: 'No Compose services are running for this project.',
      services: rows,
      serviceStatuses,
    };
  }

  if (runningServices.length === expectedServices.length) {
    return {
      status: 'healthy',
      detail: `${runningServices.length}/${expectedServices.length} services running.`,
      services: rows,
      serviceStatuses,
    };
  }

  return {
    status: runningServices.length > 0 ? 'partial' : 'stopped',
    detail: `${runningServices.length}/${expectedServices.length} services running.`,
    services: rows,
    serviceStatuses,
  };
}

export function detectDockerEnvironment() {
  return {
    docker: detectCommand('docker', ['--version']),
    compose: detectCommand('docker', ['compose', 'version']),
  };
}

export function listLabs() {
  return labs.map((lab) => ({
    id: lab.id,
    title: lab.title,
    runtime: lab.runtime,
    composeFile: lab.composeFile,
    services: lab.services.length,
    status: lab.status,
  }));
}

export function getLabRuntimeSnapshot(labId) {
  const lab = findLab(labId);
  const environment = detectDockerEnvironment();
  const composeProject = environment.docker.available && environment.compose.available
    ? detectComposeProject(lab)
    : { status: 'not-ready', detail: 'Docker or Compose is unavailable.', services: [], serviceStatuses: {} };

  return createLabRuntimeSnapshot(lab, {
    connection: 'local-api',
    docker: environment.docker,
    compose: environment.compose,
    status: composeProject.status,
    composeProject,
    serviceStatuses: composeProject.serviceStatuses,
  });
}

export function planLabAction(labId, action) {
  const lab = findLab(labId);

  if (!LAB_ACTIONS.includes(action)) {
    const error = new Error(`Unsupported action: ${action}`);
    error.statusCode = 400;
    throw error;
  }

  const snapshot = getLabRuntimeSnapshot(labId);
  const plan = getComposeCommandPlan(lab, action);
  const blocked = snapshot.safetyReport.status === 'blocked';

  return {
    labId,
    action,
    executed: false,
    dryRun: true,
    blocked,
    reason: blocked ? 'Manifest safety review blocked this action.' : 'Dry run only. Execute support is intentionally gated.',
    projectRoot,
    plan: { ...plan, cwd: projectRoot },
    safetyReport: snapshot.safetyReport,
    docker: snapshot.docker,
    compose: snapshot.compose,
  };
}
