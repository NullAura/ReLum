import { challenges } from '../../src/content/built-in/catalog.js';
import { validateFlagFormat } from '../../src/features/challenges/challengeRuntime.js';
import { challengeFlagRules } from './challengeFlagRules.js';

function findChallenge(challengeId) {
  const challenge = challenges.find((item) => item.id === challengeId);

  if (!challenge) {
    const error = new Error(`Unknown challenge: ${challengeId}`);
    error.statusCode = 404;
    throw error;
  }

  return challenge;
}

export function verifyChallengeSubmission(challengeId, flag) {
  const challenge = findChallenge(challengeId);
  const formatResult = validateFlagFormat(flag);

  if (formatResult.correct === false) {
    return {
      challengeId,
      correct: false,
      scoreDelta: 0,
      message: formatResult.message,
      submittedAt: new Date().toISOString(),
    };
  }

  const rule = challengeFlagRules[challengeId];
  const correct = Boolean(rule) && flag.trim() === rule.value;

  return {
    challengeId,
    correct,
    scoreDelta: correct ? challenge.points : 0,
    message: correct ? 'Flag 正确，挑战已完成。' : '格式正确，但 Flag 不匹配。',
    submittedAt: new Date().toISOString(),
  };
}
