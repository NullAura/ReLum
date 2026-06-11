import { Trophy } from 'lucide-react';
import { useState } from 'react';
import { challenges } from '../../content/built-in/catalog';
import { Badge } from '../../shared/components/Status';

const activeChallenge = challenges[0];

export function ChallengePanel() {
  const [flag, setFlag] = useState('');
  const [message, setMessage] = useState('尚未提交');

  function handleSubmit(event) {
    event.preventDefault();
    setMessage(flag.trim().startsWith('RL{') ? '格式正确，等待后端验证器确认' : 'Flag 格式应为 RL{...}');
  }

  return (
    <div className="mini-panel">
      <h3>
        <Trophy size={17} color="var(--amber)" aria-hidden="true" />
        挑战
      </h3>
      <p className="ai-copy">目标：{activeChallenge.target}</p>
      <div className="lesson-meta">
        <Badge tone="amber">{activeChallenge.points} pts</Badge>
        <Badge>{activeChallenge.category}</Badge>
        <Badge tone="cyan">Level {activeChallenge.difficulty}</Badge>
      </div>
      <form className="flag-form" onSubmit={handleSubmit}>
        <input
          aria-label="输入 Flag"
          placeholder="输入 Flag 格式：RL{...}"
          value={flag}
          onChange={(event) => setFlag(event.target.value)}
        />
        <button type="submit" className="primary-btn">提交 Flag</button>
      </form>
      <p className="caption" style={{ marginTop: 10 }}>提交记录：{message}</p>
    </div>
  );
}

export function ChallengeBoard() {
  return (
    <section className="view-page">
      <div className="panel panel-pad">
        <div className="panel-header">
          <h2 className="section-title"><Trophy size={18} /> Challenges</h2>
          <span className="caption">分类、难度、状态、Docker 依赖和提示成本</span>
        </div>
        <div className="board-grid">
          {challenges.map((challenge) => (
            <article className="board-card" key={challenge.id}>
              <h3>{challenge.title}</h3>
              <p>{challenge.target}</p>
              <div className="lesson-meta">
                <Badge tone="amber">{challenge.points} pts</Badge>
                <Badge>{challenge.category}</Badge>
                <Badge tone={challenge.status === 'started' ? 'cyan' : ''}>{challenge.status}</Badge>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
