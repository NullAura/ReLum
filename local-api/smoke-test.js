import assert from 'node:assert/strict';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { getAiRegistryReport, planAiProviderCheck, redactAiContext } from './services/aiService.js';
import { getLabRuntimeSnapshot, listLabs, planLabAction } from './services/labService.js';
import { verifyChallengeSubmission } from './services/challengeService.js';
import { getContentRegistryReport } from './services/contentRegistryService.js';
import { loadProgressRecord, saveProgressRecord } from './services/progressService.js';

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

const tempDir = await mkdtemp(join(tmpdir(), 'relum-progress-'));
try {
  const initialRecord = await loadProgressRecord(tempDir);
  assert.equal(initialRecord.progress.completedTasks, 2);

  const savedRecord = await saveProgressRecord({
    ...initialRecord.progress,
    taskStatus: {
      ...initialRecord.progress.taskStatus,
      scope: 'done',
    },
    auditLog: [
      { id: 'audit-test', type: 'TASK_COMPLETED', message: '完成任务 scope', severity: 'info' },
      ...initialRecord.progress.auditLog,
    ],
  }, tempDir);

  assert.equal(savedRecord.progress.completedTasks, 3);

  const reloadedRecord = await loadProgressRecord(tempDir);
  assert.equal(reloadedRecord.progress.taskStatus.scope, 'done');
  assert.equal(reloadedRecord.progress.completedTasks, 3);
} finally {
  await rm(tempDir, { recursive: true, force: true });
}

console.log('local-api smoke test passed');
