import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ChevronDown,
  Clock,
  CloudLightning,
  CloudRain,
  Command,
  Disc3,
  Eye,
  EyeOff,
  FastForward,
  Hand,
  LampDesk,
  Layers,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
  Sunset,
} from 'lucide-react';
import { PROFILE_DATA } from '../../data/profile';
import {
  createV3ImgFallbackHandler,
  getV3AssetUrl,
  getV3Fallback1kUrl,
  useAssetTier,
  type AssetTier,
} from '../../utils/hdMedia';
import type {
  DayPhase,
  DayPhaseSetting,
  LightState,
  PanelKey,
  RecordId,
  Weather,
} from '../types';
import { DustOverlay } from './DustOverlay';
import { RoomWebGLCanvas } from './RoomWebGLCanvas';
import {
  ROOM_HOTSPOTS,
  getCursorCss,
  type RoomActionId,
  type RoomHotspot,
} from './roomHotspots';

gsap.registerPlugin(ScrollTrigger);

interface FloatingBubble {
  id: number;
  x: number;
  y: number;
  text: string;
  variant: 'samoyed' | 'coffee' | 'lamp' | 'vinyl' | 'weather' | 'zzz';
}

type CoffeeStage = 'idle' | 'grinding' | 'brewing' | 'ready';

export interface V3RoomStageProps {
  /** 如果通过深链进入（如 /blog/xxx），自动跳过开场窗帘直达房间 */
  skipIntroInitially: boolean;
  /** 当前是否显示书桌特写（遮盖房间全景时暂停部分动画） */
  hiddenByDesk: boolean;
  phase: DayPhase;
  phaseSetting: DayPhaseSetting;
  weather: Weather;
  lights: LightState;
  music: RecordId | null;
  activePanel: PanelKey | null;
  clockText: string;
  eqBars: number[];
  audioEnergyRef: React.MutableRefObject<number>;
  lightningTrigger: number;
  showHints: boolean;
  onToggleHints: () => void;
  onOpenPanel: (panel: PanelKey, slug?: string) => void;
  onEnterDesk: () => void;
  onToggleLamp: () => void;
  onCycleFairy: () => void;
  onToggleFloorLamp: () => void;
  onCycleWeather: () => void;
  onCyclePhase: () => void;
  onOpenMixer: () => void;
  onOpenCommand: () => void;
  onSwitchVersion?: (v: 'v1' | 'v2') => void;
  onIntroReady?: () => void;
  onSfx: (name: string) => void;
  onUnlockAudio: () => void;
}

/** 预加载并离屏解码单张开场关键图（2K 失败自动降级 1K），用于原子同步显影 */
function decodeV3Asset(filename: string, tier: AssetTier): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image();
    img.decoding = 'async';
    let triedFallback = false;

    const finish = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(() => resolve(), () => resolve());
      } else {
        resolve();
      }
    };

    img.onload = finish;
    img.onerror = () => {
      if (!triedFallback && tier === '2k') {
        triedFallback = true;
        img.src = getV3Fallback1kUrl(filename);
        return;
      }
      resolve();
    };
    img.src = getV3AssetUrl(filename, tier);
    if (img.complete && img.naturalWidth > 0) {
      finish();
    }
  });
}

const DOCK_ITEMS: { key: PanelKey; label: string }[] = [
  { key: 'projects', label: 'ThreeOS' },
  { key: 'blog', label: '博客' },
  { key: 'uses', label: '技术与装备' },
  { key: 'about', label: '关于我' },
  { key: 'resume', label: '简历' },
  { key: 'contact', label: '联系' },
];

const COFFEE_COUNT_KEY = 'v3-coffee-count';

function readCoffeeCount(): number {
  try {
    const raw = window.localStorage.getItem(COFFEE_COUNT_KEY);
    const n = raw ? parseInt(raw, 10) : 0;
    return Number.isFinite(n) && n > 0 ? n : 12;
  } catch {
    return 12;
  }
}

