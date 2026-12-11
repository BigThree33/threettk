import { useState } from 'react';
import { DrawerModal } from './DrawerModal';
import { RoomStage } from './RoomStage';
import type { DrawerKey, TimeMode } from '../data/profile';
import './v1.css';

interface V1AppProps {
  onSwitchToV2?: () => void;
}

export function V1App({ onSwitchToV2 }: V1AppProps) {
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
        onSwitchVersion={onSwitchToV2}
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

export default V1App;
