import { challenges, lesson } from '../../content/built-in/catalog.js';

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
