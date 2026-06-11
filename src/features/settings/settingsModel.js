export const runtimeSettings = {
  dockerPath: '/usr/local/bin/docker',
  composePath: '/usr/local/bin/docker compose',
  defaultPortRange: '18080-18120',
  labNetworkPrefix: 'relum-next',
  defaultCpuLimit: '1',
  defaultMemoryLimit: '512m',
  allowPrivileged: false,
  allowHostNetwork: false,
  allowDockerSocketMount: false,
};

export const aiSettings = {
  defaultProvider: 'Ollama local',
  localFirst: true,
  redactBeforeSend: true,
  allowCloudSensitiveContext: false,
  maxContextTokens: 6000,
};
