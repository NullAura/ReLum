import { useEffect, useReducer, useState } from 'react';
import { AppShell } from './app/shell/AppShell';
import { loadProgress, progressReducer, saveProgress } from './features/progress/progressStore';

function App() {
  const [activeView, setActiveView] = useState('academy');
  const [progress, dispatchProgress] = useReducer(progressReducer, undefined, loadProgress);

  useEffect(() => {
    saveProgress(progress);
  }, [progress]);

  return (
    <AppShell
      activeView={activeView}
      onViewChange={setActiveView}
      progress={progress}
      dispatchProgress={dispatchProgress}
    />
  );
}

export default App;
