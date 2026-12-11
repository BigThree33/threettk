import { useState } from 'react';
import type { DrawerKey, TimeMode } from '../data/profile';
import { V2DrawerModal } from './V2DrawerModal';
import { V2RoomStage } from './V2RoomStage';
import './v2.css';

interface V2AppProps {
  onSwitchToV1?: () => void;
}

export function V2App({ onSwitchToV1 }: V2AppProps) {
  const [mode, setMode] = useState<TimeMode>('night');
  const [activeDrawer, setActiveDrawer] = useState<DrawerKey | null>(null);

  const handleToggleMode = () => {
    setMode((prev) => (prev === 'night' ? 'day' : 'night'));
  };

  return (
    <main className={`v2-app-root v2-mode-${mode}`}>
      <V2RoomStage
        mode={mode}
        onToggleMode={handleToggleMode}
        activeDrawer={activeDrawer}
        onOpenDrawer={(key) => setActiveDrawer(key)}
        onSwitchToV1={onSwitchToV1}
      />

      <V2DrawerModal
        activeDrawer={activeDrawer}
        mode={mode}
        onClose={() => setActiveDrawer(null)}
        onSwitchDrawer={(key) => setActiveDrawer(key)}
      />
    </main>
  );
}

export default V2App;
