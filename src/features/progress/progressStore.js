import { challenges, lesson } from '../../content/built-in/catalog';

const STORAGE_KEY = 'relum-next-progress-v1';

export function createInitialProgress() {
  return {
    selectedTaskId: lesson.tasks.find((task) => task.status === 'active')?.id || lesson.tasks[0].id,
    taskStatus: Object.fromEntries(lesson.tasks.map((task) => [task.id, task.status])),
    challengeStatus: Object.fromEntries(challenges.map((challenge) => [challenge.id, challenge.status])),
    unlockedHints: { 'challenge-sqli-character-login': ['hint-1'] },
    flagSubmissions: [],
    score: 0,
    completedTasks: lesson.tasks.filter((task) => task.status === 'done').length,
    labSessions: 1,
    auditLog: [
      { id: 'audit-1', type: 'LAB_STARTED', message: '启动 lab-web-sqli-basic', severity: 'info' },
      { id: 'audit-2', type: 'HINT_UNLOCKED', message: '解锁 hint-1，无扣分', severity: 'info' },
    ],
  };
}

export function loadProgress() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? { ...createInitialProgress(), ...JSON.parse(raw) } : createInitialProgress();
  } catch {
    return createInitialProgress();
  }
}

export function saveProgress(progress) {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(progress));
}

export function progressReducer(state, action) {
  switch (action.type) {
    case 'SELECT_TASK':
      return { ...state, selectedTaskId: action.taskId };
    case 'COMPLETE_TASK': {
      const wasCompleted = state.taskStatus[action.taskId] === 'done';
      return {
        ...state,
        taskStatus: { ...state.taskStatus, [action.taskId]: 'done' },
        completedTasks: wasCompleted ? state.completedTasks : state.completedTasks + 1,
        auditLog: [
          { id: `audit-${Date.now()}`, type: 'TASK_COMPLETED', message: `完成任务 ${action.taskId}`, severity: 'info' },
          ...state.auditLog,
        ],
      };
    }
    case 'UNLOCK_HINT': {
      const existing = state.unlockedHints[action.challengeId] || [];
      if (existing.includes(action.hintId)) {
        return state;
      }

      return {
        ...state,
        unlockedHints: {
          ...state.unlockedHints,
          [action.challengeId]: [...existing, action.hintId],
        },
        score: Math.max(0, state.score - action.cost),
        auditLog: [
          {
            id: `audit-${Date.now()}`,
            type: 'HINT_UNLOCKED',
            message: `解锁 ${action.hintId}，扣分 ${action.cost}`,
            severity: action.cost > 0 ? 'warning' : 'info',
          },
          ...state.auditLog,
        ],
      };
    }
    case 'FLAG_SUBMITTED':
      return {
        ...state,
        flagSubmissions: [action.submission, ...state.flagSubmissions].slice(0, 8),
        challengeStatus: {
          ...state.challengeStatus,
          [action.submission.challengeId]: action.submission.correct ? 'solved' : 'started',
        },
        score: state.score + action.submission.scoreDelta,
        auditLog: [
          {
            id: `audit-${Date.now()}`,
            type: 'FLAG_SUBMITTED',
            message: `${action.submission.correct ? '通过' : '失败'}：${action.submission.challengeId}`,
            severity: action.submission.correct ? 'info' : 'warning',
          },
          ...state.auditLog,
        ],
      };
    default:
      return state;
  }
}

export function getProgressSummary(progress) {
  const solvedChallenges = Object.values(progress.challengeStatus).filter((status) => status === 'solved').length;
  const attempts = progress.flagSubmissions.length;
  const correctAttempts = progress.flagSubmissions.filter((item) => item.correct).length;

  return {
    completedTasks: progress.completedTasks,
    totalTasks: lesson.tasks.length,
    solvedChallenges,
    totalChallenges: challenges.length,
    score: progress.score,
    accuracy: attempts === 0 ? 78 : Math.round((correctAttempts / attempts) * 100),
    pathProgress: Math.round((progress.completedTasks / lesson.tasks.length) * 100),
  };
}
