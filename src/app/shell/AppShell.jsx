import { ChallengeBoard } from '../../features/challenges/ChallengePanel';
import { CaseBoard } from '../../features/cases/CaseBoard';
import { LabManager } from '../../features/labs/LabManager';
import { ContentPackPage } from '../../features/content-packs/ContentPackPage';
import { LearningSurface } from '../../features/learning/LearningSurface';
import { SettingsPage } from '../../features/settings/SettingsPage';
import { TopNavigation } from './TopNavigation';

export function AppShell({ activeView, onViewChange, progress, dispatchProgress }) {
  return (
    <div className="app-shell">
      <TopNavigation activeView={activeView} onViewChange={onViewChange} />

      <main className="main">
        {activeView === 'academy' && <LearningSurface progress={progress} dispatchProgress={dispatchProgress} />}
        {activeView === 'lessons' && <LearningSurface progress={progress} dispatchProgress={dispatchProgress} compact />}
        {activeView === 'challenges' && <ChallengeBoard progress={progress} />}
        {activeView === 'labs' && <LabManager />}
        {activeView === 'cases' && <CaseBoard />}
        {activeView === 'content' && <ContentPackPage />}
        {activeView === 'settings' && <SettingsPage progress={progress} />}
      </main>
    </div>
  );
}
