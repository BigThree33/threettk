import { useCallback, useEffect, useRef, useState, type ReactElement } from 'react';
import type { DayPhase, PanelRoute, RecordId, RoomActions } from '../types';
import { AboutPosterPanel } from './AboutPosterPanel';
import { AwardsShelfPanel } from './AwardsShelfPanel';
import { BlogJournalPanel } from './BlogJournalPanel';
import { ContactPhonePanel } from './ContactPhonePanel';
import { NotesWallPanel } from './NotesWallPanel';
import { ResumeNotepadPanel } from './ResumeNotepadPanel';
import { ThreeOSPanel } from './ThreeOSPanel';
import { UsesPegboardPanel } from './UsesPegboardPanel';
import { prefersReducedMotion, type PanelProps } from './shared';
import './panels.css';

export interface PanelHostProps {
  route: PanelRoute | null;
  phase: DayPhase;
  actions: RoomActions;
  musicPlaying: RecordId | null;
  onSfx?: (name: string) => void;
}

const EXIT_DURATION_MS = 220;

export function PanelHost({
  route,
  phase,
  actions,
  musicPlaying,
  onSfx,
}: PanelHostProps): ReactElement | null {
  const [renderedRoute, setRenderedRoute] = useState<PanelRoute | null>(route);
  const [closing, setClosing] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const exitTimer = useRef<number>(0);

  // 管理打开与优雅退场动画
  useEffect(() => {
    window.clearTimeout(exitTimer.current);
    if (route) {
      setRenderedRoute(route);
      setClosing(false);
    } else if (renderedRoute) {
      if (prefersReducedMotion()) {
        setRenderedRoute(null);
        setClosing(false);
      } else {
        setClosing(true);
        exitTimer.current = window.setTimeout(() => {
          setRenderedRoute(null);
          setClosing(false);
        }, EXIT_DURATION_MS);
      }
    }
    return () => window.clearTimeout(exitTimer.current);
  }, [route, renderedRoute]);

  // Esc 关闭面板（若更高层弹层如命令面板已拦截，则跳过）
  useEffect(() => {
    if (!route) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !e.defaultPrevented) {
        e.preventDefault();
        actions.closePanel();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [actions, route]);

  // 打开新面板时将焦点移入面板容器，支持键盘操作与屏幕阅读器
  const activePanelKey = route?.panel ?? null;
  useEffect(() => {
    if (!activePanelKey) return;
    const raf = requestAnimationFrame(() => {
      const container = stageRef.current;
      if (container && !container.contains(document.activeElement)) {
        container.focus({ preventScroll: true });
      }
    });
    return () => cancelAnimationFrame(raf);
  }, [activePanelKey]);

  const safeSfx = useCallback(
    (name: string) => {
      onSfx?.(name);
    },
    [onSfx],
  );

  if (!renderedRoute) return null;

  const isCentered = renderedRoute.panel === 'projects';
  const panelProps: PanelProps = {
    slug: renderedRoute.slug,
    phase,
    actions,
    musicPlaying,
    onSfx: safeSfx,
    onClose: actions.closePanel,
  };

  let content: ReactElement;
  switch (renderedRoute.panel) {
    case 'projects':
      content = <ThreeOSPanel {...panelProps} />;
      break;
    case 'blog':
      content = <BlogJournalPanel {...panelProps} />;
      break;
    case 'resume':
      content = <ResumeNotepadPanel {...panelProps} />;
      break;
    case 'about':
      content = <AboutPosterPanel {...panelProps} />;
      break;
    case 'uses':
      content = <UsesPegboardPanel {...panelProps} />;
      break;
    case 'awards':
      content = <AwardsShelfPanel {...panelProps} />;
      break;
    case 'contact':
      content = <ContactPhonePanel {...panelProps} />;
      break;
    case 'notes':
      content = <NotesWallPanel {...panelProps} />;
      break;
  }

  return (
    <div
      className={`v3p-root v3p-host v3p-phase-${phase} ${isCentered ? 'v3p-layout-center' : 'v3p-layout-side'} ${closing ? 'is-closing' : 'is-open'}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) actions.closePanel();
      }}
    >
      <div
        key={renderedRoute.panel}
        ref={stageRef}
        tabIndex={-1}
        className={`v3p-stage ${isCentered ? 'v3p-stage-center' : 'v3p-stage-side'}`}
      >
        {content}
      </div>
    </div>
  );
}
