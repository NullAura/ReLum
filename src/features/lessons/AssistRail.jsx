import { Bot, Lightbulb, LockKeyhole, SendHorizontal } from 'lucide-react';
import { useState } from 'react';
import { ChallengePanel } from '../challenges/ChallengePanel';
import { LabRuntimePanel } from '../labs/LabRuntimePanel';

export function AssistRail() {
  const [terminalOpen, setTerminalOpen] = useState(false);
  const [hints, setHints] = useState([true, false, false]);

  return (
    <aside className="stack right-rail" aria-label="靶场、提示和 AI 助教">
      <LabRuntimePanel onOpenTerminal={() => setTerminalOpen((value) => !value)} />
      {terminalOpen && (
        <div className="mini-panel">
          <h3>内置终端</h3>
          <code>$ docker compose ps<br />web healthy 0.0.0.0:8080-&gt;80/tcp</code>
        </div>
      )}
      <ChallengePanel />
      <div className="mini-panel">
        <div className="panel-header">
          <h3>
            <Lightbulb size={17} color="var(--amber)" aria-hidden="true" />
            提示
          </h3>
          <span className="caption">已解锁 {hints.filter(Boolean).length} / 3</span>
        </div>
        <div className="hint-list">
          {hints.map((unlocked, index) => (
            <button
              type="button"
              className={`hint-row ${unlocked ? 'unlocked' : ''}`}
              key={index}
              onClick={() => setHints((items) => items.map((item, itemIndex) => item || itemIndex === index))}
            >
              <span>提示 {index + 1}{unlocked ? '：观察响应长度和登录状态。' : '（完成前置任务后解锁）'}</span>
              {!unlocked && <LockKeyhole size={14} aria-hidden="true" />}
            </button>
          ))}
        </div>
      </div>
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
    </aside>
  );
}
