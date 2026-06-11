import {
  BookOpen,
  Boxes,
  BriefcaseBusiness,
  FlaskConical,
  GraduationCap,
  Search,
  Settings,
  Shield,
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
  { id: 'academy', label: '学习路线', icon: GraduationCap },
  { id: 'lessons', label: '章节', icon: BookOpen },
  { id: 'challenges', label: '挑战', icon: Trophy },
  { id: 'labs', label: '靶场', icon: FlaskConical },
  { id: 'cases', label: '案例', icon: BriefcaseBusiness },
  { id: 'content', label: '内容包', icon: Boxes },
  { id: 'settings', label: '设置', icon: Settings },
];

export function AppShell({ activeView, onViewChange, progress, dispatchProgress }) {
  const summary = getProgressSummary(progress);

  return (
    <div className="app-shell">
      <header className="site-header">
        <div className="brand">
          <div className="brand-mark"><Shield size={19} aria-hidden="true" /></div>
          <div className="brand-copy">
            <h1 className="brand-title">ReLum <span>Next</span></h1>
            <p className="brand-subtitle">本地靶场工作台</p>
          </div>
        </div>

        <nav className="top-nav" aria-label="主导航">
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

        <label className="search site-search">
          <Search size={16} aria-hidden="true" />
          <input placeholder="搜索内容 (Ctrl + K)" />
        </label>

        <div className="header-status" aria-label="靶场状态">
          <span className="status-dot" aria-hidden="true" />
          <span>本地运行</span>
        </div>
      </header>

      <main className="main">
        {activeView === 'academy' && <LearningSurface progress={progress} dispatchProgress={dispatchProgress} summary={summary} />}
        {activeView === 'lessons' && <LearningSurface progress={progress} dispatchProgress={dispatchProgress} summary={summary} compact />}
        {activeView === 'challenges' && <ChallengeBoard progress={progress} />}
        {activeView === 'labs' && <LabManager />}
        {activeView === 'cases' && <CaseBoard />}
        {activeView === 'content' && <ContentPackPage />}
        {activeView === 'settings' && <SettingsPage progress={progress} />}
      </main>
    </div>
  );
}

function LearningSurface({ progress, dispatchProgress, summary, compact = false }) {
  return (
    <>
      <section className="learning-overview" aria-label="学习概览">
        <div>
          <span className="caption">当前路径</span>
          <strong>Web 应用安全基础</strong>
        </div>
        <div className="overview-stat"><BookOpen size={16} /><span>任务 {summary.completedTasks}/{summary.totalTasks}</span></div>
        <div className="overview-stat"><Trophy size={16} /><span>挑战 {summary.solvedChallenges}/{summary.totalChallenges}</span></div>
        <div className="overview-stat"><Shield size={16} /><span>正确率 {summary.accuracy}%</span></div>
        <div className="overview-progress" aria-label="路径进度"><span style={{ width: `${summary.pathProgress}%` }} /></div>
      </section>

      <div className={`workspace learning-workspace ${compact ? 'lesson-focused' : ''}`}>
        {!compact && <AcademyPanel />}
        <div className="learning-center">
          <LessonWorkspace progress={progress} dispatchProgress={dispatchProgress} />
          <AssistRail progress={progress} dispatchProgress={dispatchProgress} />
        </div>
      </div>
    </>
  );
}
