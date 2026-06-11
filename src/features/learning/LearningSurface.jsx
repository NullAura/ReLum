import { BookOpen, Shield, Trophy } from 'lucide-react';
import { AcademyPanel } from '../academy/AcademyPanel';
import { AssistRail } from '../lessons/AssistRail';
import { LessonWorkspace } from '../lessons/LessonWorkspace';
import { paths } from '../../content/built-in/catalog';
import { getProgressSummary } from '../progress/progressStore';

const activePath = paths[0];

export function LearningSurface({ progress, dispatchProgress, compact = false }) {
  const summary = getProgressSummary(progress);

  return (
    <>
      <section className="learning-overview" aria-label="学习概览">
        <div>
          <span className="caption">当前路径</span>
          <strong>{activePath.titleZh}</strong>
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
