import { useState } from 'react';
import { AppShell } from './app/shell/AppShell';

function App() {
  const [activeView, setActiveView] = useState('academy');

  return <AppShell activeView={activeView} onViewChange={setActiveView} />;
}

export default App;
