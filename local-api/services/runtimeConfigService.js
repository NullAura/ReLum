import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { readdir, readFile, stat } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createEffectiveSettings } from '../../src/features/settings/settingsModel.js';

const serviceDir = dirname(fileURLToPath(import.meta.url));
const projectRoot = resolve(serviceDir, '..', '..');
const defaultDataDir = resolve(projectRoot, 'data');
const defaultConfigPath = resolve(projectRoot, 'relum.config.json');

function getDataDir(env = process.env) {
  return resolve(env.RELUM_DATA_DIR || defaultDataDir);
}

function getConfigPath(env = process.env) {
  return resolve(env.RELUM_CONFIG_FILE || defaultConfigPath);
}

export function getEffectiveLocalSettings(env = process.env) {
  const configPath = getConfigPath(env);

  try {
    return createEffectiveSettings(JSON.parse(readFileSync(configPath, 'utf8')), env);
  } catch {
    return createEffectiveSettings({}, env);
  }
}

function splitCommandLine(commandLine) {
  return String(commandLine || '').trim().split(/\s+/).filter(Boolean);
}

function detectExecutable(command, args = []) {
  const executable = splitCommandLine(command)[0] || command;
  const version = spawnSync(executable, args, { encoding: 'utf8' });
  const pathResult = spawnSync('which', [executable], { encoding: 'utf8' });

  if (version.error) {
    return {
      command,
      resolvedPath: pathResult.status === 0 ? pathResult.stdout.trim() : '',
      available: false,
      detail: version.error.code || version.error.message,
    };
  }

  return {
    command,
    resolvedPath: pathResult.status === 0 ? pathResult.stdout.trim() : '',
    available: version.status === 0,
    detail: (version.stdout || version.stderr || '').trim(),
  };
}

function detectCompose(commandLine) {
  const parts = splitCommandLine(commandLine);
  const executable = parts[0] || 'docker';
  const baseArgs = parts.slice(1);
  const args = baseArgs.length ? [...baseArgs, 'version'] : ['compose', 'version'];
  const result = spawnSync(executable, args, { encoding: 'utf8' });
  const pathResult = spawnSync('which', [executable], { encoding: 'utf8' });

  if (result.error) {
    return {
      command: commandLine,
      resolvedPath: pathResult.status === 0 ? pathResult.stdout.trim() : '',
      available: false,
      detail: result.error.code || result.error.message,
    };
  }

  return {
    command: commandLine,
    resolvedPath: pathResult.status === 0 ? pathResult.stdout.trim() : '',
    available: result.status === 0,
    detail: (result.stdout || result.stderr || '').trim(),
  };
}

async function readConfigRecord(configPath) {
  try {
    const [raw, fileStat] = await Promise.all([readFile(configPath, 'utf8'), stat(configPath)]);
    return {
      exists: true,
      path: configPath,
      source: 'file',
      updatedAt: fileStat.mtime.toISOString(),
      bytes: fileStat.size,
      config: JSON.parse(raw),
      error: '',
    };
  } catch (error) {
    if (error.code === 'ENOENT') {
      return {
        exists: false,
        path: configPath,
        source: 'defaults',
        updatedAt: null,
        bytes: 0,
        config: {},
        error: '',
      };
    }

    return {
      exists: true,
      path: configPath,
      source: 'invalid-file',
      updatedAt: null,
      bytes: 0,
      config: {},
      error: error.message,
    };
  }
}

async function getPathStat(path) {
  try {
    const fileStat = await stat(path);
    return {
      exists: true,
      type: fileStat.isDirectory() ? 'directory' : 'file',
      bytes: fileStat.size,
      updatedAt: fileStat.mtime.toISOString(),
    };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return {
      exists: false,
      type: 'missing',
      bytes: 0,
      updatedAt: null,
    };
  }
}

async function countDirectoryFiles(dirPath) {
  try {
    const entries = await readdir(dirPath, { withFileTypes: true });
    let fileCount = 0;
    let byteSize = 0;

    for (const entry of entries) {
      const entryPath = join(dirPath, entry.name);
      if (entry.isDirectory()) {
        const nested = await countDirectoryFiles(entryPath);
        fileCount += nested.fileCount;
        byteSize += nested.byteSize;
      } else if (entry.isFile()) {
        const fileStat = await stat(entryPath);
        fileCount += 1;
        byteSize += fileStat.size;
      }
    }

    return { fileCount, byteSize };
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    return { fileCount: 0, byteSize: 0 };
  }
}

async function createStorageRecord(id, label, mode, path) {
  const pathStat = await getPathStat(path);
  const directoryStats = pathStat.type === 'directory' ? await countDirectoryFiles(path) : null;

  return {
    id,
    label,
    mode,
    path,
    ...pathStat,
    fileCount: directoryStats?.fileCount || (pathStat.exists && pathStat.type === 'file' ? 1 : 0),
    byteSize: directoryStats?.byteSize || pathStat.bytes,
  };
}

function createSourceReport(configRecord, env) {
  return {
    configFile: configRecord.exists ? configRecord.path : '',
    env: {
      dataDir: Boolean(env.RELUM_DATA_DIR),
      configFile: Boolean(env.RELUM_CONFIG_FILE),
      dockerPath: Boolean(env.RELUM_DOCKER_BIN),
      composePath: Boolean(env.RELUM_COMPOSE_COMMAND),
      portRange: Boolean(env.RELUM_PORT_RANGE),
      aiDefaultProvider: Boolean(env.RELUM_AI_DEFAULT_PROVIDER),
      aiMaxContextTokens: Boolean(env.RELUM_AI_MAX_CONTEXT_TOKENS),
    },
  };
}

export async function getRuntimeConfigReport(env = process.env) {
  const configPath = getConfigPath(env);
  const dataDir = getDataDir(env);
  const configRecord = await readConfigRecord(configPath);
  const effective = createEffectiveSettings(configRecord.config, env);
  const storageRecords = await Promise.all([
    createStorageRecord('data-dir', '数据目录', 'directory', dataDir),
    createStorageRecord('progress', '学习进度', 'json-store', join(dataDir, 'progress.json')),
    createStorageRecord('audit', '审计日志', 'jsonl-audit-log', join(dataDir, 'audit.log')),
    createStorageRecord('reports', '复盘报告', 'json-reports', join(dataDir, 'reports')),
  ]);

  return {
    connection: 'local-api',
    generatedAt: new Date().toISOString(),
    projectRoot,
    localApi: {
      pid: process.pid,
      node: process.version,
      port: Number(env.RELUM_LOCAL_API_PORT || 4174),
      dataDir,
    },
    config: {
      schemaVersion: 1,
      exists: configRecord.exists,
      source: configRecord.source,
      path: configRecord.path,
      updatedAt: configRecord.updatedAt,
      bytes: configRecord.bytes,
      error: configRecord.error,
      sources: createSourceReport(configRecord, env),
      effective,
    },
    runtime: {
      docker: detectExecutable(effective.runtime.dockerPath, ['--version']),
      compose: detectCompose(effective.runtime.composePath),
      portRange: effective.runtime.defaultPortRange,
      labNetworkPrefix: effective.runtime.labNetworkPrefix,
      resourceLimits: {
        cpu: effective.runtime.defaultCpuLimit,
        memory: effective.runtime.defaultMemoryLimit,
      },
    },
    ai: effective.ai,
    security: effective.security,
    storage: {
      mode: 'local-filesystem',
      records: storageRecords,
    },
  };
}
