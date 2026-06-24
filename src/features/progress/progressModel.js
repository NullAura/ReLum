import { challenges, lesson } from '../../content/built-in/catalog.js';

function getValidTaskId(taskId) {
  return lesson.tasks.some((task) => task.id === taskId) ? taskId : lesson.tasks[0].id;
}

export function createTaskStatus(selectedTaskId = lesson.tasks[0].id) {
  const activeTaskId = getValidTaskId(selectedTaskId);

  return Object.fromEntries(
    lesson.tasks.map((task) => [task.id, task.id === activeTaskId ? 'active' : 'pending']),
  );
}

function createInitialChallengeStatus() {
  return Object.fromEntries(challenges.map((challenge) => [challenge.id, 'available']));
}

export function getSolvedChallengeCount(progress = {}) {
  return Object.values(progress.challengeStatus || {}).filter((status) => status === 'solved').length;
}

export function normalizeProgressState(progress = {}) {
  if (isLegacySeedProgress(progress)) {
    return createInitialProgress();
  }

  const selectedTaskId = getValidTaskId(progress.selectedTaskId);
  const challengeStatus = {
    ...createInitialChallengeStatus(),
    ...(progress.challengeStatus || {}),
  };

  const next = {
    selectedTaskId,
    taskStatus: createTaskStatus(selectedTaskId),
    challengeStatus,
    unlockedHints: { ...(progress.unlockedHints || {}) },
    flagSubmissions: Array.isArray(progress.flagSubmissions) ? progress.flagSubmissions.slice(0, 16) : [],
    score: Number.isFinite(progress.score) ? progress.score : 0,
    completedTasks: 0,
    labSessions: Number.isFinite(progress.labSessions) ? progress.labSessions : 0,
    auditLog: Array.isArray(progress.auditLog) ? progress.auditLog.slice(0, 100) : [],
  };

  return {
    ...next,
    completedTasks: getSolvedChallengeCount(next),
  };
}

export function normalizeClientProgressState(progress = {}) {
  return normalizeProgressState({
    ...createInitialProgress(),
    selectedTaskId: progress?.selectedTaskId,
  });
}

export function createInitialProgress() {
  const selectedTaskId = lesson.tasks[0].id;

  return {
    selectedTaskId,
    taskStatus: createTaskStatus(selectedTaskId),
    challengeStatus: createInitialChallengeStatus(),
    unlockedHints: {},
    flagSubmissions: [],
    score: 0,
    completedTasks: 0,
    labSessions: 0,
    auditLog: [],
  };
}

export function isLegacySeedProgress(progress) {
  if (!progress || progress.score !== 0) {
    return false;
  }

  const taskStatus = progress.taskStatus || {};
  const challengeStatus = progress.challengeStatus || {};
  const unlockedHints = progress.unlockedHints || {};
  const auditLog = progress.auditLog || [];
  const hasOnlyDefaultHint = Array.isArray(unlockedHints['challenge-sqli-character-login'])
    && unlockedHints['challenge-sqli-character-login'].length === 1
    && unlockedHints['challenge-sqli-character-login'][0] === 'hint-1';
  const hasNoRealActivity = progress.selectedTaskId === 'baseline'
    && taskStatus.baseline === 'active'
    && taskStatus.error === 'pending'
    && taskStatus.boolean === 'pending'
    && taskStatus.scope === 'pending'
    && taskStatus.dump === 'pending'
    && taskStatus.flag === 'pending'
    && challengeStatus['challenge-sqli-character-login'] === 'available'
    && challengeStatus['challenge-linux-find'] === 'available'
    && challengeStatus['challenge-soc-timeline'] === 'available'
    && Array.isArray(progress.flagSubmissions)
    && progress.flagSubmissions.length === 0
    && progress.completedTasks === 0
    && progress.labSessions === 0
    && auditLog.length === 0;

  return (hasNoRealActivity && hasOnlyDefaultHint)
    || (progress.completedTasks === 2
    && progress.labSessions === 1
    && progress.selectedTaskId === 'baseline'
    && taskStatus.baseline === 'done'
    && taskStatus.error === 'done'
    && taskStatus.boolean === 'active'
    && taskStatus.scope === 'pending'
    && taskStatus.dump === 'pending'
    && taskStatus.flag === 'pending'
    && challengeStatus['challenge-sqli-character-login'] === 'started'
    && Array.isArray(unlockedHints['challenge-sqli-character-login'])
    && unlockedHints['challenge-sqli-character-login'].length === 1
    && unlockedHints['challenge-sqli-character-login'][0] === 'hint-1'
    && Array.isArray(progress.flagSubmissions)
    && progress.flagSubmissions.length === 0
    && auditLog.length === 2
    && auditLog[0]?.id === 'audit-1'
    && auditLog[1]?.id === 'audit-2');
}
