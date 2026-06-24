import { validateFlagFormat } from './challengeRuntime';
import { requestLocalJson } from '../../shared/api/localApiClient';

export async function submitChallengeFlag(challenge, flag) {
  const localValidation = validateFlagFormat(flag);

  if (localValidation.correct === false) {
    return {
      source: 'client-format-check',
      ...localValidation,
    };
  }

  try {
    const result = await requestLocalJson(challenge.verifier.endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ flag }),
    });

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
  return requestLocalJson(`/api/challenges/${challengeId}/hints/${hintId}/unlock`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
}
