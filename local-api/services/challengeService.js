import { challenges } from '../../src/content/built-in/catalog.js';
import { verifyChallengeFlag } from '../../src/features/challenges/challengeRuntime.js';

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
  const result = verifyChallengeFlag(challenge, flag);

  return {
    challengeId,
    correct: result.correct,
    scoreDelta: result.scoreDelta,
    message: result.message,
    submittedAt: new Date().toISOString(),
  };
}
