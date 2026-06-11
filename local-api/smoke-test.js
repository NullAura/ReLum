import assert from 'node:assert/strict';
import { getLabRuntimeSnapshot, listLabs, planLabAction } from './services/labService.js';
import { verifyChallengeSubmission } from './services/challengeService.js';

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

console.log('local-api smoke test passed');
