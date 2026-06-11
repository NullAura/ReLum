export function verifyChallengeFlag(challenge, flag) {
  const trimmed = flag.trim();

  if (!trimmed) {
    return {
      correct: false,
      scoreDelta: 0,
      message: '请输入 Flag。',
    };
  }

  if (!trimmed.startsWith('RL{') || !trimmed.endsWith('}')) {
    return {
      correct: false,
      scoreDelta: 0,
      message: 'Flag 格式应为 RL{...}。',
    };
  }

  const correct = trimmed === challenge.flagRule?.value;

  return {
    correct,
    scoreDelta: correct ? challenge.points : 0,
    message: correct ? 'Flag 正确，挑战已完成。' : '格式正确，但 Flag 不匹配。',
  };
}

export function getChallengeHintState(challenge, unlockedHints = []) {
  return challenge.hints.map((hint) => ({
    ...hint,
    unlocked: unlockedHints.includes(hint.id),
  }));
}