export function V3RoomStage({
  skipIntroInitially,
  hiddenByDesk,
  phase,
  phaseSetting,
  weather,
  lights,
  music,
  activePanel,
  clockText,
  eqBars,
  audioEnergyRef,
  lightningTrigger,
  showHints,
  onToggleHints,
  onOpenPanel,
  onEnterDesk,
  onToggleLamp,
  onCycleFairy,
  onToggleFloorLamp,
  onCycleWeather,
  onCyclePhase,
  onOpenMixer,
  onOpenCommand,
  onSwitchVersion,
  onIntroReady,
  onSfx,
  onUnlockAudio,
}: V3RoomStageProps) {
  const assetTier = useAssetTier();
  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const outerFoliageRef = useRef<HTMLDivElement | null>(null);
  const windowLayerRef = useRef<HTMLDivElement | null>(null);
  const leftCurtainRef = useRef<HTMLImageElement | null>(null);
  const rightCurtainRef = useRef<HTMLDivElement | null>(null);
  const slitGlowRef = useRef<HTMLDivElement | null>(null);
  const roomScaleRef = useRef<HTMLDivElement | null>(null);
  const introHudRef = useRef<HTMLDivElement | null>(null);
  const panWrapRef = useRef<HTMLDivElement | null>(null);
  const fgFoliageRef = useRef<HTMLDivElement | null>(null);
  const cameraFocusRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  // 给 WebGL 深度视差与动态环视共享的实时指针坐标
  const pointerRef = useRef({ x: 0, y: 0, ux: 0.5, uy: 0.5 });
  const keyPanRef = useRef(0); // -1 | 0 | 1（←/→ 键控环视偏移）
  const panTargetRef = useRef(0);
  const panCurrentRef = useRef(0);

  const [scrollProgress, setScrollProgress] = useState(skipIntroInitially ? 1 : 0);
  const [inRoom, setInRoom] = useState(skipIntroInitially);
  const [introAssetsReady, setIntroAssetsReady] = useState(skipIntroInitially);
  const introNotifiedRef = useRef(skipIntroInitially);
  const [hoveredId, setHoveredId] = useState<RoomActionId | null>(null);
  const [samoyedAwake, setSamoyedAwake] = useState(false);
  const [samoyedHearts, setSamoyedHearts] = useState<number[]>([]);
  const [ballTossing, setBallTossing] = useState(false);
  const [coffeeStage, setCoffeeStage] = useState<CoffeeStage>('idle');
  const [coffeeCount, setCoffeeCount] = useState<number>(readCoffeeCount);
  const [bubbles, setBubbles] = useState<FloatingBubble[]>([]);
  const [draggingCurtain, setDraggingCurtain] = useState(false);

  const bubbleIdRef = useRef(0);
  const samoyedMsgIdxRef = useRef(0);
  const awakeTimerRef = useRef<number | null>(null);
  const coffeeTimersRef = useRef<number[]>([]);
  const ballTimerRef = useRef<number | null>(null);
  const dragStartRef = useRef<{ x: number; startScroll: number; playedSfx: boolean } | null>(null);

  const spawnBubble = useCallback(
    (x: number, y: number, text: string, variant: FloatingBubble['variant']) => {
      const id = ++bubbleIdRef.current;
      setBubbles((prev) => [...prev.slice(-4), { id, x, y, text, variant }]);
      window.setTimeout(() => {
        setBubbles((prev) => prev.filter((b) => b.id !== id));
      }, 2600);
    },
    [],
  );

  // 开场核心资产（墙壁窗框 + 窗帘）原子解码完成后再统一显现，彻底消除首屏半边窗帘/缺墙
  useEffect(() => {
    if (skipIntroInitially) {
      setIntroAssetsReady(true);
      if (!introNotifiedRef.current) {
        introNotifiedRef.current = true;
        onIntroReady?.();
      }
      return;
    }

    let cancelled = false;
    const markReady = () => {
      if (cancelled) return;
      setIntroAssetsReady(true);
      if (!introNotifiedRef.current) {
        introNotifiedRef.current = true;
        onIntroReady?.();
      }
    };

    const safetyTimer = window.setTimeout(markReady, 6000);
    Promise.all([
      decodeV3Asset('window-frame.webp', assetTier),
      decodeV3Asset('curtain-left.webp', assetTier),
    ]).then(() => {
      window.clearTimeout(safetyTimer);
      markReady();
    });

    return () => {
      cancelled = true;
      window.clearTimeout(safetyTimer);
    };
  }, [assetTier, skipIntroInitially, onIntroReady]);

  // 萨摩耶偶尔打盹 zZ 轻气泡（醒着时不冒）
  useEffect(() => {
    if (!inRoom || activePanel || hiddenByDesk || samoyedAwake) return;
    const id = window.setInterval(() => {
      spawnBubble(25.2, 74.5, 'zZ…', 'zzz');
    }, 12500);
    return () => window.clearInterval(id);
  }, [inRoom, activePanel, hiddenByDesk, samoyedAwake, spawnBubble]);

  // 1. Lenis + GSAP ScrollTrigger 穿窗拉开窗帘推进
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.1,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
      touchMultiplier: 1.5,
    });
    lenisRef.current = lenis;
    lenis.on('scroll', ScrollTrigger.update);

    const tickerFn = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(tickerFn);
    gsap.ticker.lagSmoothing(0);

    const ctx = gsap.context(() => {
      if (
        !scrollTrackRef.current ||
        !outerFoliageRef.current ||
        !windowLayerRef.current ||
        !leftCurtainRef.current ||
        !rightCurtainRef.current ||
        !slitGlowRef.current ||
        !roomScaleRef.current ||
        !introHudRef.current
      ) {
        return;
      }

      const tl = gsap.timeline({
        scrollTrigger: {
          trigger: scrollTrackRef.current,
          start: 'top top',
          end: 'bottom bottom',
          scrub: 0.65,
          onUpdate: (self) => {
            setScrollProgress(self.progress);
            setInRoom(self.progress >= 0.88);
          },
        },
      });

      tl.to(introHudRef.current, { opacity: 0, y: -24, duration: 0.22, ease: 'power2.out' }, 0);
      tl.fromTo(
        slitGlowRef.current,
        { opacity: 0.92, scaleX: 1 },
        { opacity: 0, scaleX: 2.3, duration: 0.34, ease: 'power1.out' },
        0.03,
      );

      // 左右手绘亚麻窗帘拉开并收褶
      tl.fromTo(
        leftCurtainRef.current,
        { xPercent: -17, scaleX: 1, skewX: 0 },
        { xPercent: -84, scaleX: 0.6, duration: 0.44, ease: 'power2.inOut' },
        0,
      );
      tl.to(leftCurtainRef.current, { skewX: 2.4, duration: 0.2, ease: 'sine.out' }, 0.02);
      tl.to(leftCurtainRef.current, { skewX: 0, duration: 0.22, ease: 'sine.inOut' }, 0.22);

      tl.fromTo(
        rightCurtainRef.current,
        { xPercent: 17, scaleX: 1, skewX: 0 },
        { xPercent: 84, scaleX: 0.6, duration: 0.44, ease: 'power2.inOut' },
        0,
      );
      tl.to(rightCurtainRef.current, { skewX: -2.4, duration: 0.2, ease: 'sine.out' }, 0.02);
      tl.to(rightCurtainRef.current, { skewX: 0, duration: 0.22, ease: 'sine.inOut' }, 0.22);

      // 窗外树影退散
      tl.fromTo(
        outerFoliageRef.current,
        { scale: 1, opacity: 0.92 },
        { scale: 1.1, opacity: 0.86, duration: 0.26, ease: 'power1.out' },
        0,
      );
      tl.to(outerFoliageRef.current, { scale: 3.1, opacity: 0, duration: 0.44, ease: 'power2.in' }, 0.26);

      // 窗框接力加速放大穿入房间
      tl.fromTo(windowLayerRef.current, { scale: 1.01, opacity: 1 }, { scale: 1.11, duration: 0.3, ease: 'power1.out' }, 0);
      tl.to(windowLayerRef.current, { scale: 3.5, duration: 0.58, ease: 'power2.inOut' }, 0.3);
      tl.to(windowLayerRef.current, { opacity: 0, duration: 0.2, ease: 'power1.out' }, 0.72);

      // 室内由暗转亮、平滑推至全貌
      tl.fromTo(
        roomScaleRef.current,
        { scale: 0.86, filter: 'brightness(0.76)' },
        { scale: 0.92, filter: 'brightness(0.95)', duration: 0.42, ease: 'power1.out' },
        0,
      );
      tl.to(roomScaleRef.current, { scale: 1, filter: 'brightness(1)', duration: 0.52, ease: 'power2.out' }, 0.42);
    }, scrollTrackRef);

    // 深链进入时直接跳到房间内部
    if (skipIntroInitially) {
      window.requestAnimationFrame(() => {
        const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        window.scrollTo({ top: maxScroll });
        lenis.scrollTo(maxScroll, { immediate: true });
        ScrollTrigger.refresh();
        setScrollProgress(1);
        setInRoom(true);
      });
    }

    return () => {
      ctx.revert();
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, [skipIntroInitially]);

  // 2. 打开面板或进入书桌特写时锁定外层滚动 + 触发电影级镜头推近聚焦
  useEffect(() => {
    const lenis = lenisRef.current;
    const cam = cameraFocusRef.current;
    const locked = Boolean(activePanel) || hiddenByDesk;

    if (locked) {
      lenis?.stop();
      document.body.style.overflow = 'hidden';

      if (cam && activePanel && !hiddenByDesk) {
        const spot = ROOM_HOTSPOTS.find((h) => h.id === activePanel);
        if (spot?.focus) {
          gsap.to(cam, {
            scale: spot.focus.scale,
            xPercent: spot.focus.tx,
            yPercent: spot.focus.ty,
            duration: 0.75,
            ease: 'power3.out',
            overwrite: 'auto',
          });
        }
      }
    } else {
      lenis?.start();
      document.body.style.overflow = '';
      if (cam) {
        gsap.to(cam, {
          scale: 1,
          xPercent: 0,
          yPercent: 0,
          duration: 0.65,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [activePanel, hiddenByDesk]);

  // 3. 超宽画卷微漫游（鼠标靠边 + 方向键 ←/→ / A/D）+ 深度前景视差
  useEffect(() => {
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    const onMove = (e: MouseEvent) => {
      const nx = (e.clientX / window.innerWidth) * 2 - 1;
      const ny = (e.clientY / window.innerHeight) * 2 - 1;
      pointerRef.current.x = nx;
      pointerRef.current.y = ny;
      pointerRef.current.ux = e.clientX / window.innerWidth;
      pointerRef.current.uy = e.clientY / window.innerHeight;
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!inRoom || activePanel || hiddenByDesk) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keyPanRef.current = Math.max(-1, keyPanRef.current - 0.35);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keyPanRef.current = Math.min(1, keyPanRef.current + 0.35);
      }
    };

    window.addEventListener('mousemove', onMove, { passive: true });
    window.addEventListener('keydown', onKeyDown);

    let raf = 0;
    const loop = () => {
      const canPan = inRoom && !activePanel && !hiddenByDesk && !reduced;
      const panEl = panWrapRef.current;
      const fgEl = fgFoliageRef.current;

      if (panEl) {
        // 计算超宽画布可平移的最大余量（至少留 ±36px 环视行程）
        const overflow = Math.max(0, (panEl.offsetWidth - window.innerWidth) / 2);
        const maxPan = Math.max(overflow, 32);
        const mouseBias = Math.abs(pointerRef.current.x) > 0.14 ? pointerRef.current.x : pointerRef.current.x * 0.4;
        const combined = Math.max(-1, Math.min(1, mouseBias * 0.78 + keyPanRef.current));
        panTargetRef.current = canPan ? -combined * maxPan : 0;
        panCurrentRef.current += (panTargetRef.current - panCurrentRef.current) * 0.065;
        const py = canPan ? -pointerRef.current.y * 8 : 0;
        panEl.style.transform = `translate3d(${panCurrentRef.current.toFixed(2)}px, ${py.toFixed(2)}px, 0)`;

        if (fgEl) {
          // 前景手绘绿植与龟背竹 2.2x 强错速视差
          const fgX = panCurrentRef.current * 1.45 - (canPan ? pointerRef.current.x * 26 : 0);
          const fgY = canPan ? -pointerRef.current.y * 18 : 0;
          fgEl.style.transform = `translate3d(${fgX.toFixed(2)}px, ${fgY.toFixed(2)}px, 0)`;
        }
      }

      // 缓慢归中键盘偏移，避免卡死在边缘
      keyPanRef.current *= 0.992;
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('keydown', onKeyDown);
      window.cancelAnimationFrame(raf);
    };
  }, [inRoom, activePanel, hiddenByDesk]);

  // 清理定时器
  useEffect(() => {
    return () => {
      if (awakeTimerRef.current) window.clearTimeout(awakeTimerRef.current);
      if (ballTimerRef.current) window.clearTimeout(ballTimerRef.current);
      coffeeTimersRef.current.forEach((id) => window.clearTimeout(id));
    };
  }, []);

  const scrollToRoom = useCallback(() => {
    onUnlockAudio();
    onSfx('curtain');
    const maxScroll = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(maxScroll, { duration: 1.25 });
    } else {
      window.scrollTo({ top: maxScroll, behavior: 'smooth' });
    }
  }, [onUnlockAudio, onSfx]);

  const scrollToWindow = useCallback(() => {
    onUnlockAudio();
    onSfx('curtain');
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.2 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [onUnlockAudio, onSfx]);

  // 4. 直接拖拽窗帘拉开（物理手感！）
  const handleCurtainPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (scrollProgress > 0.72) return;
    onUnlockAudio();
    e.currentTarget.setPointerCapture(e.pointerId);
    setDraggingCurtain(true);
    dragStartRef.current = {
      x: e.clientX,
      startScroll: window.scrollY,
      playedSfx: false,
    };
  };

  const handleCurtainPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag) return;
    const dx = Math.abs(e.clientX - drag.x);
    if (dx > 10 && !drag.playedSfx) {
      drag.playedSfx = true;
      onSfx('curtain');
    }
    const maxScroll = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    // 水平拉开 ~260px 即可平滑推进窗帘到 100%
    const deltaScroll = (dx / 260) * maxScroll;
    const nextScroll = Math.min(maxScroll, drag.startScroll + deltaScroll);
    window.scrollTo({ top: nextScroll });
    lenisRef.current?.scrollTo(nextScroll, { immediate: true });
  };

  const handleCurtainPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragStartRef.current;
    if (!drag) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setDraggingCurtain(false);
    const dx = Math.abs(e.clientX - drag.x);
    dragStartRef.current = null;
    // 如果拉过一小半，自动顺势滑进房间
    if (dx > 65 || scrollProgress > 0.38) {
      scrollToRoom();
    }
  };

  // 5. 萨摩耶与丢球互动
  const wakeSamoyed = useCallback(
    (customMsg?: string, durationMs = 4800) => {
      setSamoyedAwake(true);
      onSfx(customMsg ? 'dogBark' : Math.random() > 0.4 ? 'dogBark' : 'dogPant');
      const list = PROFILE_DATA.easterEggs.samoyedMessages;
      const msg = customMsg ?? list[samoyedMsgIdxRef.current % list.length];
      samoyedMsgIdxRef.current += 1;
      spawnBubble(24.5, 72.5, msg, 'samoyed');

      const batch = Date.now();
      setSamoyedHearts((prev) => [...prev.slice(-3), batch]);
      window.setTimeout(() => {
        setSamoyedHearts((prev) => prev.filter((item) => item !== batch));
      }, 1600);

      if (awakeTimerRef.current) window.clearTimeout(awakeTimerRef.current);
      awakeTimerRef.current = window.setTimeout(() => {
        setSamoyedAwake(false);
      }, durationMs);
    },
    [onSfx, spawnBubble],
  );

  const handleBallToss = useCallback(() => {
    if (ballTossing) return;
    setBallTossing(true);
    onSfx('pop');
    wakeSamoyed('接住啦！再来一次 🎾', 5200);
    if (ballTimerRef.current) window.clearTimeout(ballTimerRef.current);
    ballTimerRef.current = window.setTimeout(() => {
      setBallTossing(false);
    }, 1500);
  }, [ballTossing, onSfx, wakeSamoyed]);

  // 6. 意式咖啡机三段式萃取动画（研磨 → 萃取滴落 → 蒸汽爆发 + 计数）
  const handleCoffeeBrew = useCallback(() => {
    if (coffeeStage === 'grinding' || coffeeStage === 'brewing') return;
    coffeeTimersRef.current.forEach((id) => window.clearTimeout(id));
    coffeeTimersRef.current = [];

    setCoffeeStage('grinding');
    onSfx('coffeeGrind');
    spawnBubble(79.5, 50.0, '☕ 正在现磨意式拼配豆…', 'coffee');

    const t1 = window.setTimeout(() => {
      setCoffeeStage('brewing');
      onSfx('coffeeBrew');
      spawnBubble(80.5, 52.0, '⏳ 9 Bar 黄金油脂萃取中…', 'coffee');
    }, 1350);

    const t2 = window.setTimeout(() => {
      setCoffeeStage('ready');
      setCoffeeCount((prev) => {
        const next = prev + 1;
        try {
          window.localStorage.setItem(COFFEE_COUNT_KEY, String(next));
        } catch {
          // ignore
        }
        spawnBubble(83.8, 56.5, `续命 +1 · 书房第 ${next} 杯热咖啡`, 'coffee');
        return next;
      });
    }, 3550);

    const t3 = window.setTimeout(() => {
      setCoffeeStage('idle');
    }, 6800);

    coffeeTimersRef.current = [t1, t2, t3];
  }, [coffeeStage, onSfx, spawnBubble]);

  // 7. 房间物体点击总调度
  const handleHotspotClick = (spot: RoomHotspot) => {
    onUnlockAudio();
    if (!inRoom) {
      scrollToRoom();
      return;
    }

    if (spot.kind === 'panel') {
      onOpenPanel(spot.id as PanelKey);
      return;
    }

    if (spot.id === 'chair') {
      onSfx('whoosh');
      onEnterDesk();
      return;
    }

    if (spot.id === 'lamp') {
      onToggleLamp();
      spawnBubble(45.5, 42.0, lights.lamp ? '🌑 书桌台灯已熄灭' : '💡 书桌暖灯已点亮', 'lamp');
      return;
    }

    if (spot.id === 'fairy') {
      onCycleFairy();
      const nextLabel =
        lights.fairy === 'on'
          ? '✨ 床头串灯：轻柔呼吸模式'
          : lights.fairy === 'breathe'
            ? '🌙 床头串灯已关闭'
            : '💡 床头串灯：常亮暖光';
      spawnBubble(20.0, 38.0, nextLabel, 'lamp');
      return;
    }

    if (spot.id === 'floorLamp') {
      onToggleFloorLamp();
      spawnBubble(92.0, 44.0, lights.floor ? '🌑 角落落地灯已关' : '💡 角落落地灯已开', 'lamp');
      return;
    }

    if (spot.id === 'window') {
      onCycleWeather();
      const nextMsg =
        weather === 'rain'
          ? '⛈️ 窗外转为雷雨夜'
          : weather === 'storm'
            ? '🌤️ 雨停了，窗外转晴'
            : '🌧️ 窗外飘起了细雨';
      spawnBubble(84.0, 26.0, nextMsg, 'weather');
      return;
    }

    if (spot.id === 'samoyed') {
      wakeSamoyed();
      return;
    }

    if (spot.id === 'ball') {
      handleBallToss();
      return;
    }

    if (spot.id === 'coffee') {
      handleCoffeeBrew();
      return;
    }

    if (spot.id === 'vinyl') {
      onSfx('uiTick');
      onOpenMixer();
    }
  };

  const hoveredSpot = useMemo(
    () => ROOM_HOTSPOTS.find((h) => h.id === hoveredId) ?? null,
    [hoveredId],
  );

  const cursorCss = inRoom ? getCursorCss(hoveredSpot?.cursor ?? null) : 'default';

  const phaseLabel =
    phase === 'day' ? '清晨暖阳' : phase === 'dusk' ? '琥珀黄昏' : '雨夜暖灯';
  const weatherLabel =
    weather === 'clear' ? '晴朗' : weather === 'rain' ? '细雨' : '雷雨';

  return (
    <div ref={scrollTrackRef} className={`v3-scroll-track ${hiddenByDesk ? 'is-desk-active' : ''}`}>
      <div
        className={`v3-viewport-stage is-${phase}`}
        style={{ cursor: cursorCss }}
      >
        {/* 顶栏精简玻璃胶囊（打开内容面板时优雅隐去避免叠字遮挡） */}
        <header className={`v3-top-bar ${activePanel ? 'is-panel-open' : ''}`}>
          <div className="v3-brand-pill">
            <span className={`v3-brand-dot is-${phase}`} />
            <span className="v3-brand-name">{PROFILE_DATA.owner.name}</span>
            <span className="v3-brand-badge">V3</span>
            <span className="v3-brand-sep">·</span>
            <span className="v3-clock-chip">
              <Clock size={12} />
              <span>{clockText}</span>
            </span>
            <span className="v3-brand-sub v3-hide-sm">
              {inRoom ? `${phaseLabel} · ${weatherLabel}` : '窗外 · 拉帘入室'}
            </span>
          </div>

          <div className="v3-top-actions">
            {onSwitchVersion && (
              <div className="v3-ver-group" role="group" aria-label="历史版本归档">
                <button
                  type="button"
                  className="v3-glass-btn v3-ver-btn"
                  onClick={() => onSwitchVersion('v2')}
                  title="查看 V2 归档版"
                >
                  <Layers size={13} />
                  <span>V2</span>
                </button>
                <button
                  type="button"
                  className="v3-glass-btn v3-ver-btn"
                  onClick={() => onSwitchVersion('v1')}
                  title="查看 V1 归档版"
                >
                  <span>V1</span>
                </button>
              </div>
            )}

            {!inRoom ? (
              <button type="button" className="v3-glass-btn is-accent" onClick={scrollToRoom}>
                <FastForward size={15} />
                <span>跳过开场 · 直接进屋</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="v3-glass-btn"
                  onClick={() => {
                    onUnlockAudio();
                    onSfx('whoosh');
                    onEnterDesk();
                  }}
                  title="切换到书桌正视特写视角"
                >
                  <LampDesk size={14} />
                  <span className="v3-hide-sm">坐近书桌</span>
                </button>

                <button
                  type="button"
                  className="v3-glass-btn"
                  onClick={() => {
                    onUnlockAudio();
                    onCyclePhase();
                  }}
                  title={`当前时段：${phaseSetting === 'auto' ? `自动(${phaseLabel})` : phaseLabel}，点击切换`}
                >
                  {phase === 'day' ? <Sun size={14} /> : phase === 'dusk' ? <Sunset size={14} /> : <Moon size={14} />}
                  <span className="v3-hide-sm">
                    {phaseSetting === 'auto' ? `自动·${phaseLabel.slice(0, 2)}` : phaseLabel.slice(0, 2)}
                  </span>
                </button>

                <button
                  type="button"
                  className="v3-glass-btn"
                  onClick={() => {
                    onUnlockAudio();
                    onCycleWeather();
                  }}
                  title="切换窗外天气（晴 / 细雨 / 雷雨）"
                >
                  {weather === 'clear' ? (
                    <Sun size={14} />
                  ) : weather === 'rain' ? (
                    <CloudRain size={14} />
                  ) : (
                    <CloudLightning size={14} />
                  )}
                  <span className="v3-hide-sm">{weatherLabel}</span>
                </button>

                <button
                  type="button"
                  className={`v3-glass-btn ${music ? 'is-playing' : ''}`}
                  onClick={() => {
                    onUnlockAudio();
                    onOpenMixer();
                  }}
                  title="黑胶唱片与窗外雨声调音台"
                >
                  <Disc3 size={14} className={music ? 'v3-spin-slow' : undefined} />
                  <span className="v3-hide-sm">{music ? '调音台' : '音乐'}</span>
                </button>

                <button
                  type="button"
                  className="v3-glass-btn"
                  onClick={() => {
                    onUnlockAudio();
                    onOpenCommand();
                  }}
                  title="打开全局命令面板（Ctrl/Cmd + K）"
                >
                  <Command size={14} />
                  <kbd className="v3-kbd">K</kbd>
                </button>

                <button
                  type="button"
                  className="v3-glass-btn"
                  onClick={scrollToWindow}
                  title="回到窗外重温拉帘进屋"
                >
                  <RotateCcw size={14} />
                </button>
              </>
            )}
          </div>
        </header>

        {/* 核心 2.5D WebGL 立体舞台 */}
        <div className={`v3-stage-centerer ${introAssetsReady ? 'is-ready' : 'is-intro-loading'}`}>
          <div ref={cameraFocusRef} className="v3-camera-focus-wrap">
            <div ref={panWrapRef} className="v3-pan-wrap">
              <div ref={roomScaleRef} className="v3-room-canvas-box">
                {/* GPU 2.5D 深度视差 + 窗外真实动态天空与雨滴折射 + 多光源 + 萨摩耶清醒过渡 */}
                <RoomWebGLCanvas
                  phase={phase}
                  weather={weather}
                  lights={lights}
                  samoyedAwake={samoyedAwake}
                  pointerRef={pointerRef}
                  audioEnergyRef={audioEnergyRef}
                  lightningTrigger={lightningTrigger}
                  active={inRoom && !hiddenByDesk}
                  deferSecondary={!introAssetsReady && !inRoom && !skipIntroInitially}
                />

                {/* 斜角透视匹配：显示器微屏实时时间 + 音频频谱 */}
                <div className={`v3-live-screen is-${phase}`} aria-hidden="true">
                  <div className="v3-ls-top">
                    <span className="v3-ls-dot" />
                    <span className="v3-ls-clock">{clockText}</span>
                  </div>
                  <div className="v3-ls-eq">
                    {eqBars.map((v, idx) => (
                      <span
                        key={idx}
                        style={{
                          transform: `scaleY(${Math.max(0.18, music ? v : 0.22 + (idx % 2) * 0.14).toFixed(2)})`,
                        }}
                      />
                    ))}
                  </div>
                </div>

                {/* 黑胶唱机：精准落于 (410..505, 445..476) 的匀速转盘高光 + 实时摆动唱臂 + 飘浮音符 */}
                <svg
                  className="v3-turntable-overlay"
                  viewBox="0 0 1344 756"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <g className={`v3-vinyl-disc-g ${music ? 'is-spinning' : ''}`}>
                    <ellipse
                      cx="458"
                      cy="461"
                      rx="36"
                      ry="11"
                      fill="none"
                      stroke="rgba(255, 224, 174, 0.34)"
                      strokeWidth="1.6"
                      strokeDasharray="16 28 8 34"
                    />
                    <ellipse
                      cx="458"
                      cy="461"
                      rx="22"
                      ry="6.6"
                      fill="none"
                      stroke="rgba(255, 210, 150, 0.26)"
                      strokeWidth="1.2"
                      strokeDasharray="10 22"
                    />
                  </g>
                  {/* 摆动金属唱臂（以枢轴 (497, 456) 为圆心旋转落针） */}
                  <g className={`v3-tonearm-g ${music ? 'is-engaged' : ''}`}>
                    <circle cx="497" cy="456" r="3.6" fill="#d9b27a" stroke="#3a2514" strokeWidth="1" />
                    <path
                      d="M497 456 L475 466 L465 465"
                      fill="none"
                      stroke="#e8c896"
                      strokeWidth="2.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    <rect x="460" y="463" width="6.5" height="3.6" rx="1" fill="#2d2018" stroke="#f0c784" strokeWidth="0.7" />
                  </g>
                </svg>

                {music && inRoom && (
                  <div className="v3-vinyl-notes" style={{ left: '34.2%', top: '56.5%' }} aria-hidden="true">
                    <span className="v3-note n1">♪</span>
                    <span className="v3-note n2">♫</span>
                    <span className="v3-note n3">♪</span>
                  </div>
                )}

                {/* 咖啡机三段式活态动画（豆仓研磨震动 + 琥珀浓缩滴落液流 + 热气升腾） */}
                <div
                  className={`v3-coffee-rig stage-${coffeeStage}`}
                  aria-hidden="true"
                >
                  {/* 豆仓微震光圈 */}
                  {coffeeStage === 'grinding' && <div className="v3-coffee-grind-ring" />}
                  {/* 萃取琥珀液流（精准对齐粉碗口 (1061,472) 到小杯口 (1061,488)） */}
                  {coffeeStage === 'brewing' && <div className="v3-coffee-stream" />}
                  {/* 咖啡杯持续微热气 + 萃取完成浓郁爆发 */}
                  <div className={`v3-coffee-steam ${coffeeStage === 'brewing' || coffeeStage === 'ready' ? 'is-burst' : ''}`}>
                    <span className="v3-wisp w1" />
                    <span className="v3-wisp w2" />
                    <span className="v3-wisp w3" />
                  </div>
                </div>

                {/* 萨摩耶小爱心 & 抛出的玩具小球动画 */}
                {samoyedHearts.map((batchId) => (
                  <div key={batchId} className="v3-samoyed-hearts" style={{ left: '25.5%', top: '75.5%' }} aria-hidden="true">
                    <span className="v3-heart h1">♥</span>
                    <span className="v3-heart h2">♥</span>
                    <span className="v3-heart h3">♥</span>
                  </div>
                ))}
                {ballTossing && <div className="v3-flying-ball" aria-hidden="true" />}

                {/* 精准 SVG 多边形轮廓交互层（告别满屏圆点，悬停亮起手绘柔光描边） */}
                <svg
                  className={`v3-hotspot-svg ${inRoom ? 'is-active' : ''}`}
                  viewBox="0 0 1344 756"
                  preserveAspectRatio="none"
                  role="group"
                  aria-label="房间交互物品"
                  aria-hidden={!inRoom}
                >
                  <defs>
                    <filter id="v3-room-glow" x="-18%" y="-18%" width="136%" height="136%">
                      <feGaussianBlur stdDeviation="4.5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  {ROOM_HOTSPOTS.map((spot) => {
                    const isHover = hoveredId === spot.id;
                    return (
                      <g
                        key={spot.id}
                        className={`v3-poly-group kind-${spot.kind} ${isHover ? 'is-hovered' : ''} ${
                          showHints ? 'is-hinted' : ''
                        }`}
                        role="button"
                        tabIndex={inRoom ? 0 : -1}
                        aria-label={`${spot.label}：${spot.sublabel}`}
                        onMouseEnter={() => {
                          setHoveredId(spot.id);
                          if (inRoom) onSfx('uiTick');
                        }}
                        onMouseLeave={() => setHoveredId((prev) => (prev === spot.id ? null : prev))}
                        onFocus={() => setHoveredId(spot.id)}
                        onBlur={() => setHoveredId((prev) => (prev === spot.id ? null : prev))}
                        onClick={() => handleHotspotClick(spot)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleHotspotClick(spot);
                          }
                        }}
                      >
                        {spot.polygons.map((pts, idx) => (
                          <polygon
                            key={idx}
                            points={pts}
                            className="v3-poly-shape"
                            filter={isHover ? 'url(#v3-room-glow)' : undefined}
                          />
                        ))}
                      </g>
                    );
                  })}
                </svg>

                {/* 仅在悬停或开启「探索指引」时出现的细腻文字标签 */}
                <div className="v3-labels-layer" aria-hidden="true">
                  {ROOM_HOTSPOTS.map((spot) => {
                    const isHover = hoveredId === spot.id;
                    if (!inRoom || (!isHover && !showHints)) return null;
                    // 指引模式下只标核心物品，保持画面整洁
                    if (!isHover && showHints && (spot.id === 'ball' || spot.id === 'floorLamp')) {
                      return null;
                    }
                    return (
                      <div
                        key={spot.id}
                        className={`v3-spot-tag ${isHover ? 'is-hovered' : 'is-hint'} kind-${spot.kind}`}
                        style={{
                          left: `${(spot.anchor.x / 1344) * 100}%`,
                          top: `${(spot.anchor.y / 756) * 100}%`,
                        }}
                      >
                        <span className="v3-spot-tag-title">{spot.label}</span>
                        {isHover && <span className="v3-spot-tag-sub">{spot.sublabel}</span>}
                      </div>
                    );
                  })}
                </div>

                {/* 活态互动轻气泡 */}
                <div className="v3-bubbles-layer" aria-live="polite">
                  {bubbles.map((b) => (
                    <div
                      key={b.id}
                      className={`v3-egg-bubble variant-${b.variant}`}
                      style={{ left: `${b.x}%`, top: `${b.y}%` }}
                    >
                      {b.text}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 真·手绘虚化前景绿植层（左上/右上垂藤 + 右下龟背竹，开场完成后再挂入避免与窗框抢带宽） */}
            {(introAssetsReady || inRoom) && (
              <div
                ref={fgFoliageRef}
                className={`v3-fg-foliage ${inRoom && !activePanel ? 'is-visible' : ''} is-${phase}`}
                aria-hidden="true"
              >
                <img
                  src={getV3AssetUrl('foliage-left.webp', assetTier)}
                  onError={createV3ImgFallbackHandler('foliage-left.webp')}
                  alt=""
                  className="v3-fg-vine-left"
                  decoding="async"
                  draggable={false}
                />
                <img
                  src={getV3AssetUrl('foliage-right.webp', assetTier)}
                  onError={createV3ImgFallbackHandler('foliage-right.webp')}
                  alt=""
                  className="v3-fg-vine-right"
                  decoding="async"
                  draggable={false}
                />
                <img
                  src={getV3AssetUrl('foliage-monstera.webp', assetTier)}
                  onError={createV3ImgFallbackHandler('foliage-monstera.webp')}
                  alt=""
                  className="v3-fg-monstera"
                  decoding="async"
                  fetchPriority="low"
                  draggable={false}
                />
              </div>
            )}
          </div>

          {/* 室内空气微光浮尘（纯室内尘埃，零穿帮） */}
          <DustOverlay phase={phase} active={inRoom && !hiddenByDesk} />

          {/* 开场穿窗前景层：木窗框 + 可滚轮也可直接手拽拉开的手绘亚麻窗帘（右帘镜像复用左帘，省 150KB 且严格同步就绪） */}
          <div
            ref={windowLayerRef}
            className={`v3-window-foreground ${draggingCurtain ? 'is-dragging' : ''}`}
            style={{ pointerEvents: scrollProgress > 0.76 ? 'none' : 'auto' }}
            onPointerDown={handleCurtainPointerDown}
            onPointerMove={handleCurtainPointerMove}
            onPointerUp={handleCurtainPointerUp}
            onPointerCancel={handleCurtainPointerUp}
            aria-hidden={inRoom}
          >
            <div className="v3-window-rig-box">
              <div className="v3-curtain-clip-box">
                <div ref={slitGlowRef} className="v3-slit-warm-glow" />
                <img
                  ref={leftCurtainRef}
                  src={getV3AssetUrl('curtain-left.webp', assetTier)}
                  onError={createV3ImgFallbackHandler('curtain-left.webp')}
                  alt=""
                  className="v3-curtain-panel v3-curtain-left"
                  fetchPriority="high"
                  decoding="async"
                  draggable={false}
                />
                <div ref={rightCurtainRef} className="v3-curtain-panel v3-curtain-right">
                  <img
                    src={getV3AssetUrl('curtain-left.webp', assetTier)}
                    onError={createV3ImgFallbackHandler('curtain-left.webp')}
                    alt=""
                    className="v3-curtain-mirror-img"
                    fetchPriority="high"
                    decoding="async"
                    draggable={false}
                  />
                </div>
              </div>
              <img
                src={getV3AssetUrl('window-frame.webp', assetTier)}
                onError={createV3ImgFallbackHandler('window-frame.webp')}
                alt=""
                className="v3-window-frame-img"
                fetchPriority="high"
                decoding="async"
                draggable={false}
              />
            </div>
          </div>

          {/* 开场最外层夜色树影 */}
          <div ref={outerFoliageRef} className="v3-outer-foliage" aria-hidden="true">
            <img
              src={getV3AssetUrl('foliage-left.webp', assetTier)}
              onError={createV3ImgFallbackHandler('foliage-left.webp')}
              alt=""
              className="v3-outer-vine-l"
              draggable={false}
            />
            <img
              src={getV3AssetUrl('foliage-right.webp', assetTier)}
              onError={createV3ImgFallbackHandler('foliage-right.webp')}
              alt=""
              className="v3-outer-vine-r"
              draggable={false}
            />
          </div>
        </div>

        {/* 开场标语与拖拽/滚动双指引 */}
        <div ref={introHudRef} className="v3-intro-hud">
          <div className="v3-intro-top">
            <span className="v3-intro-kicker">LIVING STUDY · EDITION III</span>
            <h1 className="v3-intro-headline">拉开窗帘，走进这间活着的书房</h1>
          </div>

          <div className="v3-intro-bottom">
            <p className="v3-intro-sub">
              {PROFILE_DATA.owner.title} · 向下滚动或按住画面向两侧拉开窗帘
            </p>
            <div className="v3-intro-cues">
              <button type="button" className="v3-scroll-cue" onClick={scrollToRoom}>
                <Hand size={14} />
                <span>拖拽窗帘 · 或向下滚动进入</span>
                <ChevronDown size={15} className="v3-bounce-y" />
              </button>
            </div>
          </div>
        </div>

        {/* 底部精简悬浮坞 */}
        <footer className={`v3-room-dock ${inRoom && !activePanel && !hiddenByDesk ? 'is-visible' : ''}`}>
          <div className="v3-dock-hint">
            <Sparkles size={13} />
            <span>
              {hoveredSpot
                ? `${hoveredSpot.label} · ${hoveredSpot.sublabel}`
                : `移动鼠标探索物品轮廓 · ← → 环视房间 · 按 H 显示指引 · 咖啡角已萃取 ${coffeeCount} 杯`}
            </span>
          </div>

          <div className="v3-dock-pill">
            <nav className="v3-dock-links" aria-label="房间快速导航">
              {DOCK_ITEMS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`v3-dock-btn ${activePanel === item.key ? 'is-active' : ''}`}
                  onClick={() => {
                    onUnlockAudio();
                    onOpenPanel(item.key);
                  }}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <span className="v3-dock-div" aria-hidden="true" />

            <button
              type="button"
              className={`v3-dock-icon-btn ${showHints ? 'is-active' : ''}`}
              onClick={onToggleHints}
              title={showHints ? '隐藏探索指引（快捷键 H）' : '显示可互动位置指引（快捷键 H）'}
              aria-label="切换探索指引"
            >
              {showHints ? <Eye size={15} /> : <EyeOff size={15} />}
            </button>
          </div>
        </footer>

        {/* 右侧极细滚动推进进度条 */}
        {!inRoom && (
          <div className="v3-progress-rail" aria-hidden="true">
            <div
              className="v3-progress-fill"
              style={{ height: `${Math.min(100, Math.round(scrollProgress * 100))}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
