import { challenges } from '../../src/content/built-in/catalog.js';
import { validateFlagFormat } from '../../src/features/challenges/challengeRuntime.js';
import { challengeFlagRules } from './challengeFlagRules.js';
import { loadProgressRecord, saveProgressRecord } from './progressService.js';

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

function createAuditEntry(type, message, severity = 'info') {
  return {
    id: `audit-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    message,
    severity,
  };
}

function createFlagPreview(flag) {
  return String(flag || '').trim().replace(/\{.*\}/, '{...}');
}

export async function submitChallengeFlag(challengeId, flag, dataDir) {
  const challenge = findChallenge(challengeId);
  const verification = verifyChallengeSubmission(challengeId, flag);
  const record = await loadProgressRecord(dataDir);
  const progress = record.progress;
  const wasSolved = progress.challengeStatus[challengeId] === 'solved';
  const scoreDelta = verification.correct && !wasSolved ? challenge.points : 0;
  const message = verification.correct && wasSolved
    ? 'Flag 正确，挑战已完成；本次不重复计分。'
    : verification.message;
  const submission = {
    challengeId,
    flagPreview: createFlagPreview(flag),
    correct: verification.correct,
    message,
    scoreDelta,
    source: 'local-api',
    submittedAt: verification.submittedAt,
  };

  const nextProgress = {
    ...progress,
    flagSubmissions: [submission, ...progress.flagSubmissions].slice(0, 16),
    challengeStatus: {
      ...progress.challengeStatus,
      [challengeId]: verification.correct ? 'solved' : wasSolved ? 'solved' : 'started',
    },
    score: progress.score + scoreDelta,
    auditLog: [
      createAuditEntry(
        'FLAG_SUBMITTED',
        `${verification.correct ? '通过' : '失败'}：${challenge.title}`,
        verification.correct ? 'info' : 'warning',
      ),
      ...progress.auditLog,
    ].slice(0, 100),
  };

  const savedRecord = await saveProgressRecord(nextProgress, dataDir);

  return {
    ...verification,
    message,
    scoreDelta,
    alreadySolved: verification.correct && wasSolved,
    submission,
    progress: savedRecord.progress,
  };
}

export async function unlockChallengeHint(challengeId, hintId, dataDir) {
  const challenge = findChallenge(challengeId);
  const hint = challenge.hints?.find((item) => item.id === hintId);

  if (!hint) {
    const error = new Error(`Unknown hint: ${hintId}`);
    error.statusCode = 404;
    throw error;
  }

  const record = await loadProgressRecord(dataDir);
  const progress = record.progress;
  const existing = progress.unlockedHints[challengeId] || [];

  if (existing.includes(hintId)) {
    return {
      challengeId,
      hint,
      unlocked: true,
      alreadyUnlocked: true,
      scoreDelta: 0,
      message: '提示已解锁。',
      progress,
    };
  }

  const nextScore = Math.max(0, progress.score - hint.cost);
  const scoreDelta = nextScore - progress.score;
  const nextProgress = {
    ...progress,
    unlockedHints: {
      ...progress.unlockedHints,
      [challengeId]: [...existing, hintId],
    },
    score: nextScore,
    auditLog: [
      createAuditEntry(
        'HINT_UNLOCKED',
        `解锁提示：${hint.text}，扣分 ${hint.cost}`,
        hint.cost > 0 ? 'warning' : 'info',
      ),
      ...progress.auditLog,
    ].slice(0, 100),
  };

  const savedRecord = await saveProgressRecord(nextProgress, dataDir);

  return {
    challengeId,
    hint,
    unlocked: true,
    alreadyUnlocked: false,
    scoreDelta,
    message: hint.cost > 0 ? `提示已解锁，扣分 ${hint.cost}。` : '提示已解锁。',
    progress: savedRecord.progress,
  };
}
