export const runtimeSettings = {
  dockerPath: 'docker',
  composePath: 'docker compose',
  defaultPortRange: '18080-18120',
  labNetworkPrefix: 'relum-next',
  defaultCpuLimit: '1',
  defaultMemoryLimit: '512m',
  allowPrivileged: false,
  allowHostNetwork: false,
  allowDockerSocketMount: false,
};

export const aiSettings = {
  defaultProvider: 'ollama',
  localFirst: true,
  redactBeforeSend: true,
  allowCloudSensitiveContext: false,
  maxContextTokens: 6000,
};

function pickObject(value) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
}

function pickBoolean(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}

function pickString(value, fallback) {
  return typeof value === 'string' && value.trim() ? value.trim() : fallback;
}

function pickNumber(value, fallback) {
  return Number.isFinite(Number(value)) ? Number(value) : fallback;
}

export function createEffectiveSettings(config = {}, env = {}) {
  const runtimeConfig = pickObject(config.runtime);
  const aiConfig = pickObject(config.ai);
  const securityConfig = pickObject(config.security);

  const dockerPath = pickString(env.RELUM_DOCKER_BIN, pickString(runtimeConfig.dockerPath, runtimeSettings.dockerPath));
  const composeFallback = dockerPath === runtimeSettings.dockerPath ? runtimeSettings.composePath : `${dockerPath} compose`;
  const runtime = {
    dockerPath,
    composePath: pickString(env.RELUM_COMPOSE_COMMAND, pickString(runtimeConfig.composePath, composeFallback)),
    defaultPortRange: pickString(env.RELUM_PORT_RANGE, pickString(runtimeConfig.defaultPortRange, runtimeSettings.defaultPortRange)),
    labNetworkPrefix: pickString(env.RELUM_LAB_NETWORK_PREFIX, pickString(runtimeConfig.labNetworkPrefix, runtimeSettings.labNetworkPrefix)),
    defaultCpuLimit: pickString(env.RELUM_LAB_CPU_LIMIT, pickString(runtimeConfig.defaultCpuLimit, runtimeSettings.defaultCpuLimit)),
    defaultMemoryLimit: pickString(env.RELUM_LAB_MEMORY_LIMIT, pickString(runtimeConfig.defaultMemoryLimit, runtimeSettings.defaultMemoryLimit)),
  };

  const security = {
    allowPrivileged: pickBoolean(securityConfig.allowPrivileged, runtimeSettings.allowPrivileged),
    allowHostNetwork: pickBoolean(securityConfig.allowHostNetwork, runtimeSettings.allowHostNetwork),
    allowDockerSocketMount: pickBoolean(securityConfig.allowDockerSocketMount, runtimeSettings.allowDockerSocketMount),
  };

  const ai = {
    defaultProvider: pickString(env.RELUM_AI_DEFAULT_PROVIDER, pickString(aiConfig.defaultProvider, aiSettings.defaultProvider)),
    localFirst: pickBoolean(aiConfig.localFirst, aiSettings.localFirst),
    redactBeforeSend: pickBoolean(aiConfig.redactBeforeSend, aiSettings.redactBeforeSend),
    allowCloudSensitiveContext: pickBoolean(aiConfig.allowCloudSensitiveContext, aiSettings.allowCloudSensitiveContext),
    maxContextTokens: pickNumber(env.RELUM_AI_MAX_CONTEXT_TOKENS, pickNumber(aiConfig.maxContextTokens, aiSettings.maxContextTokens)),
  };

  return { runtime, security, ai };
}
