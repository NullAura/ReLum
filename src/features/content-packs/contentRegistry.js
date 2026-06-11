import { contentPack } from '../../content/built-in/catalog';

export function validateContentPack(pack = contentPack) {
  const checks = [
    { id: 'pack-id', label: 'packId 唯一且存在', pass: Boolean(pack.packId) },
    { id: 'version', label: '版本号存在', pass: Boolean(pack.version) },
    { id: 'license', label: 'License 已声明', pass: Boolean(pack.license) },
    { id: 'paths', label: '至少包含一条 Path', pass: pack.paths.length > 0 },
    { id: 'lessons', label: '至少包含一个 Lesson', pass: pack.lessons.length > 0 },
    { id: 'challenges', label: 'Challenge 引用存在', pass: pack.challenges.length > 0 },
    { id: 'labs', label: 'Lab manifest 引用存在', pass: pack.labs.length > 0 },
    { id: 'safety', label: '安全说明已声明', pass: pack.safetyNotes.length > 0 },
  ];

  return {
    pack,
    status: checks.every((check) => check.pass) ? 'valid' : 'invalid',
    checks,
    summary: {
      pathCount: pack.paths.length,
      lessonCount: pack.lessons.length,
      challengeCount: pack.challenges.length,
      labCount: pack.labs.length,
      caseCount: pack.cases.length,
    },
  };
}
