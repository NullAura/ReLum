import { Bot, Container, Lightbulb, LockKeyhole, SendHorizontal, Trophy } from 'lucide-react';
import { useState } from 'react';
import { ChallengePanel } from '../challenges/ChallengePanel';
import { challenges } from '../../content/built-in/catalog';
import { getChallengeHintState } from '../challenges/challengeRuntime';
import { LabRuntimePanel } from '../labs/LabRuntimePanel';

const activeChallenge = challenges[0];
const assistTabs = [
  { id: 'lab', label: '靶场', icon: Container },
  { id: 'challenge', label: '挑战', icon: Trophy },
  { id: 'hints', label: '提示', icon: Lightbulb },
  { id: 'ai', label: 'AI', icon: Bot },
];

export function AssistRail({ progress, dispatchProgress }) {
  const [activePanel, setActivePanel] = useState('lab');
  const [terminalOpen, setTerminalOpen] = useState(false);
  const hints = getChallengeHintState(activeChallenge, progress.unlockedHints[activeChallenge.id] || []);

  return (
    <aside className="assist-rail" aria-label="靶场、挑战、提示和 AI 助教">
      <div className="assist-tabs" role="tablist" aria-label="辅助面板">
        {assistTabs.map((tab) => {
          const Icon = tab.icon;

          return (
            <button
              type="button"
              role="tab"
              aria-selected={activePanel === tab.id}
              className={`assist-tab ${activePanel === tab.id ? 'active' : ''}`}
              key={tab.id}
              onClick={() => setActivePanel(tab.id)}
            >
              <Icon size={15} aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {activePanel === 'lab' && <LabRuntimePanel compact onOpenTerminal={() => setTerminalOpen((value) => !value)} />}
      {activePanel === 'lab' && terminalOpen && (
        <div className="mini-panel">
          <h3>内置终端</h3>
          <code>$ docker compose ps<br />web healthy 0.0.0.0:8080-&gt;80/tcp</code>
        </div>
      )}

      {activePanel === 'challenge' && <ChallengePanel progress={progress} dispatchProgress={dispatchProgress} />}

      {activePanel === 'hints' && (
        <div className="mini-panel">
        <div className="panel-header">
          <h3>
            <Lightbulb size={17} color="var(--amber)" aria-hidden="true" />
            提示
          </h3>
          <span className="caption">已解锁 {hints.filter((hint) => hint.unlocked).length} / {hints.length}</span>
        </div>
        <div className="hint-list">
          {hints.map((hint, index) => (
            <button
              type="button"
              className={`hint-row ${hint.unlocked ? 'unlocked' : ''}`}
              key={hint.id}
              onClick={() => dispatchProgress({
                type: 'UNLOCK_HINT',
                challengeId: activeChallenge.id,
                hintId: hint.id,
                cost: hint.cost,
              })}
            >
              <span>提示 {index + 1}{hint.unlocked ? `：${hint.text}` : `（扣 ${hint.cost} 分解锁）`}</span>
              {!hint.unlocked && <LockKeyhole size={14} aria-hidden="true" />}
            </button>
          ))}
        </div>
        </div>
      )}

      {activePanel === 'ai' && (
        <div className="mini-panel">
        <div className="panel-header">
          <h3><Bot size={17} aria-hidden="true" /> AI 助教</h3>
          <button type="button" className="ghost-btn">新对话</button>
        </div>
        <p className="ai-copy">
          观察到你正在构造 SQL 注入语句。建议先确认正常请求基线，再比较恒真与恒假的响应差异。
        </p>
        <div className="flag-form" style={{ marginTop: 12 }}>
          <input className="ai-input" aria-label="向 AI 助教提问" placeholder="向 AI 助教提问..." />
          <button type="button" className="icon-btn"><SendHorizontal size={15} /></button>
        </div>
      </div>
      )}
    </aside>
  );
}
