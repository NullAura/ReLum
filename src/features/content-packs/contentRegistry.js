import { cases, challenges, contentPack, labManifest, lesson, modules, paths } from '../../content/built-in/catalog.js';
import { analyzeLabManifest } from '../labs/labRuntime.js';

const registryCapabilities = ['content-registry', 'progress-store', 'challenge-verifier', 'lab-runtime'];

function hasAllReferences(values, knownIds) {
  return values.every((value) => knownIds.has(value));
}

function createCheck(id, label, pass, detail, severity = 'error') {
  return { id, label, pass, detail, severity };
}

export function validateContentPack(pack = contentPack) {
  const knownPathIds = new Set(paths.map((item) => item.id));
  const knownModuleIds = new Set(modules.map((item) => item.id));
  const knownLessonIds = new Set([lesson.id]);
  const knownChallengeIds = new Set(challenges.map((item) => item.id));
  const knownLabIds = new Set([labManifest.id]);
  const knownCaseIds = new Set(cases.map((item) => item.id));
  const labReport = analyzeLabManifest(labManifest);

  const checks = [
    createCheck('pack-id', '内容包标识存在', Boolean(pack.packId), pack.packId || '缺失'),
    createCheck('version', '版本号存在', Boolean(pack.version), pack.version || '缺失'),
    createCheck('license', '许可证已声明', Boolean(pack.license), pack.license || '缺失'),
    createCheck('paths', '学习路线引用完整', pack.paths.length > 0 && hasAllReferences(pack.paths, knownPathIds), `${pack.paths.length} 条路线`),
    createCheck('modules', '模块引用完整', pack.modules.length > 0 && hasAllReferences(pack.modules, knownModuleIds), `${pack.modules.length} 个模块`),
    createCheck('lessons', '章节引用完整', pack.lessons.length > 0 && hasAllReferences(pack.lessons, knownLessonIds), `${pack.lessons.length} 个章节`),
    createCheck('challenges', '挑战引用完整', pack.challenges.length > 0 && hasAllReferences(pack.challenges, knownChallengeIds), `${pack.challenges.length} 个挑战`),
    createCheck('labs', '靶场引用完整', pack.labs.length > 0 && hasAllReferences(pack.labs, knownLabIds), `${pack.labs.length} 个靶场`),
    createCheck('cases', '案例引用完整', hasAllReferences(pack.cases, knownCaseIds), `${pack.cases.length} 个案例`, 'warning'),
    createCheck('capabilities', '运行能力已满足', hasAllReferences(pack.requiredCapabilities, new Set(registryCapabilities)), `${pack.requiredCapabilities.length} 项能力`),
    createCheck('lab-safety', '关联靶场安全检查通过', labReport.status === 'valid', labReport.status === 'valid' ? '通过' : '需处理'),
    createCheck('safety', '安全说明已声明', pack.safetyNotes.length > 0, `${pack.safetyNotes.length} 条说明`),
  ];
  const failedRequiredChecks = checks.filter((check) => !check.pass && check.severity !== 'warning');

  return {
    pack,
    status: failedRequiredChecks.length === 0 ? 'valid' : 'invalid',
    registry: {
      source: 'built-in',
      installed: true,
      capabilities: registryCapabilities,
    },
    checks,
    labReport,
    summary: {
      pathCount: pack.paths.length,
      moduleCount: pack.modules.length,
      lessonCount: pack.lessons.length,
      challengeCount: pack.challenges.length,
      labCount: pack.labs.length,
      caseCount: pack.cases.length,
      failedChecks: failedRequiredChecks.length,
    },
  };
}

export function listContentPacks() {
  const report = validateContentPack(contentPack);

  return [{
    packId: report.pack.packId,
    name: report.pack.name,
    version: report.pack.version,
    author: report.pack.author,
    status: report.status,
    summary: report.summary,
    installed: report.registry.installed,
  }];
}
