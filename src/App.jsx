import { useEffect, useReducer, useState } from 'react';
import { AppShell } from './app/shell/AppShell';
import { fetchProgressRecord, persistProgressRecord } from './features/progress/progressClient';
import { loadProgress, progressReducer, saveProgress } from './features/progress/progressStore';

function App() {
  const [activeView, setActiveView] = useState('academy');
  const [progressReady, setProgressReady] = useState(false);
  const [progress, dispatchProgress] = useReducer(progressReducer, undefined, loadProgress);

  useEffect(() => {
    let active = true;

    fetchProgressRecord()
      .then((record) => {
        if (!active) return;
        dispatchProgress({ type: 'HYDRATE_PROGRESS', progress: record.progress });
      })
      .catch(() => {
        // Keep the localStorage fallback active when the Local API is not running.
      })
      .finally(() => {
        if (active) setProgressReady(true);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!progressReady) return;

    saveProgress(progress);
    persistProgressRecord(progress).catch(() => {
      // localStorage remains the offline fallback if the Local API disconnects.
    });
  }, [progress, progressReady]);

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
