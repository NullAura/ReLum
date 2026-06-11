import { Bot, Container, Lightbulb, LockKeyhole, SendHorizontal, Trophy } from 'lucide-react';
import { useMemo, useState } from 'react';
import { ChallengePanel } from '../challenges/ChallengePanel';
import { challenges, lesson } from '../../content/built-in/catalog';
import { getChallengeHintState } from '../challenges/challengeRuntime';
import { requestHintUnlock } from '../challenges/challengeVerifierClient';
import { LabRuntimePanel } from '../labs/LabRuntimePanel';
import { requestAssistantReply } from './aiAssistantClient';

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
  const [aiInput, setAiInput] = useState('');
  const [aiStatus, setAiStatus] = useState('idle');
  const [hintStatus, setHintStatus] = useState('');
  const [aiMessages, setAiMessages] = useState([
    {
      id: 'seed',
      role: 'assistant',
      providerName: '本地提示',
      content: '先确认正常请求基线，再比较恒真与恒假的响应差异。需要时可以问我下一步怎么验证或怎么写复盘。',
    },
  ]);
  const hints = getChallengeHintState(activeChallenge, progress.unlockedHints[activeChallenge.id] || []);
  const activeTask = useMemo(
    () => lesson.tasks.find((task) => task.id === progress.selectedTaskId) || lesson.tasks[0],
    [progress.selectedTaskId],
  );

  async function handleAiSubmit(event) {
    event.preventDefault();
    const message = aiInput.trim();
    if (!message || aiStatus === 'sending') return;

    const userMessage = { id: `user-${Date.now()}`, role: 'user', content: message };
    setAiMessages((current) => [...current, userMessage]);
    setAiInput('');
    setAiStatus('sending');

    const reply = await requestAssistantReply({
      message,
      context: {
        lessonId: lesson.id,
        lessonTitle: lesson.titleZh,
        taskId: activeTask.id,
        taskTitle: activeTask.title,
        taskDetail: activeTask.detail,
        guide: Object.values(activeTask.guide || {}).flat().join('\n'),
      },
    });

    setAiMessages((current) => [
      ...current,
      {
        id: `assistant-${Date.now()}`,
        role: 'assistant',
        providerName: reply.providerName,
        source: reply.source,
        content: reply.answer,
        reason: reply.reason,
      },
    ].slice(-6));
    setAiStatus('idle');
  }

  async function handleHintUnlock(hint) {
    if (hint.unlocked) return;

    try {
      const result = await requestHintUnlock(activeChallenge.id, hint.id);
      dispatchProgress({ type: 'HYDRATE_PROGRESS', progress: result.progress });
      setHintStatus(result.message);
    } catch (error) {
      dispatchProgress({
        type: 'UNLOCK_HINT',
        challengeId: activeChallenge.id,
        hintId: hint.id,
        cost: hint.cost,
      });
      setHintStatus(`本地服务未连接，已用浏览器回退解锁：${error.message}`);
    }
  }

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
              onClick={() => handleHintUnlock(hint)}
            >
              <span>提示 {index + 1}{hint.unlocked ? `：${hint.text}` : `（扣 ${hint.cost} 分解锁）`}</span>
              {!hint.unlocked && <LockKeyhole size={14} aria-hidden="true" />}
            </button>
          ))}
        </div>
        {hintStatus && <p className="caption hint-status">{hintStatus}</p>}
        </div>
      )}

      {activePanel === 'ai' && (
        <div className="mini-panel">
        <div className="panel-header">
          <h3><Bot size={17} aria-hidden="true" /> AI 助教</h3>
          <button
            type="button"
            className="ghost-btn"
            onClick={() => setAiMessages([])}
          >
            新对话
          </button>
        </div>
        <div className="ai-message-list" aria-live="polite">
          {aiMessages.map((message) => (
            <article className={`ai-message ${message.role}`} key={message.id}>
              <span>{message.role === 'user' ? '你' : message.providerName || 'AI 助教'}</span>
              <p>{message.content}</p>
              {message.reason && <small>{message.reason}</small>}
            </article>
          ))}
          {!aiMessages.length && <p className="ai-copy">可以围绕当前任务提问，内容会先经过本地 API 脱敏处理。</p>}
        </div>
        <form className="flag-form" style={{ marginTop: 12 }} onSubmit={handleAiSubmit}>
          <input
            className="ai-input"
            aria-label="向 AI 助教提问"
            placeholder="向 AI 助教提问..."
            value={aiInput}
            onChange={(event) => setAiInput(event.target.value)}
          />
          <button
            type="submit"
            className="icon-btn"
            aria-label="发送问题"
            disabled={aiStatus === 'sending'}
          >
            <SendHorizontal size={15} />
          </button>
        </form>
      </div>
      )}
    </aside>
  );
}
