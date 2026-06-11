import { Trophy } from 'lucide-react';
import { useState } from 'react';
import { challenges } from '../../content/built-in/catalog';
import { Badge } from '../../shared/components/Status';
import { submitChallengeFlag } from './challengeVerifierClient';

const activeChallenge = challenges[0];

export function ChallengePanel({ progress, dispatchProgress }) {
  const [flag, setFlag] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const latestSubmission = progress.flagSubmissions.find((item) => item.challengeId === activeChallenge.id);
  const challengeStatus = progress.challengeStatus[activeChallenge.id] || activeChallenge.status;

  async function handleSubmit(event) {
    event.preventDefault();
    setSubmitting(true);
    const result = await submitChallengeFlag(activeChallenge, flag);
    setSubmitting(false);

    if (result.progress) {
      dispatchProgress({ type: 'HYDRATE_PROGRESS', progress: result.progress });
      return;
    }

    dispatchProgress({
      type: 'FLAG_SUBMITTED',
      submission: {
        challengeId: activeChallenge.id,
        flagPreview: flag.trim().replace(/\{.*\}/, '{...}'),
        correct: result.correct,
        message: result.message,
        scoreDelta: result.scoreDelta,
        source: result.source,
        submittedAt: new Date().toISOString(),
      },
    });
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
        <Badge tone={challengeStatus === 'solved' ? 'lime' : ''}>{challengeStatus}</Badge>
      </div>
      <form className="flag-form" onSubmit={handleSubmit}>
        <input
          aria-label="输入 Flag"
          placeholder="输入 Flag 格式：RL{...}"
          value={flag}
          onChange={(event) => setFlag(event.target.value)}
        />
        <button type="submit" className="primary-btn" disabled={submitting}>
          {submitting ? '验证中' : '提交 Flag'}
        </button>
      </form>
      <p className="caption" style={{ marginTop: 10 }}>
        提交记录：{latestSubmission ? latestSubmission.message : '尚未提交'}
      </p>
    </div>
  );
}

export function ChallengeBoard({ progress }) {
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
                <Badge tone={progress.challengeStatus[challenge.id] === 'solved' ? 'lime' : challenge.status === 'started' ? 'cyan' : ''}>
                  {progress.challengeStatus[challenge.id] || challenge.status}
                </Badge>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
