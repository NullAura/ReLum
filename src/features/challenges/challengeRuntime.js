export function validateFlagFormat(flag) {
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

  return {
    correct: null,
    scoreDelta: 0,
    message: 'Flag 格式正确，等待本地验证器校验。',
  };
}

export function getChallengeHintState(challenge, unlockedHints = []) {
  return challenge.hints.map((hint) => ({
    ...hint,
    unlocked: unlockedHints.includes(hint.id),
  }));
}
