const DEFAULT_API_BASE = 'http://127.0.0.1:4174';

function getApiBase() {
  return import.meta.env.VITE_RELUM_LOCAL_API_URL || DEFAULT_API_BASE;
}

function createOfflineReply(message, context = {}) {
  const taskTitle = context.taskTitle || '当前任务';
  const question = String(message || '').trim();

  return {
    providerId: 'offline',
    providerName: '本地离线提示',
    model: 'fallback',
    source: 'browser-fallback',
    redacted: true,
    reason: '本地 API 未连接，未向任何模型发送内容。',
    answer: [
      `先按 ${taskTitle} 的本地练习流程推进。`,
      '确认正常请求基线，再只改变一个输入变量。',
      '记录状态码、响应长度、页面文案或本地日志作为证据。',
      '完成后写修复复测：恶意输入失败，正常输入仍可用。',
      question ? `你的问题是：${question.slice(0, 120)}。建议先补齐“现象、对比、证据、复测”四项。` : '',
    ].filter(Boolean).join('\n'),
  };
}

export async function requestAssistantReply({ message, context, providerId }) {
  try {
    const response = await fetch(`${getApiBase()}/api/ai/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, context, providerId }),
    });

    if (!response.ok) {
      throw new Error(`本地服务返回 ${response.status}`);
    }

    return response.json();
  } catch (error) {
    return {
      ...createOfflineReply(message, context),
      reason: `本地服务未连接：${error.message}`,
    };
  }
}
