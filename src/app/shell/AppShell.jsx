import {
  Bell,
  BookOpen,
  Boxes,
  BriefcaseBusiness,
  FlaskConical,
  GraduationCap,
  Menu,
  Search,
  Settings,
  Shield,
  TerminalSquare,
  Trophy,
} from 'lucide-react';
import { AcademyPanel } from '../../features/academy/AcademyPanel';
import { ChallengeBoard } from '../../features/challenges/ChallengePanel';
import { CaseBoard } from '../../features/cases/CaseBoard';
import { AssistRail } from '../../features/lessons/AssistRail';
import { LessonWorkspace } from '../../features/lessons/LessonWorkspace';
import { LabManager } from '../../features/labs/LabManager';
import { ContentPackPage } from '../../features/content-packs/ContentPackPage';
import { SettingsPage } from '../../features/settings/SettingsPage';
import { getProgressSummary } from '../../features/progress/progressStore';

const navItems = [
  { id: 'academy', label: 'Academy', icon: GraduationCap },
  { id: 'lessons', label: 'Lessons', icon: BookOpen },
  { id: 'challenges', label: 'Challenges', icon: Trophy },
  { id: 'labs', label: 'Labs', icon: FlaskConical },
  { id: 'cases', label: 'Cases', icon: BriefcaseBusiness },
  { id: 'content', label: 'Content Packs', icon: Boxes },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function AppShell({ activeView, onViewChange, progress, dispatchProgress }) {
  const summary = getProgressSummary(progress);

  return (
    <div className="app-shell">
      <aside className="sidebar" aria-label="主导航">
        <div className="brand">
          <div className="brand-mark"><Shield size={19} aria-hidden="true" /></div>
          <div className="brand-copy">
            <h1 className="brand-title">ReLum <span>Next</span></h1>
            <p className="brand-subtitle">Local-First Cybersecurity Learning</p>
          </div>
        </div>

        <nav className="nav-list">
          {navItems.map((item) => {
            const Icon = item.icon;
            return (
              <button
                type="button"
                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                key={item.id}
                onClick={() => onViewChange(item.id)}
              >
                <Icon size={19} aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="storage-card">
            <p>本地存储</p>
            <p>已用 23.4GB / 256GB</p>
            <div className="meter" aria-hidden="true"><span style={{ width: '9%' }} /></div>
          </div>
          <div className="version-card">
            <p><span className="status-dot" /> ReLum Next v1.2.0</p>
          </div>
        </div>
      </aside>

      <main className="main">
        <header className="topbar">
          <label className="search">
            <Search size={16} aria-hidden="true" />
            <input placeholder="搜索内容 (Ctrl + K)" />
          </label>
          <div className="runtime-pill">
            <span className="status-dot" aria-hidden="true" />
            <div>
              <strong>靶场运行时</strong>
              <span>Docker Compose <span className="healthy">healthy</span></span>
            </div>
          </div>
          <div className="user-chip">
            <button type="button" className="icon-btn" aria-label="打开终端"><TerminalSquare size={16} /></button>
            <button type="button" className="icon-btn" aria-label="通知"><Bell size={16} /></button>
            <span className="avatar">L</span>
            <span>learner</span>
          </div>
        </header>

        {activeView === 'academy' && (
          <>
            <div className="workspace">
              <AcademyPanel />
              <LessonWorkspace progress={progress} dispatchProgress={dispatchProgress} />
              <AssistRail progress={progress} dispatchProgress={dispatchProgress} />
            </div>
            <ProgressDock summary={summary} />
          </>
        )}
        {activeView === 'lessons' && (
          <>
            <div className="workspace" style={{ gridTemplateColumns: 'minmax(0, 1fr) 360px' }}>
              <LessonWorkspace progress={progress} dispatchProgress={dispatchProgress} />
              <AssistRail progress={progress} dispatchProgress={dispatchProgress} />
            </div>
            <ProgressDock summary={summary} />
          </>
        )}
        {activeView === 'challenges' && <ChallengeBoard progress={progress} />}
        {activeView === 'labs' && <LabManager />}
        {activeView === 'cases' && <CaseBoard />}
        {activeView === 'content' && <ContentPackPage />}
        {activeView === 'settings' && <SettingsPage progress={progress} />}
      </main>
    </div>
  );
}

function ProgressDock({ summary }) {
  return (
    <section className="progress-dock" aria-label="学习进度">
      <div className="dock-title"><Menu size={22} color="var(--cyan)" /> 进度</div>
      <div className="metric"><BookOpen size={20} /><div><span>学习时长</span><strong>12h 45m</strong></div></div>
      <div className="metric"><GraduationCap size={20} /><div><span>完成任务</span><strong>{summary.completedTasks} / {summary.totalTasks}</strong></div></div>
      <div className="metric"><Trophy size={20} color="var(--amber)" /><div><span>挑战完成</span><strong>{summary.solvedChallenges} / {summary.totalChallenges}</strong></div></div>
      <div className="metric"><Shield size={20} /><div><span>正确率</span><strong>{summary.accuracy}%</strong></div></div>
      <div className="metric"><div className="meter" style={{ width: '100%' }}><span style={{ width: `${summary.pathProgress}%` }} /></div><div><span>路径进度</span><strong>{summary.pathProgress}%</strong></div></div>
    </section>
  );
}
