import { useState } from 'react';
import { DrawerModal } from './components/DrawerModal';
import { RoomStage } from './components/RoomStage';
import type { DrawerKey, TimeMode } from './data/profile';

export function App() {
  const [mode, setMode] = useState<TimeMode>('night');
  const [activeDrawer, setActiveDrawer] = useState<DrawerKey | null>(null);

  const handleToggleMode = () => {
    setMode((prev) => (prev === 'night' ? 'day' : 'night'));
  };

  return (
    <main className={`app-root mode-${mode}`}>
      <RoomStage
        mode={mode}
        onToggleMode={handleToggleMode}
        activeDrawer={activeDrawer}
        onOpenDrawer={(key) => setActiveDrawer(key)}
      />

      <DrawerModal
        activeDrawer={activeDrawer}
        mode={mode}
        onClose={() => setActiveDrawer(null)}
        onSwitchDrawer={(key) => setActiveDrawer(key)}
      />
    </main>
  );
}

export default App;
