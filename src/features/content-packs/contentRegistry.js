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
    createCheck('pack-id', 'packId 唯一且存在', Boolean(pack.packId), pack.packId || 'missing'),
    createCheck('version', '版本号存在', Boolean(pack.version), pack.version || 'missing'),
    createCheck('license', 'License 已声明', Boolean(pack.license), pack.license || 'missing'),
    createCheck('paths', 'Path 引用完整', pack.paths.length > 0 && hasAllReferences(pack.paths, knownPathIds), `${pack.paths.length} paths`),
    createCheck('modules', 'Module 引用完整', pack.modules.length > 0 && hasAllReferences(pack.modules, knownModuleIds), `${pack.modules.length} modules`),
    createCheck('lessons', 'Lesson 引用完整', pack.lessons.length > 0 && hasAllReferences(pack.lessons, knownLessonIds), `${pack.lessons.length} lessons`),
    createCheck('challenges', 'Challenge 引用完整', pack.challenges.length > 0 && hasAllReferences(pack.challenges, knownChallengeIds), `${pack.challenges.length} challenges`),
    createCheck('labs', 'Lab manifest 引用完整', pack.labs.length > 0 && hasAllReferences(pack.labs, knownLabIds), `${pack.labs.length} labs`),
    createCheck('cases', 'Case 引用完整', hasAllReferences(pack.cases, knownCaseIds), `${pack.cases.length} cases`, 'warning'),
    createCheck('capabilities', '运行能力已满足', hasAllReferences(pack.requiredCapabilities, new Set(registryCapabilities)), pack.requiredCapabilities.join(', ')),
    createCheck('lab-safety', '关联 Lab 安全审查通过', labReport.status === 'valid', labReport.status),
    createCheck('safety', '安全说明已声明', pack.safetyNotes.length > 0, `${pack.safetyNotes.length} notes`),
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
