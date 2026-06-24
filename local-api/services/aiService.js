import { buildAiRegistry } from '../../src/features/settings/aiRegistry.js';
import { getEffectiveLocalSettings } from './runtimeConfigService.js';

const DEFAULT_MODELS = {
  ollama: 'llama3.1',
  'lm-studio': 'local-model',
  'openai-compatible': 'local-model',
  openai: 'gpt-4.1-mini',
  anthropic: 'claude-3-5-haiku-latest',
  gemini: 'gemini-1.5-flash',
  deepseek: 'deepseek-chat',
  groq: 'llama-3.1-8b-instant',
  'azure-openai': 'relum-chat',
};

const FALLBACK_STEPS = [
  '先确认当前任务的正常请求基线，再只改变一个输入变量。',
  '把观察证据写成状态码、响应长度、页面文案或本地日志，而不是只记录 payload。',
  '所有验证都限定在 ReLum 本地靶场；如果涉及真实站点，应停止并换回本机环境。',
  '完成后补一条修复复测：恶意输入失败，正常输入仍可用，错误输入保持稳定响应。',
];

function sanitizeProvider(provider) {
  return {
    ...provider,
    secretEnv: provider.secretEnv,
    secretConfigured: provider.secretConfigured,
  };
}

export function getAiRegistryReport(env = process.env) {
  const settings = getEffectiveLocalSettings(env);
  const registry = buildAiRegistry(env, settings.ai);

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

function getProviderModel(providerId, env = process.env) {
  const envKey = `RELUM_AI_${providerId.replace(/-/g, '_').toUpperCase()}_MODEL`;
  return env[envKey]
    || env.RELUM_AI_DEFAULT_MODEL
    || env.AZURE_OPENAI_DEPLOYMENT
    || DEFAULT_MODELS[providerId]
    || 'local-model';
}

function getProviderSecret(provider, env = process.env) {
  return provider.secretEnv ? env[provider.secretEnv] : null;
}

function safeJoinUrl(baseUrl, path) {
  return `${String(baseUrl || '').replace(/\/+$/, '')}/${String(path || '').replace(/^\/+/, '')}`;
}

function normalizeMessages(message, context) {
  const safeQuestion = redactAiContext(message).slice(0, 1800);
  const safeContext = redactAiContext([
    context?.lessonTitle ? `Lesson: ${context.lessonTitle}` : '',
    context?.taskTitle ? `Task: ${context.taskTitle}` : '',
    context?.taskDetail ? `Task detail: ${context.taskDetail}` : '',
    context?.guide ? `Guide: ${context.guide}` : '',
  ].filter(Boolean).join('\n')).slice(0, 5000);

  return [
    {
      role: 'system',
      content: [
        '你是 ReLum 本地靶场的学习助教。',
        '只围绕用户本机授权靶场、课程任务、证据记录和修复复测回答。',
        '不要要求用户攻击真实第三方目标；涉及敏感凭据或 Flag 时保持脱敏。',
        '回答要短，优先给下一步操作和验收证据。',
      ].join('\n'),
    },
    {
      role: 'user',
      content: `${safeContext}\n\nQuestion: ${safeQuestion}`,
    },
  ];
}

function createFallbackAnswer(message, context, reason) {
  const question = redactAiContext(message).trim();
  const taskTitle = context?.taskTitle || '当前任务';
  const lines = [
    `当前没有可用模型响应，先按 ${taskTitle} 的本地练习流程推进。`,
    ...FALLBACK_STEPS,
  ];

  if (question) {
    lines.push(`针对你的问题：${question.slice(0, 120)}，建议先把“现象 -> 对比 -> 证据 -> 修复复测”四项补齐。`);
  }

  return {
    answer: lines.join('\n'),
    source: 'local-fallback',
    reason,
  };
}

async function fetchJson(fetchImpl, url, options) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetchImpl(url, { ...options, signal: controller.signal });
    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      const error = new Error(payload?.error?.message || payload?.message || `Provider returned ${response.status}`);
      error.statusCode = response.status;
      throw error;
    }

    return payload;
  } finally {
    clearTimeout(timeout);
  }
}

async function requestOpenAiCompatible({ provider, model, messages, apiKey, fetchImpl }) {
  const payload = await fetchJson(fetchImpl, safeJoinUrl(provider.baseUrl, '/chat/completions'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      ...(apiKey ? { Authorization: `Bearer ${apiKey}` } : {}),
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.2,
      stream: false,
    }),
  });

  return payload.choices?.[0]?.message?.content || payload.choices?.[0]?.text || '';
}

