import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { appendAuditEvent, listAuditEvents } from './services/auditService.js';
import { chatWithAiAssistant, getAiRegistryReport, planAiProviderCheck, redactAiContext } from './services/aiService.js';
import { getLabRuntimeSnapshot, listLabs, planLabAction, runLabAction } from './services/labService.js';
import { submitChallengeFlag, unlockChallengeHint, verifyChallengeSubmission } from './services/challengeService.js';
import { getContentRegistryReport } from './services/contentRegistryService.js';
import { loadProgressRecord, saveClientProgressRecord } from './services/progressService.js';
import { createReportRecord, listReportRecords } from './services/reportService.js';
import { getRuntimeConfigReport } from './services/runtimeConfigService.js';

const labs = listLabs();
assert.equal(labs.length, 1);
assert.equal(labs[0].id, 'lab-web-sqli-basic');

const snapshot = getLabRuntimeSnapshot('lab-web-sqli-basic');
assert.equal(snapshot.connection, 'local-api');
assert.equal(snapshot.safetyReport.status, 'valid');
assert.ok(snapshot.commandPlans.start.display.includes('docker compose'));
assert.ok(snapshot.commandPlans.reset.display.includes('--volumes'));

const actionPlan = planLabAction('lab-web-sqli-basic', 'start');
assert.equal(actionPlan.executed, false);
assert.equal(actionPlan.dryRun, true);
assert.equal(actionPlan.blocked, false);

const dryRunAction = runLabAction('lab-web-sqli-basic', 'start', { execute: false });
assert.equal(dryRunAction.executed, false);
assert.equal(dryRunAction.plan.display.includes('docker compose'), true);

const invalidFlag = verifyChallengeSubmission('challenge-sqli-character-login', 'abc');
assert.equal(invalidFlag.correct, false);
assert.equal(invalidFlag.message, 'Flag 格式应为 RL{...}。');

const validFlag = verifyChallengeSubmission('challenge-sqli-character-login', 'RL{demo_flag}');
assert.equal(validFlag.correct, true);
assert.equal(validFlag.scoreDelta, 50);

const registryReport = getContentRegistryReport();
assert.equal(registryReport.connection, 'local-api');
assert.equal(registryReport.activeReport.status, 'valid');
assert.equal(registryReport.activeReport.summary.challengeCount, 3);
assert.equal(registryReport.activeReport.checks.every((check) => check.pass || check.severity === 'warning'), true);

const runtimeReport = await getRuntimeConfigReport();
assert.equal(runtimeReport.connection, 'local-api');
assert.equal(runtimeReport.storage.mode, 'local-filesystem');
assert.equal(runtimeReport.storage.records.some((record) => record.id === 'progress' && record.mode === 'json-store'), true);
assert.equal(runtimeReport.config.path.endsWith('relum.config.json'), true);

const aiRegistry = getAiRegistryReport({
  RELUM_AI_OLLAMA_BASE_URL: 'http://127.0.0.1:11434',
  OPENAI_API_KEY: 'test-key',
});
assert.equal(aiRegistry.connection, 'local-api');
assert.equal(aiRegistry.summary.total >= 8, true);
assert.equal(aiRegistry.summary.local >= 2, true);
assert.equal(aiRegistry.summary.configured >= 2, true);

const providerCheck = planAiProviderCheck('ollama', { RELUM_AI_OLLAMA_BASE_URL: 'http://127.0.0.1:11434' });
assert.equal(providerCheck.dryRun, true);
assert.equal(providerCheck.canConnect, true);

const redacted = redactAiContext('Authorization: Bearer abc.def\nFlag RL{demo_flag}\nCookie: sid=123');
assert.equal(redacted.includes('RL{demo_flag}'), false);
assert.equal(redacted.includes('abc.def'), false);

const fallbackReply = await chatWithAiAssistant({
  providerId: 'openai-compatible',
  message: '如何验证 RL{demo_flag} 是否被泄露？',
  context: { taskTitle: '构造条件判断注入' },
}, { env: {}, fetchImpl: null });
assert.equal(fallbackReply.source, 'local-fallback');
assert.equal(fallbackReply.answer.includes('RL{demo_flag}'), false);

