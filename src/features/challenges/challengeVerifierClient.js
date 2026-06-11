import { validateFlagFormat } from './challengeRuntime';

const DEFAULT_API_BASE = 'http://127.0.0.1:4174';

function getApiBase() {
  return import.meta.env.VITE_RELUM_LOCAL_API_URL || DEFAULT_API_BASE;
}

export async function submitChallengeFlag(challenge, flag) {
  const localValidation = validateFlagFormat(flag);

  if (localValidation.correct === false) {
    return {
      source: 'client-format-check',
      ...localValidation,
    };
  }

  try {
    const response = await fetch(`${getApiBase()}${challenge.verifier.endpoint}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flag }),
    });

    if (!response.ok) {
      throw new Error(`本地服务返回 ${response.status}`);
    }

    const result = await response.json();

    return {
      source: 'local-api',
      ...result,
    };
  } catch (error) {
    return {
      source: 'client-format-check',
      correct: false,
      scoreDelta: 0,
      message: `本地服务未连接：${error.message}`,
    };
  }
}

export async function requestHintUnlock(challengeId, hintId) {
  const response = await fetch(`${getApiBase()}/api/challenges/${challengeId}/hints/${hintId}/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });

  if (!response.ok) {
    throw new Error(`本地服务返回 ${response.status}`);
  }

  return response.json();
}
