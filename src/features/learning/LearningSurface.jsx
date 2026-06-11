import { AssistRail } from '../lessons/AssistRail';
import { LessonWorkspace } from '../lessons/LessonWorkspace';
import { LearningDirectory } from './LearningDirectory';

export function LearningSurface({ progress, dispatchProgress, compact = false }) {
  return (
    <div className={`learning-shell ${compact ? 'lesson-focused' : ''}`}>
      <LearningDirectory progress={progress} dispatchProgress={dispatchProgress} />
      <div className="learning-main">
        <LessonWorkspace progress={progress} dispatchProgress={dispatchProgress} />
      </div>
      <div className="learning-tools">
        <AssistRail progress={progress} dispatchProgress={dispatchProgress} />
      </div>
    </div>
  );
}
