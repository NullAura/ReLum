import { aiSettings } from './settingsModel.js';

export const aiProviderCatalog = [
  {
    id: 'ollama',
    name: 'Ollama',
    kind: 'local',
    protocol: 'openai-compatible',
    baseUrl: 'http://127.0.0.1:11434',
    env: 'RELUM_AI_OLLAMA_BASE_URL',
    secretEnv: null,
    modelsPath: '/api/tags',
    capabilities: ['chat', 'local', 'embeddings'],
  },
  {
    id: 'lm-studio',
    name: 'LM Studio',
    kind: 'local',
    protocol: 'openai-compatible',
    baseUrl: 'http://127.0.0.1:1234/v1',
    env: 'RELUM_AI_LM_STUDIO_BASE_URL',
    secretEnv: null,
    modelsPath: '/models',
    capabilities: ['chat', 'local'],
  },
  {
    id: 'openai-compatible',
    name: 'OpenAI-compatible',
    kind: 'custom',
    protocol: 'openai-compatible',
    baseUrl: null,
    env: 'RELUM_AI_OPENAI_COMPAT_BASE_URL',
    secretEnv: 'RELUM_AI_OPENAI_COMPAT_API_KEY',
    modelsPath: '/models',
    capabilities: ['chat', 'custom-endpoint'],
  },
  {
    id: 'openai',
    name: 'OpenAI',
    kind: 'cloud',
    protocol: 'openai',
    baseUrl: 'https://api.openai.com/v1',
    env: 'RELUM_AI_OPENAI_BASE_URL',
    secretEnv: 'OPENAI_API_KEY',
    modelsPath: '/models',
    capabilities: ['chat', 'cloud'],
  },
  {
    id: 'anthropic',
    name: 'Anthropic',
    kind: 'cloud',
    protocol: 'anthropic',
    baseUrl: 'https://api.anthropic.com',
    env: 'RELUM_AI_ANTHROPIC_BASE_URL',
    secretEnv: 'ANTHROPIC_API_KEY',
    modelsPath: '/v1/models',
    capabilities: ['chat', 'cloud'],
  },
  {
    id: 'gemini',
    name: 'Gemini',
    kind: 'cloud',
    protocol: 'gemini',
    baseUrl: 'https://generativelanguage.googleapis.com',
    env: 'RELUM_AI_GEMINI_BASE_URL',
    secretEnv: 'GEMINI_API_KEY',
    modelsPath: '/v1beta/models',
    capabilities: ['chat', 'cloud'],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek',
    kind: 'cloud',
    protocol: 'openai-compatible',
    baseUrl: 'https://api.deepseek.com',
    env: 'RELUM_AI_DEEPSEEK_BASE_URL',
    secretEnv: 'DEEPSEEK_API_KEY',
    modelsPath: '/models',
    capabilities: ['chat', 'cloud'],
  },
  {
    id: 'groq',
    name: 'Groq',
    kind: 'cloud',
    protocol: 'openai-compatible',
    baseUrl: 'https://api.groq.com/openai/v1',
    env: 'RELUM_AI_GROQ_BASE_URL',
    secretEnv: 'GROQ_API_KEY',
    modelsPath: '/models',
    capabilities: ['chat', 'cloud'],
  },
  {
    id: 'azure-openai',
    name: 'Azure OpenAI',
    kind: 'cloud',
    protocol: 'azure-openai',
    baseUrl: null,
    env: 'AZURE_OPENAI_ENDPOINT',
    secretEnv: 'AZURE_OPENAI_API_KEY',
    modelsPath: '/openai/deployments',
    capabilities: ['chat', 'cloud', 'enterprise'],
  },
];

export const aiSafetyPolicy = {
  localFirst: aiSettings.localFirst,
  redactBeforeSend: aiSettings.redactBeforeSend,
  allowCloudSensitiveContext: aiSettings.allowCloudSensitiveContext,
  maxContextTokens: aiSettings.maxContextTokens,
  redactionRules: [
    { id: 'flag', label: 'Flag', pattern: 'RL{...}' },
    { id: 'api-key', label: 'API Key', pattern: 'sk-...' },
    { id: 'bearer-token', label: 'Bearer Token', pattern: 'Authorization: Bearer ...' },
    { id: 'cookie', label: 'Cookie', pattern: 'Cookie: ...' },
  ],
};

export function createAiSafetyPolicy(settings = aiSettings) {
  return {
    localFirst: settings.localFirst,
    redactBeforeSend: settings.redactBeforeSend,
    allowCloudSensitiveContext: settings.allowCloudSensitiveContext,
    maxContextTokens: settings.maxContextTokens,
    redactionRules: aiSafetyPolicy.redactionRules,
  };
}

export function resolveProvider(provider, env = {}) {
  const baseUrl = env[provider.env] || provider.baseUrl;
  const hasSecret = provider.secretEnv ? Boolean(env[provider.secretEnv]) : true;
  const configured = Boolean(baseUrl) && hasSecret;

  return {
    id: provider.id,
    name: provider.name,
    kind: provider.kind,
    protocol: provider.protocol,
    baseUrl,
    baseUrlSource: env[provider.env] ? provider.env : provider.baseUrl ? 'default' : 'missing',
    secretEnv: provider.secretEnv,
    secretConfigured: hasSecret,
    status: configured ? 'configured' : 'needs-config',
    modelsPath: provider.modelsPath,
    capabilities: provider.capabilities,
  };
}

export function buildAiRegistry(env = {}, settings = aiSettings) {
  const providers = aiProviderCatalog.map((provider) => resolveProvider(provider, env));
  const localProviders = providers.filter((provider) => provider.kind === 'local');
  const cloudProviders = providers.filter((provider) => provider.kind === 'cloud');
  const customProviders = providers.filter((provider) => provider.kind === 'custom');
  const configuredProviders = providers.filter((provider) => provider.status === 'configured');

  return {
    policy: createAiSafetyPolicy(settings),
    defaultProviderId: settings.defaultProvider,
    providers,
    summary: {
      total: providers.length,
      local: localProviders.length,
      cloud: cloudProviders.length,
      custom: customProviders.length,
      configured: configuredProviders.length,
    },
  };
}
