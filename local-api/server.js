import { createServer } from 'node:http';
import { appendAuditEvent, getAuditStorageInfo, listAuditEvents } from './services/auditService.js';
import { chatWithAiAssistant, getAiRegistryReport, planAiProviderCheck } from './services/aiService.js';
import { listLabs, getLabRuntimeSnapshot, runLabAction } from './services/labService.js';
import { submitChallengeFlag, unlockChallengeHint } from './services/challengeService.js';
import { getContentPackReport, getContentRegistryReport } from './services/contentRegistryService.js';
import { loadProgressRecord, resetProgressRecord, saveClientProgressRecord } from './services/progressService.js';
import { createReportRecord, getReportStorageInfo, listReportRecords } from './services/reportService.js';
import { getRuntimeConfigReport } from './services/runtimeConfigService.js';

const port = Number(process.env.RELUM_LOCAL_API_PORT || 4174);

function sendJson(response, statusCode, body) {
  response.writeHead(statusCode, {
    'Access-Control-Allow-Origin': 'http://127.0.0.1:5173',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,OPTIONS',
    'Content-Type': 'application/json; charset=utf-8',
  });
  response.end(JSON.stringify(body));
}

async function readBody(request) {
  const chunks = [];

  for await (const chunk of request) {
    chunks.push(chunk);
  }

  if (!chunks.length) return {};

  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

async function handleRequest(request, response) {
  const url = new URL(request.url, `http://${request.headers.host}`);

  if (request.method === 'OPTIONS') {
    sendJson(response, 204, {});
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/health') {
    sendJson(response, 200, {
      status: 'ok',
      service: 'relum-local-api',
      version: '0.1.0',
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/runtime') {
    sendJson(response, 200, await getRuntimeConfigReport());
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/labs') {
    sendJson(response, 200, { labs: listLabs() });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/progress') {
    sendJson(response, 200, await loadProgressRecord());
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/content-packs') {
    sendJson(response, 200, getContentRegistryReport());
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/ai/providers') {
    sendJson(response, 200, getAiRegistryReport());
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/ai/chat') {
    const body = await readBody(request);
    const result = await chatWithAiAssistant(body);
    await appendAuditEvent({
      type: result.source === 'local-fallback' ? 'AI_CHAT_FALLBACK' : 'AI_CHAT_COMPLETED',
      severity: result.source === 'local-fallback' ? 'warning' : 'info',
      message: result.source === 'local-fallback' ? 'AI 助教使用本地 fallback' : 'AI 助教完成响应',
      target: result.providerId,
      metadata: {
        providerId: result.providerId,
        model: result.model,
        source: result.source,
        redacted: result.redacted,
      },
    });
    sendJson(response, 200, result);
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/audit') {
    sendJson(response, 200, {
      ...getAuditStorageInfo(),
      events: await listAuditEvents({ limit: Number(url.searchParams.get('limit')) || 80 }),
    });
    return;
  }

  if (request.method === 'GET' && url.pathname === '/api/reports') {
    sendJson(response, 200, {
      ...getReportStorageInfo(),
      reports: await listReportRecords({
        lessonId: url.searchParams.get('lessonId'),
        taskId: url.searchParams.get('taskId'),
      }),
    });
    return;
  }

  const aiProviderCheckMatch = url.pathname.match(/^\/api\/ai\/providers\/([^/]+)\/check$/);
  if (request.method === 'POST' && aiProviderCheckMatch) {
    await readBody(request);
    const result = planAiProviderCheck(aiProviderCheckMatch[1]);
    await appendAuditEvent({
      type: 'AI_PROVIDER_CHECK',
      severity: result.canConnect ? 'info' : 'warning',
      message: '生成 AI Provider 检查计划',
      target: result.providerId,
      metadata: {
        dryRun: result.dryRun,
        canConnect: result.canConnect,
      },
    });
    sendJson(response, 200, result);
    return;
  }

  const contentPackMatch = url.pathname.match(/^\/api\/content-packs\/([^/]+)$/);
  if (request.method === 'GET' && contentPackMatch) {
    sendJson(response, 200, getContentPackReport(contentPackMatch[1]));
    return;
  }

  if (request.method === 'PUT' && url.pathname === '/api/progress') {
    const body = await readBody(request);
    sendJson(response, 200, await saveClientProgressRecord(body.progress || body));
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/progress/reset') {
    sendJson(response, 200, await resetProgressRecord());
    return;
  }

  if (request.method === 'POST' && url.pathname === '/api/reports') {
    const body = await readBody(request);
    const result = await createReportRecord(body);
    await appendAuditEvent({
      type: 'REPORT_SAVED',
      severity: 'info',
      message: '保存任务复盘报告',
      target: result.report.taskId,
      metadata: {
        lessonId: result.report.lessonId,
        reportId: result.report.id,
        labId: result.report.labId,
      },
    });
    sendJson(response, 201, result);
    return;
  }

  const runtimeMatch = url.pathname.match(/^\/api\/labs\/([^/]+)\/runtime$/);
  if (request.method === 'GET' && runtimeMatch) {
    sendJson(response, 200, getLabRuntimeSnapshot(runtimeMatch[1]));
    return;
  }

  const actionMatch = url.pathname.match(/^\/api\/labs\/([^/]+)\/actions\/([^/]+)$/);
  if (request.method === 'POST' && actionMatch) {
    const body = await readBody(request);
    const result = runLabAction(actionMatch[1], actionMatch[2], {
      execute: body.execute === true || body.dryRun === false,
    });
    await appendAuditEvent({
      type: result.blocked ? 'LAB_ACTION_BLOCKED' : result.executed ? 'LAB_ACTION_EXECUTED' : 'LAB_ACTION_PLANNED',
      severity: result.blocked || result.succeeded === false ? 'warning' : 'info',
      message: `${result.executed ? '执行' : result.blocked ? '阻止' : '生成'}靶场操作：${result.action}`,
      target: result.labId,
      metadata: {
        action: result.action,
        dryRun: result.dryRun,
        executed: result.executed,
        blocked: result.blocked,
        succeeded: result.succeeded,
      },
    });
    sendJson(response, 200, result);
    return;
  }

  const challengeMatch = url.pathname.match(/^\/api\/challenges\/([^/]+)\/verify$/);
  if (request.method === 'POST' && challengeMatch) {
    const body = await readBody(request);
    const result = await submitChallengeFlag(challengeMatch[1], body.flag || '');
    await appendAuditEvent({
      type: 'FLAG_SUBMITTED',
      severity: result.correct ? 'info' : 'warning',
      message: result.correct ? 'Flag 校验通过' : 'Flag 校验失败',
      target: result.challengeId,
      metadata: {
        correct: result.correct,
        scoreDelta: result.scoreDelta,
        alreadySolved: result.alreadySolved,
        source: 'local-api',
      },
    });
    sendJson(response, 200, result);
    return;
  }

  const hintMatch = url.pathname.match(/^\/api\/challenges\/([^/]+)\/hints\/([^/]+)\/unlock$/);
  if (request.method === 'POST' && hintMatch) {
    await readBody(request);
    const result = await unlockChallengeHint(hintMatch[1], hintMatch[2]);
    await appendAuditEvent({
      type: 'HINT_UNLOCKED',
      severity: result.hint.cost > 0 && !result.alreadyUnlocked ? 'warning' : 'info',
      message: result.alreadyUnlocked ? '提示已解锁' : '解锁提示',
      target: result.challengeId,
      metadata: {
        hintId: result.hint.id,
        cost: result.hint.cost,
        scoreDelta: result.scoreDelta,
        alreadyUnlocked: result.alreadyUnlocked,
      },
    });
    sendJson(response, 200, result);
    return;
  }

  sendJson(response, 404, {
    error: {
      code: 'NOT_FOUND',
      message: `No route for ${request.method} ${url.pathname}`,
    },
  });
}

const server = createServer((request, response) => {
  handleRequest(request, response).catch((error) => {
    sendJson(response, error.statusCode || 500, {
      error: {
        code: error.statusCode ? 'REQUEST_FAILED' : 'INTERNAL_ERROR',
        message: error.message,
      },
    });
  });
});

server.listen(port, '127.0.0.1', () => {
  console.log(`ReLum local API listening on http://127.0.0.1:${port}`);
});