const mockReply = await chatWithAiAssistant({
  providerId: 'openai',
  message: '下一步怎么记录证据？',
  context: { taskTitle: '构造条件判断注入' },
}, {
  env: { OPENAI_API_KEY: 'test-key' },
  fetchImpl: async (url, options) => {
    assert.equal(String(url).includes('/chat/completions'), true);
    assert.equal(options.headers.Authorization, 'Bearer test-key');
    return new Response(JSON.stringify({
      choices: [{ message: { content: '记录状态码、响应长度和页面关键文案。' } }],
    }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  },
});
assert.equal(mockReply.source, 'cloud');
assert.equal(mockReply.answer.includes('状态码'), true);

const tempDir = await mkdtemp(join(tmpdir(), 'relum-progress-'));
try {
  const initialRecord = await loadProgressRecord(tempDir);
  assert.equal(initialRecord.progress.completedTasks, 0);
  assert.equal(initialRecord.progress.auditLog.length, 0);

  const attemptedClientBypass = await saveClientProgressRecord({
    ...initialRecord.progress,
    score: 999,
    taskStatus: {
      ...initialRecord.progress.taskStatus,
      scope: 'done',
    },
    challengeStatus: {
      ...initialRecord.progress.challengeStatus,
      'challenge-sqli-character-login': 'solved',
    },
  }, tempDir);

  assert.equal(attemptedClientBypass.progress.score, 0);
  assert.equal(attemptedClientBypass.progress.taskStatus.scope, 'pending');
  assert.equal(attemptedClientBypass.progress.challengeStatus['challenge-sqli-character-login'], 'available');
  assert.equal(attemptedClientBypass.progress.completedTasks, 0);

  const reloadedRecord = await loadProgressRecord(tempDir);
  assert.equal(reloadedRecord.progress.taskStatus.scope, 'pending');
  assert.equal(reloadedRecord.progress.completedTasks, 0);

  const hintUnlock = await unlockChallengeHint('challenge-sqli-character-login', 'hint-2', tempDir);
  assert.equal(hintUnlock.unlocked, true);
  assert.equal(hintUnlock.alreadyUnlocked, false);
  assert.equal(hintUnlock.progress.unlockedHints['challenge-sqli-character-login'].includes('hint-2'), true);

  const hintUnlockAgain = await unlockChallengeHint('challenge-sqli-character-login', 'hint-2', tempDir);
  assert.equal(hintUnlockAgain.alreadyUnlocked, true);

  const firstSubmit = await submitChallengeFlag('challenge-sqli-character-login', 'RL{demo_flag}', tempDir);
  assert.equal(firstSubmit.correct, true);
  assert.equal(firstSubmit.scoreDelta, 50);
  assert.equal(firstSubmit.progress.challengeStatus['challenge-sqli-character-login'], 'solved');

  const secondSubmit = await submitChallengeFlag('challenge-sqli-character-login', 'RL{demo_flag}', tempDir);
  assert.equal(secondSubmit.correct, true);
  assert.equal(secondSubmit.alreadySolved, true);
  assert.equal(secondSubmit.scoreDelta, 0);
  assert.equal(secondSubmit.progress.score, firstSubmit.progress.score);

  const reportRecord = await createReportRecord({
    lessonId: 'lesson-sqli-character',
    taskId: 'boolean',
    taskTitle: '构造条件判断注入',
    labId: 'lab-web-sqli-basic',
    evidence: ['trueResponse', 'falseResponse'],
    observation: '恒真与恒假响应存在差异。',
    impact: '可证明认证查询被输入改写。',
    fixPlan: '使用参数化查询后复测恒真 payload 应失败。',
  }, tempDir);

  assert.match(reportRecord.report.id, /^report-[a-zA-Z0-9-]+$/);
  assert.equal(reportRecord.report.lessonId, 'lesson-sqli-character');
  assert.equal(reportRecord.report.evidence.length, 2);

  const sanitizedReport = await createReportRecord({
    id: '../bad',
    lessonId: 'lesson-sqli-character',
    taskId: 'error',
  }, tempDir);
  assert.match(sanitizedReport.report.id, /^report-[a-zA-Z0-9-]+$/);

  const reports = await listReportRecords({ lessonId: 'lesson-sqli-character', taskId: 'boolean' }, tempDir);
  assert.equal(reports.length, 1);
  assert.equal(reports[0].impact.includes('认证查询'), true);

  await appendAuditEvent({
    type: 'LAB_ACTION_PLANNED',
    message: '生成靶场操作计划：start',
    target: 'lab-web-sqli-basic',
    metadata: { action: 'start', dryRun: true },
  }, tempDir);
  await appendAuditEvent({
    type: 'FLAG_SUBMITTED',
    severity: 'warning',
    message: 'Flag 校验失败',
    target: 'challenge-sqli-character-login',
    metadata: { correct: false },
  }, tempDir);

  const auditEvents = await listAuditEvents({ limit: 10 }, tempDir);
  const flagAudit = auditEvents.find((event) => event.type === 'FLAG_SUBMITTED');
  const labAudit = auditEvents.find((event) => event.type === 'LAB_ACTION_PLANNED');
  assert.equal(auditEvents.length, 2);
  assert.equal(flagAudit.target, 'challenge-sqli-character-login');
  assert.equal(labAudit.target, 'lab-web-sqli-basic');
} finally {
  await rm(tempDir, { recursive: true, force: true });
}

console.log('local-api smoke test passed');
