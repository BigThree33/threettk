import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { ambient, type MixChannel, type SfxName } from './audio/ambientProxy';
import { parseRouteFromLocation, pushAppRoute, resolveAutoPhase } from './router';
import { V3RoomStage } from './stage/V3RoomStage';
import type {
  AppRoute,
  DayPhase,
  DayPhaseSetting,
  LightState,
  PanelKey,
  RecordId,
  RoomActions,
  SceneKey,
  Weather,
} from './types';
import './v3.css';

const DeskStage = lazy(() => import('./stage/DeskStage').then((m) => ({ default: m.DeskStage })));
const VinylMixerPopover = lazy(() =>
  import('./stage/VinylMixerPopover').then((m) => ({ default: m.VinylMixerPopover })),
);
const PanelHost = lazy(() => import('./panels/PanelHost').then((m) => ({ default: m.PanelHost })));
const CommandPalette = lazy(() =>
  import('./panels/CommandPalette').then((m) => ({ default: m.CommandPalette })),
);

interface V3AppProps {
  onSwitchVersion?: (version: 'v1' | 'v2') => void;
}

const VALID_SFX = new Set<string>([
  'lampClick',
  'switch',
  'curtain',
  'pageFlip',
  'keyboard',
  'coffeeGrind',
  'coffeeBrew',
  'needleDrop',
  'needleLift',
  'dogBark',
  'dogPant',
  'phoneBuzz',
  'paper',
  'pop',
  'whoosh',
  'thunder',
  'uiTick',
  'stickyNote',
]);