async function requestOllama({ provider, model, messages, fetchImpl }) {
  const payload = await fetchJson(fetchImpl, safeJoinUrl(provider.baseUrl, '/api/chat'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      model,
      messages,
      stream: false,
      options: { temperature: 0.2 },
    }),
  });

  return payload.message?.content || payload.response || '';
}

async function requestAnthropic({ provider, model, messages, apiKey, fetchImpl }) {
  const system = messages.find((item) => item.role === 'system')?.content || '';
  const userMessages = messages.filter((item) => item.role !== 'system');
  const payload = await fetchJson(fetchImpl, safeJoinUrl(provider.baseUrl, '/v1/messages'), {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'anthropic-version': '2023-06-01',
      'x-api-key': apiKey,
    },
    body: JSON.stringify({
      model,
      max_tokens: 700,
      temperature: 0.2,
      system,
      messages: userMessages,
    }),
  });

  return payload.content?.map((item) => item.text).filter(Boolean).join('\n') || '';
}

async function requestGemini({ provider, model, messages, apiKey, fetchImpl }) {
  const prompt = messages.map((item) => `${item.role}: ${item.content}`).join('\n\n');
  const payload = await fetchJson(
    fetchImpl,
    `${safeJoinUrl(provider.baseUrl, `/v1beta/models/${model}:generateContent`)}?key=${encodeURIComponent(apiKey)}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.2, maxOutputTokens: 700 },
      }),
    },
  );

  return payload.candidates?.[0]?.content?.parts?.map((part) => part.text).filter(Boolean).join('\n') || '';
}

async function requestAzureOpenAi({ provider, model, messages, apiKey, fetchImpl, env }) {
  const apiVersion = env.AZURE_OPENAI_API_VERSION || '2024-02-15-preview';
  const url = `${safeJoinUrl(provider.baseUrl, `/openai/deployments/${model}/chat/completions`)}?api-version=${encodeURIComponent(apiVersion)}`;
  const payload = await fetchJson(fetchImpl, url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-key': apiKey,
    },
    body: JSON.stringify({
      messages,
      temperature: 0.2,
      stream: false,
    }),
  });

  return payload.choices?.[0]?.message?.content || '';
}

async function requestProviderChat({ provider, model, messages, apiKey, fetchImpl, env }) {
  if (provider.id === 'ollama') {
    return requestOllama({ provider, model, messages, fetchImpl });
  }

  if (provider.protocol === 'anthropic') {
    return requestAnthropic({ provider, model, messages, apiKey, fetchImpl });
  }

  if (provider.protocol === 'gemini') {
    return requestGemini({ provider, model, messages, apiKey, fetchImpl });
  }

  if (provider.protocol === 'azure-openai') {
    return requestAzureOpenAi({ provider, model, messages, apiKey, fetchImpl, env });
  }

  return requestOpenAiCompatible({ provider, model, messages, apiKey, fetchImpl });
}

export async function chatWithAiAssistant(body = {}, options = {}) {
  const env = options.env || process.env;
  const fetchImpl = options.fetchImpl || globalThis.fetch;
  const settings = getEffectiveLocalSettings(env);
  const registry = getAiRegistryReport(env);
  const providerId = body.providerId || settings.ai.defaultProvider || registry.defaultProviderId;
  const provider = registry.providers.find((item) => item.id === providerId);

  if (!provider) {
    const error = new Error(`Unknown AI provider: ${providerId}`);
    error.statusCode = 404;
    throw error;
  }

  const context = body.context || {};
  const question = String(body.message || '').trim();
  if (!question) {
    const error = new Error('AI message is required.');
    error.statusCode = 400;
    throw error;
  }

  if (provider.status !== 'configured' || !fetchImpl) {
    const fallback = createFallbackAnswer(question, context, 'Provider 未配置或当前运行环境不支持网络请求。');
    return {
      providerId,
      providerName: provider.name,
      model: getProviderModel(provider.id, env),
      redacted: true,
      ...fallback,
    };
  }

  const model = body.model || getProviderModel(provider.id, env);
  const messages = normalizeMessages(question, context);
  const apiKey = getProviderSecret(provider, env);

  try {
    const answer = await requestProviderChat({
      provider,
      model,
      messages,
      apiKey,
      fetchImpl,
      env,
    });

    if (!answer.trim()) {
      throw new Error('Provider returned an empty response.');
    }

    return {
      providerId,
      providerName: provider.name,
      model,
      source: provider.kind,
      redacted: true,
      answer: redactAiContext(answer).slice(0, 4000),
      reason: '模型已通过本地 API 网关响应。',
    };
  } catch (error) {
    const fallback = createFallbackAnswer(question, context, `Provider 请求失败：${error.message}`);
    return {
      providerId,
      providerName: provider.name,
      model,
      redacted: true,
      ...fallback,
    };
  }
}
