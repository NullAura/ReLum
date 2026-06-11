import { challenges, lesson } from '../../content/built-in/catalog';
import { createInitialProgress } from './progressModel';

const STORAGE_KEY = 'relum-next-progress-v1';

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

function getTaskTitle(taskId) {
  return lesson.tasks.find((task) => task.id === taskId)?.title || taskId;
}

function getChallengeTitle(challengeId) {
  return challenges.find((challenge) => challenge.id === challengeId)?.title || challengeId;
}

function getHintLabel(challengeId, hintId) {
  const challenge = challenges.find((item) => item.id === challengeId);
  const hint = challenge?.hints?.find((item) => item.id === hintId);

  return hint?.text || hintId;
}

export function progressReducer(state, action) {
  switch (action.type) {
    case 'HYDRATE_PROGRESS':
      return {
        ...createInitialProgress(),
        ...action.progress,
      };
    case 'SELECT_TASK':
      return { ...state, selectedTaskId: action.taskId };
    case 'COMPLETE_TASK': {
      const wasCompleted = state.taskStatus[action.taskId] === 'done';
      return {
        ...state,
        taskStatus: { ...state.taskStatus, [action.taskId]: 'done' },
        completedTasks: wasCompleted ? state.completedTasks : state.completedTasks + 1,
        auditLog: [
          { id: `audit-${Date.now()}`, type: 'TASK_COMPLETED', message: `完成任务：${getTaskTitle(action.taskId)}`, severity: 'info' },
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
            message: `解锁提示：${getHintLabel(action.challengeId, action.hintId)}，扣分 ${action.cost}`,
            severity: action.cost > 0 ? 'warning' : 'info',
          },
          ...state.auditLog,
        ],
      };
    }
    case 'FLAG_SUBMITTED': {
      const wasSolved = state.challengeStatus[action.submission.challengeId] === 'solved';
      const scoreDelta = action.submission.correct && wasSolved ? 0 : action.submission.scoreDelta;

      return {
        ...state,
        flagSubmissions: [{ ...action.submission, scoreDelta }, ...state.flagSubmissions].slice(0, 8),
        challengeStatus: {
          ...state.challengeStatus,
          [action.submission.challengeId]: action.submission.correct ? 'solved' : wasSolved ? 'solved' : 'started',
        },
        score: state.score + scoreDelta,
        auditLog: [
          {
            id: `audit-${Date.now()}`,
            type: 'FLAG_SUBMITTED',
            message: `${action.submission.correct ? '通过' : '失败'}：${getChallengeTitle(action.submission.challengeId)}`,
            severity: action.submission.correct ? 'info' : 'warning',
          },
          ...state.auditLog,
        ],
      };
    }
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