function formatClock(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

export function V3App({ onSwitchVersion }: V3AppProps) {
  const initialRoute = useMemo(() => parseRouteFromLocation(), []);
  const skipIntroInitially = useMemo(
    () => Boolean(initialRoute.panel) || initialRoute.scene === 'desk',
    [initialRoute],
  );

  const [route, setRoute] = useState<AppRoute>(initialRoute);
  const [phaseSetting, setPhaseSetting] = useState<DayPhaseSetting>('auto');
  const [autoPhase, setAutoPhase] = useState<DayPhase>(() => resolveAutoPhase());
  const phase: DayPhase = phaseSetting === 'auto' ? autoPhase : phaseSetting;

  // 默认雨夜氛围：深夜与黄昏细雨飘窗，清晨默认清朗
  const [weather, setWeather] = useState<Weather>(() => (resolveAutoPhase() === 'day' ? 'clear' : 'rain'));
  const [lights, setLights] = useState<LightState>({
    lamp: true,
    fairy: 'breathe',
    floor: true,
  });
  const [mixerOpen, setMixerOpen] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [hasOpenedPanel, setHasOpenedPanel] = useState(() => Boolean(initialRoute.panel));
  const [hasOpenedMixer, setHasOpenedMixer] = useState(false);
  const [hasOpenedCmd, setHasOpenedCmd] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [clockText, setClockText] = useState<string>(formatClock);
  const [lightningTrigger, setLightningTrigger] = useState(0);
  const [eqBars, setEqBars] = useState<number[]>([0.2, 0.35, 0.25, 0.4, 0.22]);

  const audioEnergyRef = useRef(0);
  const audioSnap = useSyncExternalStore(ambient.subscribe, ambient.getSnapshot, ambient.getSnapshot);

  // 定时同步真实时钟与自动时段
  useEffect(() => {
    const id = window.setInterval(() => {
      setClockText(formatClock());
      setAutoPhase(resolveAutoPhase());
    }, 15000);
    return () => window.clearInterval(id);
  }, []);

  // 同步天气与时段到音频引擎
  useEffect(() => {
    ambient.setWeather(weather);
  }, [weather]);

  useEffect(() => {
    ambient.setPhase(phase);
  }, [phase]);

  // 雷雨天气随机触发窗外闪电视觉 + 远雷音效
  useEffect(() => {
    if (weather !== 'storm') return;
    let timer = 0;
    const schedule = () => {
      const delay = 8500 + Math.random() * 14000;
      timer = window.setTimeout(() => {
        setLightningTrigger((n) => n + 1);
        window.setTimeout(() => ambient.sfx('thunder'), 420);
        schedule();
      }, delay);
    };
    schedule();
    return () => window.clearTimeout(timer);
  }, [weather]);

  // 实时读取 Web Audio Analyser 驱动显示器频谱与桌面微光反照
  useEffect(() => {
    let raf = 0;
    let lastPush = 0;
    const freqData = new Uint8Array(64);

    const loop = (now: number) => {
      const analyser = ambient.getAnalyser();
      if (analyser && audioSnap.music) {
        analyser.getByteFrequencyData(freqData);
        let sum = 0;
        for (let i = 0; i < 24; i += 1) sum += freqData[i];
        const energy = Math.min(1, sum / (24 * 175));
        audioEnergyRef.current += (energy - audioEnergyRef.current) * 0.22;

        if (now - lastPush > 75) {
          lastPush = now;
          setEqBars([
            Math.max(0.18, freqData[2] / 210),
            Math.max(0.18, freqData[5] / 200),
            Math.max(0.18, freqData[9] / 195),
            Math.max(0.18, freqData[14] / 190),
            Math.max(0.18, freqData[20] / 185),
          ]);
        }
      } else {
        audioEnergyRef.current *= 0.92;
      }
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);
    return () => window.cancelAnimationFrame(raf);
  }, [audioSnap.music]);

  // 浏览器前进 / 后退同步 URL ↔ AppRoute
  useEffect(() => {
    const onPop = () => {
      const next = parseRouteFromLocation();
      if (next.panel) setHasOpenedPanel(true);
      setRoute(next);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  // 首次交互自动解锁 Web Audio
  const unlockAudio = useCallback(() => {
    ambient.unlock();
  }, []);

  const handleIntroReady = useCallback(() => {
    ambient.preload();
  }, []);

  const playSfx = useCallback((name: string) => {
    ambient.unlock();
    const mapped = name === 'click' ? 'uiTick' : name;
    if (VALID_SFX.has(mapped)) {
      ambient.sfx(mapped as SfxName);
    }
  }, []);

  // 路由导航
  const navigate = useCallback((next: AppRoute) => {
    if (next.panel) setHasOpenedPanel(true);
    setRoute(next);
    pushAppRoute(next);
  }, []);

  const openPanel = useCallback((panel: PanelKey, slug?: string) => {
    ambient.unlock();
    setMixerOpen(false);
    setHasOpenedPanel(true);
    setRoute((prev) => {
      const next: AppRoute = { scene: prev.scene, panel: { panel, slug } };
      pushAppRoute(next);
      return next;
    });
  }, []);

  const closePanel = useCallback(() => {
    setRoute((prev) => {
      if (!prev.panel) return prev;
      const next: AppRoute = { scene: prev.scene, panel: null };
      pushAppRoute(next);
      return next;
    });
  }, []);

  const goScene = useCallback((scene: SceneKey) => {
    ambient.unlock();
    setMixerOpen(false);
    setRoute((prev) => {
      const next: AppRoute = { scene, panel: prev.panel };
      pushAppRoute(next);
      return next;
    });
  }, []);

  const handleSetPhase = useCallback((next: DayPhaseSetting) => {
    ambient.unlock();
    ambient.sfx('switch');
    setPhaseSetting(next);
  }, []);

  const handleSetWeather = useCallback((next: Weather) => {
    ambient.unlock();
    ambient.sfx('switch');
    setWeather(next);
    if (next === 'storm') {
      window.setTimeout(() => {
        setLightningTrigger((n) => n + 1);
        ambient.sfx('thunder');
      }, 280);
    }
  }, []);

  const handleToggleLamp = useCallback(() => {
    ambient.unlock();
    ambient.sfx('lampClick');
    setLights((prev) => ({ ...prev, lamp: !prev.lamp }));
  }, []);

  const handleCycleFairy = useCallback(() => {
    ambient.unlock();
    ambient.sfx('switch');
    setLights((prev) => ({
      ...prev,
      fairy: prev.fairy === 'on' ? 'breathe' : prev.fairy === 'breathe' ? 'off' : 'on',
    }));
  }, []);

  const handleToggleFloorLamp = useCallback(() => {
    ambient.unlock();
    ambient.sfx('lampClick');
    setLights((prev) => ({ ...prev, floor: !prev.floor }));
  }, []);

  const handlePlayRecord = useCallback((record: RecordId | null) => {
    ambient.unlock();
    const prev = ambient.getMusic();
    ambient.setMusic(record);
    if (record && !prev) {
      ambient.sfx('needleDrop');
    } else if (!record && prev) {
      ambient.sfx('needleLift');
    } else if (record && prev && record !== prev) {
      ambient.sfx('needleDrop');
    }
  }, []);

  const handleVolumeChange = useCallback((ch: MixChannel, val: number) => {
    ambient.unlock();
    ambient.setVolume(ch, val);
  }, []);

  const handleCycleWeather = useCallback(() => {
    const order: Weather[] = ['rain', 'storm', 'clear'];
    const next = order[(order.indexOf(weather) + 1) % order.length];
    handleSetWeather(next);
  }, [weather, handleSetWeather]);

  const handleCyclePhase = useCallback(() => {
    const order: DayPhaseSetting[] = ['auto', 'day', 'dusk', 'night'];
    const next = order[(order.indexOf(phaseSetting) + 1) % order.length];
    handleSetPhase(next);
  }, [phaseSetting, handleSetPhase]);

  // 全局快捷键：Ctrl/Cmd + K 打开命令面板，H 切换探索指引，Esc 退出书桌特写
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        ambient.unlock();
        ambient.sfx('uiTick');
        setHasOpenedCmd(true);
        setCmdOpen((v) => !v);
        return;
      }

      const tag = (e.target as HTMLElement | null)?.tagName;
      const isEditing =
        tag === 'INPUT' || tag === 'TEXTAREA' || (e.target as HTMLElement | null)?.isContentEditable;

      if (!isEditing && !cmdOpen && !route.panel && e.key.toLowerCase() === 'h') {
        setShowHints((v) => !v);
        ambient.unlock();
        ambient.sfx('uiTick');
        return;
      }

      if (e.key === 'Escape' && !cmdOpen && !mixerOpen && !route.panel && route.scene === 'desk') {
        ambient.sfx('whoosh');
        goScene('room');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cmdOpen, mixerOpen, route.panel, route.scene, goScene]);

  // 切换版本时静音 V3 音频
  useEffect(() => {
    return () => {
      ambient.setMusic(null);
      ambient.setRain(0);
    };
  }, []);

  const actions: RoomActions = useMemo(
    () => ({
      navigate,
      openPanel,
      closePanel,
      goScene,
      setPhase: handleSetPhase,
      setWeather: handleSetWeather,
      toggleLamp: handleToggleLamp,
      cycleFairy: handleCycleFairy,
      toggleFloorLamp: handleToggleFloorLamp,
      playRecord: handlePlayRecord,
      openCommandPalette: () => {
        setHasOpenedCmd(true);
        setCmdOpen(true);
      },
    }),
    [
      navigate,
      openPanel,
      closePanel,
      goScene,
      handleSetPhase,
      handleSetWeather,
      handleToggleLamp,
      handleCycleFairy,
      handleToggleFloorLamp,
      handlePlayRecord,
    ],
  );

  return (
    <main className={`v3-app-root v3-phase-${phase}`}>
      <V3RoomStage
        skipIntroInitially={skipIntroInitially}
        hiddenByDesk={route.scene === 'desk'}
        phase={phase}
        phaseSetting={phaseSetting}
        weather={weather}
        lights={lights}
        music={audioSnap.music}
        activePanel={route.panel?.panel ?? null}
        clockText={clockText}
        eqBars={eqBars}
        audioEnergyRef={audioEnergyRef}
        lightningTrigger={lightningTrigger}
        showHints={showHints}
        onToggleHints={() => {
          unlockAudio();
          playSfx('uiTick');
          setShowHints((v) => !v);
        }}
        onOpenPanel={openPanel}
        onEnterDesk={() => goScene('desk')}
        onToggleLamp={handleToggleLamp}
        onCycleFairy={handleCycleFairy}
        onToggleFloorLamp={handleToggleFloorLamp}
        onCycleWeather={handleCycleWeather}
        onCyclePhase={handleCyclePhase}
        onOpenMixer={() => {
          unlockAudio();
          playSfx('uiTick');
          setHasOpenedMixer(true);
          setMixerOpen((v) => !v);
        }}
        onOpenCommand={() => {
          unlockAudio();
          playSfx('uiTick');
          setHasOpenedCmd(true);
          setCmdOpen(true);
        }}
        onSwitchVersion={onSwitchVersion}
        onIntroReady={handleIntroReady}
        onSfx={playSfx}
        onUnlockAudio={unlockAudio}
      />

      {route.scene === 'desk' && (
        <Suspense fallback={null}>
          <DeskStage
            phase={phase}
            lights={lights}
            music={audioSnap.music}
            clockText={clockText}
            eqBars={eqBars}
            showHints={showHints}
            onToggleHints={() => {
              unlockAudio();
              playSfx('uiTick');
              setShowHints((v) => !v);
            }}
            onBackToRoom={() => {
              playSfx('whoosh');
              goScene('room');
            }}
            onOpenPanel={openPanel}
            onToggleLamp={handleToggleLamp}
            onOpenMixer={() => {
              unlockAudio();
              playSfx('uiTick');
              setHasOpenedMixer(true);
              setMixerOpen((v) => !v);
            }}
            onOpenCommand={() => {
              unlockAudio();
              playSfx('uiTick');
              setHasOpenedCmd(true);
              setCmdOpen(true);
            }}
            onSfx={playSfx}
          />
        </Suspense>
      )}

      {(hasOpenedMixer || mixerOpen) && (
        <Suspense fallback={null}>
          <VinylMixerPopover
            open={mixerOpen}
            onClose={() => setMixerOpen(false)}
            music={audioSnap.music}
            onSelectRecord={handlePlayRecord}
            volumes={audioSnap.volumes}
            onVolumeChange={handleVolumeChange}
            weather={weather}
            onWeatherChange={handleSetWeather}
            phaseSetting={phaseSetting}
            onPhaseChange={handleSetPhase}
          />
        </Suspense>
      )}

      {(hasOpenedPanel || route.panel) && (
        <Suspense fallback={null}>
          <PanelHost
            route={route.panel}
            phase={phase}
            actions={actions}
            musicPlaying={audioSnap.music}
            onSfx={playSfx}
          />
        </Suspense>
      )}

      {(hasOpenedCmd || cmdOpen) && (
        <Suspense fallback={null}>
          <CommandPalette
            open={cmdOpen}
            onClose={() => setCmdOpen(false)}
            actions={actions}
            scene={route.scene}
            phase={phase}
            musicPlaying={audioSnap.music}
            onSfx={playSfx}
          />
        </Suspense>
      )}
    </main>
  );
}

export default V3App;
