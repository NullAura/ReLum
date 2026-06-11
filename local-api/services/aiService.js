import { buildAiRegistry } from '../../src/features/settings/aiRegistry.js';

function sanitizeProvider(provider) {
  return {
    ...provider,
    secretEnv: provider.secretEnv,
    secretConfigured: provider.secretConfigured,
  };
}

export function getAiRegistryReport(env = process.env) {
  const registry = buildAiRegistry(env);

  return {
    connection: 'local-api',
    generatedAt: new Date().toISOString(),
    ...registry,
    providers: registry.providers.map(sanitizeProvider),
  };
}

export function getAiProvider(providerId, env = process.env) {
  const registry = getAiRegistryReport(env);
  const provider = registry.providers.find((item) => item.id === providerId);

  if (!provider) {
    const error = new Error(`Unknown AI provider: ${providerId}`);
    error.statusCode = 404;
    throw error;
  }

  return provider;
}

export function planAiProviderCheck(providerId, env = process.env) {
  const provider = getAiProvider(providerId, env);
  const target = provider.baseUrl ? `${provider.baseUrl}${provider.modelsPath}` : null;

  return {
    providerId,
    dryRun: true,
    target,
    status: provider.status,
    canConnect: provider.status === 'configured',
    reason: provider.status === 'configured'
      ? '配置已存在。模型探测需要用户主动触发后才会执行。'
      : '缺少服务地址或必要的密钥环境变量。',
    secretEnv: provider.secretEnv,
    secretConfigured: provider.secretConfigured,
  };
}

export function redactAiContext(input) {
  return String(input || '')
    .replace(/RL\{[^}]*\}/g, 'RL{REDACTED}')
    .replace(/sk-[A-Za-z0-9_-]{12,}/g, 'sk-REDACTED')
    .replace(/Authorization:\s*Bearer\s+[A-Za-z0-9._-]+/gi, 'Authorization: Bearer REDACTED')
    .replace(/Cookie:\s*[^\n\r]+/gi, 'Cookie: REDACTED');
}
