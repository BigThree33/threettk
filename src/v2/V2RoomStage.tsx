import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ChevronDown,
  Clock,
  Disc3,
  Eye,
  EyeOff,
  FastForward,
  Layers,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  PROFILE_DATA,
  type DrawerKey,
  type EggKey,
  type TimeMode,
} from '../data/profile';
import { lofiAudio } from '../utils/lofiAudio';
import { V2AtmosphereCanvas } from './V2AtmosphereCanvas';
import {
  V2_ROOM_HOTSPOTS,
  computeSafeHotspotRadii,
  type V2HotspotConfig,
} from './v2Hotspots';

gsap.registerPlugin(ScrollTrigger);

interface FloatingBubble {
  id: number;
  x: number;
  y: number;
  text: string;
  variant: 'samoyed' | 'coffee' | 'lamp' | 'vinyl' | 'zzz';
}

interface V2RoomStageProps {
  mode: TimeMode;
  onToggleMode: () => void;
  activeDrawer: DrawerKey | null;
  onOpenDrawer: (key: DrawerKey) => void;
  onSwitchToV1?: () => void;
}

const DOCK_ITEMS: { key: DrawerKey; label: string }[] = [
  { key: 'projects', label: '项目' },
  { key: 'about', label: '关于我' },
  { key: 'skills', label: '技术栈' },
  { key: 'awards', label: '获奖' },
  { key: 'resume', label: '简历' },
  { key: 'contact', label: '联系' },
];

function formatNowClock(): string {
  const now = new Date();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

function getInitialCanvasSize(): { width: number; height: number } {
  if (typeof window === 'undefined') {
    return { width: 1440, height: 810 };
  }
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return {
    width: Math.max(vw, vh * (16 / 9)),
    height: Math.max(vh, vw * (9 / 16)),
  };
}

export function V2RoomStage({
  mode,
  onToggleMode,
  activeDrawer,
  onOpenDrawer,
  onSwitchToV1,
}: V2RoomStageProps) {
  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const outerFoliageRef = useRef<HTMLDivElement | null>(null);
  const windowLayerRef = useRef<HTMLDivElement | null>(null);
  const leftCurtainRef = useRef<HTMLImageElement | null>(null);
  const rightCurtainRef = useRef<HTMLImageElement | null>(null);
  const slitGlowRef = useRef<HTMLDivElement | null>(null);
  const roomScaleRef = useRef<HTMLDivElement | null>(null);
  const introHudRef = useRef<HTMLDivElement | null>(null);

  // 3 层室内立体纵深视差节点
  const midgroundParallaxRef = useRef<HTMLDivElement | null>(null);
  const foregroundPlantsRef = useRef<HTMLDivElement | null>(null);
  const cameraFocusRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [inRoom, setInRoom] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [coffeeBurst, setCoffeeBurst] = useState(false);
  const [samoyedHearts, setSamoyedHearts] = useState<number[]>([]);
  const [bubbles, setBubbles] = useState<FloatingBubble[]>([]);
  const [clockText, setClockText] = useState<string>(formatNowClock);
  const [canvasSize, setCanvasSize] = useState<{ width: number; height: number }>(
    getInitialCanvasSize,
  );

  const bubbleIdRef = useRef(0);
  const samoyedIdxRef = useRef(0);
  const coffeeTimerRef = useRef<number | null>(null);

  const spawnBubble = useCallback(
    (x: number, y: number, text: string, variant: FloatingBubble['variant']) => {
      const id = ++bubbleIdRef.current;
      setBubbles((prev) => [...prev.slice(-4), { id, x, y, text, variant }]);
      window.setTimeout(() => {
        setBubbles((prev) => prev.filter((b) => b.id !== id));
      }, 2400);
    },
    [],
  );

  // 监听 16:9 房间画布实际像素尺寸，动态计算互不冲突的圆形热区半径
  useEffect(() => {
    const el = roomScaleRef.current;
    if (!el) return;

    const updateSize = () => {
      const width = el.offsetWidth;
      const height = el.offsetHeight;
      if (width > 0 && height > 0) {
        setCanvasSize((prev) =>
          Math.abs(prev.width - width) < 1 && Math.abs(prev.height - height) < 1
            ? prev
            : { width, height },
        );
      }
    };

    updateSize();

    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(updateSize);
      observer.observe(el);
      return () => observer.disconnect();
    }

    window.addEventListener('resize', updateSize);
    return () => window.removeEventListener('resize', updateSize);
  }, []);

  // 房间真实时钟同步
  useEffect(() => {
    const timer = window.setInterval(() => {
      setClockText(formatNowClock());
    }, 15000);
    return () => window.clearInterval(timer);
  }, []);

  // 萨摩耶偶尔打盹 zZ 活人感微气泡
  useEffect(() => {
    if (!inRoom || activeDrawer) return;
    const id = window.setInterval(() => {
      spawnBubble(26.2, 74.5, 'zZ…', 'zzz');
    }, 11500);
    return () => window.clearInterval(id);
  }, [inRoom, activeDrawer, spawnBubble]);

  // Lenis + GSAP ScrollTrigger 多图层穿窗推进
  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.15,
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
          scrub: 0.72,
          onUpdate: (self) => {
            setScrollProgress(self.progress);
            setInRoom(self.progress >= 0.9);
          },
        },
      });

      // 开场诗意标语：随窗帘刚掀开便优雅退场，把舞台留给暖光画面
      tl.to(
        introHudRef.current,
        { opacity: 0, y: -24, duration: 0.22, ease: 'power2.out' },
        0,
      );

      // 缝隙暖光辉光：随着窗帘拉开自然消融进室内真实暖光
      tl.fromTo(
        slitGlowRef.current,
        { opacity: 0.9, scaleX: 1 },
        { opacity: 0, scaleX: 2.2, duration: 0.34, ease: 'power1.out' },
        0.04,
      );

      // 第一幕（0% -> 44%）：左右手绘亚麻窗帘从「仅露一条缝」优雅向两侧拉开并自然收褶
      tl.fromTo(
        leftCurtainRef.current,
        { xPercent: -17, scaleX: 1, skewX: 0 },
        { xPercent: -82, scaleX: 0.62, duration: 0.44, ease: 'power2.inOut' },
        0,
      );
      tl.to(
        leftCurtainRef.current,
        { skewX: 2.2, duration: 0.2, ease: 'sine.out' },
        0.02,
      );
      tl.to(
        leftCurtainRef.current,
        { skewX: 0, duration: 0.22, ease: 'sine.inOut' },
        0.22,
      );

      tl.fromTo(
        rightCurtainRef.current,
        { xPercent: 17, scaleX: 1, skewX: 0 },
        { xPercent: 82, scaleX: 0.62, duration: 0.44, ease: 'power2.inOut' },
        0,
      );
      tl.to(
        rightCurtainRef.current,
        { skewX: -2.2, duration: 0.2, ease: 'sine.out' },
        0.02,
      );
      tl.to(
        rightCurtainRef.current,
        { skewX: 0, duration: 0.22, ease: 'sine.inOut' },
        0.22,
      );

      // 最外层夜色树影：前半段轻缓前倾，随后加速向四周退散拉出浅景深
      tl.fromTo(
        outerFoliageRef.current,
        { scale: 1, opacity: 0.92 },
        { scale: 1.09, opacity: 0.88, duration: 0.26, ease: 'power1.out' },
        0,
      );
      tl.to(
        outerFoliageRef.current,
        { scale: 3.05, opacity: 0, duration: 0.44, ease: 'power2.in' },
        0.26,
      );

      // 第二幕（黄金重叠交接）：
      // 0% -> 30% 墙面与木窗框极克制前倾靠近（scale 1 -> 1.11），不抢窗帘拉开的焦点
      // 30% -> 88% 当窗帘拉开至 ~70% 时，窗框无缝接力加速放大穿入房间（scale 1.11 -> 3.45）
      tl.fromTo(
        windowLayerRef.current,
        { scale: 1.01, opacity: 1 },
        { scale: 1.11, duration: 0.3, ease: 'power1.out' },
        0,
      );
      tl.to(
        windowLayerRef.current,
        { scale: 3.45, duration: 0.58, ease: 'power2.inOut' },
        0.3,
      );
      tl.to(
        windowLayerRef.current,
        { opacity: 0, duration: 0.2, ease: 'power1.out' },
        0.72,
      );

      // 室内斜角书房主体：伴随掀帘由暗转亮、伴随穿窗平滑推至 100% 完整定格
      tl.fromTo(
        roomScaleRef.current,
        { scale: 0.84, filter: 'brightness(0.78)' },
        { scale: 0.9, filter: 'brightness(0.95)', duration: 0.42, ease: 'power1.out' },
        0,
      );
      tl.to(
        roomScaleRef.current,
        { scale: 1, filter: 'brightness(1)', duration: 0.52, ease: 'power2.out' },
        0.42,
      );
    }, scrollTrackRef);

    return () => {
      ctx.revert();
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // 打开抽屉时锁定外层滚动 + 触发电影级「镜头推近聚焦到被点击的物品」
  useEffect(() => {
    const lenis = lenisRef.current;
    const cam = cameraFocusRef.current;

    if (activeDrawer) {
      lenis?.stop();
      document.body.style.overflow = 'hidden';

      const targetSpot = V2_ROOM_HOTSPOTS.find((h) => h.id === activeDrawer);
      if (cam && targetSpot?.focus) {
        gsap.to(cam, {
          scale: targetSpot.focus.scale,
          xPercent: targetSpot.focus.tx,
          yPercent: targetSpot.focus.ty,
          duration: 0.78,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }
    } else {
      lenis?.start();
      document.body.style.overflow = '';

      if (cam) {
        gsap.to(cam, {
          scale: 1,
          xPercent: 0,
          yPercent: 0,
          duration: 0.68,
          ease: 'power3.out',
          overwrite: 'auto',
        });
      }
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [activeDrawer]);

  // 卸载清理
  useEffect(() => {
    return () => {
      lofiAudio.stop();
      if (coffeeTimerRef.current) window.clearTimeout(coffeeTimerRef.current);
    };
  }, []);

  // 室内真·多平面 2.5D 立体纵深视差（中景 1.0x，近景垂藤与绿植 2.3x 强错速）
  useEffect(() => {
    const mid = midgroundParallaxRef.current;
    const fg = foregroundPlantsRef.current;
    if (!mid || !fg) return;

    if (!inRoom || activeDrawer) {
      gsap.to([mid, fg], { x: 0, y: 0, duration: 0.65, ease: 'power2.out' });
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;

      gsap.to(mid, {
        x: -nx * 16,
        y: -ny * 10,
        duration: 0.75,
        ease: 'power2.out',
        overwrite: 'auto',
      });

      gsap.to(fg, {
        x: -nx * 38,
        y: -ny * 22,
        duration: 0.65,
        ease: 'power2.out',
        overwrite: 'auto',
      });
    };

    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [inRoom, activeDrawer]);

  const scrollToRoom = () => {
    const maxScroll =
      document.documentElement.scrollHeight - window.innerHeight;
    if (lenisRef.current) {
      lenisRef.current.scrollTo(maxScroll, { duration: 1.35 });
    } else {
      window.scrollTo({ top: maxScroll, behavior: 'smooth' });
    }
  };

  const scrollToWindow = () => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { duration: 1.25 });
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleToggleMusic = useCallback(
    (anchorX = 34.4, anchorY = 53.5) => {
      const nowPlaying = lofiAudio.toggle();
      setMusicPlaying(nowPlaying);
      spawnBubble(
        anchorX,
        anchorY,
        nowPlaying ? '♪ 雨夜黑胶 Lo-fi 播放中' : '⏸ 唱针已轻轻抬起',
        'vinyl',
      );
    },
    [spawnBubble],
  );

  const handleEggClick = (spot: V2HotspotConfig) => {
    const id = spot.id as EggKey;

    if (id === 'lamp') {
      const nextMode: TimeMode = mode === 'night' ? 'day' : 'night';
      onToggleMode();
      spawnBubble(
        spot.x,
        spot.y - 10,
        nextMode === 'day' ? '☀ 切换至清晨暖阳' : '🌙 回到雨夜暖灯',
        'lamp',
      );
      return;
    }

    if (id === 'samoyed') {
      const list = PROFILE_DATA.easterEggs.samoyedMessages;
      const msg = list[samoyedIdxRef.current % list.length];
      samoyedIdxRef.current += 1;
      spawnBubble(spot.x + 2, spot.y - 12, msg, 'samoyed');

      const heartBatch = Date.now();
      setSamoyedHearts((prev) => [...prev.slice(-3), heartBatch]);
      window.setTimeout(() => {
        setSamoyedHearts((prev) => prev.filter((item) => item !== heartBatch));
      }, 1500);
      return;
    }

    if (id === 'coffee') {
      spawnBubble(
        spot.x,
        spot.y - 12,
        PROFILE_DATA.easterEggs.coffeeMessage,
        'coffee',
      );
      setCoffeeBurst(true);
      if (coffeeTimerRef.current) window.clearTimeout(coffeeTimerRef.current);
      coffeeTimerRef.current = window.setTimeout(() => {
        setCoffeeBurst(false);
      }, 2800);
      return;
    }

    if (id === 'vinyl') {
      handleToggleMusic(spot.x, spot.y - 9);
    }
  };

  const handleHotspotClick = (spot: V2HotspotConfig) => {
    if (!inRoom) {
      scrollToRoom();
      return;
    }
    if (spot.kind === 'drawer') {
      onOpenDrawer(spot.id as DrawerKey);
    } else {
      handleEggClick(spot);
    }
  };

  const hoveredSpot = useMemo(
    () => V2_ROOM_HOTSPOTS.find((h) => h.id === hoveredId) ?? null,
    [hoveredId],
  );

  const hotspotRadii = useMemo(
    () => computeSafeHotspotRadii(V2_ROOM_HOTSPOTS, canvasSize.width, canvasSize.height),
    [canvasSize.width, canvasSize.height],
  );

  return (
    <div ref={scrollTrackRef} className="v2-scroll-track">
      <div className={`v2-viewport-stage ${mode === 'day' ? 'is-day' : 'is-night'}`}>
        {/* 顶栏状态与控制区 */}
        <header className="v2-top-bar">
          <div className="v2-brand-pill">
            <span className={`v2-brand-dot ${mode}`} />
            <span className="v2-brand-name">{PROFILE_DATA.owner.name}</span>
            <span className="v2-brand-badge">V2</span>
            <span className="v2-brand-sep">·</span>
            <span className="v2-clock-chip">
              <Clock size={12} />
              <span>{clockText}</span>
            </span>
            <span className="v2-brand-sub">
              {inRoom
                ? mode === 'night'
                  ? '雨夜暖灯'
                  : '清晨暖阳'
                : '窗外 · 准备入室'}
            </span>
          </div>

          <div className="v2-top-actions">
            {onSwitchToV1 && (
              <button
                type="button"
                className="v2-glass-btn"
                onClick={onSwitchToV1}
                title="切换查看第一版（V1 归档）"
              >
                <Layers size={14} />
                <span className="v2-hide-sm">V1 归档</span>
              </button>
            )}

            {!inRoom ? (
              <button
                type="button"
                className="v2-glass-btn is-accent"
                onClick={scrollToRoom}
              >
                <FastForward size={15} />
                <span>跳过开场 · 直达房间</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="v2-glass-btn"
                  onClick={() => {
                    const nextMode: TimeMode = mode === 'night' ? 'day' : 'night';
                    onToggleMode();
                    spawnBubble(
                      45.2,
                      39,
                      nextMode === 'day' ? '☀ 清晨阳光已洒入' : '🌙 台灯已重新点亮',
                      'lamp',
                    );
                  }}
                  title="切换昼夜光影（也可直接点击黄铜台灯）"
                >
                  {mode === 'night' ? <Sun size={15} /> : <Moon size={15} />}
                  <span className="v2-hide-sm">
                    {mode === 'night' ? '切换清晨' : '回到雨夜'}
                  </span>
                </button>
                <button
                  type="button"
                  className={`v2-glass-btn ${musicPlaying ? 'is-playing' : ''}`}
                  onClick={() => handleToggleMusic()}
                  title="黑胶 Lo-fi 氛围音乐"
                >
                  <Disc3
                    size={15}
                    className={musicPlaying ? 'v2-spin-slow' : undefined}
                  />
                  <span className="v2-hide-sm">
                    {musicPlaying ? '黑胶播放中' : '黑胶音乐'}
                  </span>
                </button>
                <button
                  type="button"
                  className="v2-glass-btn"
                  onClick={scrollToWindow}
                  title="回到窗外重温穿窗进入动画"
                >
                  <RotateCcw size={14} />
                  <span className="v2-hide-sm">回到窗外</span>
                </button>
              </>
            )}
          </div>
        </header>

        {/* 多平面 16:9 精准锁定立体舞台 */}
        <div className="v2-stage-centerer">
          <div ref={cameraFocusRef} className="v2-camera-focus-wrap">
            <div ref={midgroundParallaxRef} className="v2-midground-parallax">
              <div ref={roomScaleRef} className="v2-room-canvas-box">
                {/* 底层：3/4 斜角转角书房 · 雨夜暖灯版 */}
                <img
                  src="/assets/v2/room-night.webp"
                  alt="3/4 斜角立体温暖厚涂书房（雨夜暖灯）"
                  className="v2-room-img"
                  draggable={false}
                />
                {/* 叠层：100% 像素对齐的清晨暖阳版 */}
                <img
                  src="/assets/v2/room-day.webp"
                  alt="3/4 斜角立体温暖厚涂书房（清晨暖阳）"
                  className={`v2-room-img v2-room-day ${mode === 'day' ? 'is-visible' : ''}`}
                  draggable={false}
                />

                {/* 活人感 1：夜间黄铜台灯呼吸光晕 + 床头串灯微闪 */}
                <div
                  className={`v2-lamp-aura ${mode === 'night' ? 'is-on' : ''}`}
                  aria-hidden="true"
                />
                <div
                  className={`v2-fairy-aura ${mode === 'night' ? 'is-on' : ''}`}
                  aria-hidden="true"
                />

                {/* 活人感 2：精准贴合显示器斜角透视的实时微屏幕 HUD */}
                <div
                  className={`v2-live-screen ${mode === 'day' ? 'is-day' : ''}`}
                  aria-hidden="true"
                >
                  <div className="v2-screen-status">
                    <span className="v2-screen-dot" />
                    <span className="v2-screen-clock">{clockText}</span>
                  </div>
                  <div className="v2-screen-bars">
                    <span
                      className={`v2-eq-bar ${musicPlaying ? 'is-music' : ''}`}
                    />
                    <span
                      className={`v2-eq-bar ${musicPlaying ? 'is-music' : ''}`}
                    />
                    <span
                      className={`v2-eq-bar ${musicPlaying ? 'is-music' : ''}`}
                    />
                    <span
                      className={`v2-eq-bar ${musicPlaying ? 'is-music' : ''}`}
                    />
                  </div>
                </div>

                {/* 活人感 3：床头黑胶唱片匀速旋转高光与飘浮音符 */}
                <div
                  className={`v2-vinyl-platter ${musicPlaying ? 'is-spinning' : ''}`}
                  aria-hidden="true"
                />
                {musicPlaying && inRoom && (
                  <div
                    className="v2-vinyl-notes"
                    style={{ left: '34.4%', top: '55%' }}
                    aria-hidden="true"
                  >
                    <span className="v2-note n1">♪</span>
                    <span className="v2-note n2">♫</span>
                    <span className="v2-note n3">♪</span>
                  </div>
                )}

                {/* 活人感 4：咖啡杯平时持续微弱袅袅热气 + 点击咖啡机爆发浓郁热气 */}
                <div
                  className={`v2-coffee-steam ${coffeeBurst ? 'is-burst' : ''}`}
                  style={{ left: '84.2%', top: '61.5%' }}
                  aria-hidden="true"
                >
                  <span className="v2-wisp w1" />
                  <span className="v2-wisp w2" />
                  <span className="v2-wisp w3" />
                </div>

                {/* 活人感 5：萨摩耶轻柔呼吸微光 + 点击飘起小爱心 */}
                <div className="v2-samoyed-breath" aria-hidden="true" />
                {samoyedHearts.map((batchId) => (
                  <div
                    key={batchId}
                    className="v2-samoyed-hearts"
                    style={{ left: '26%', top: '76%' }}
                    aria-hidden="true"
                  >
                    <span className="v2-heart h1">♥</span>
                    <span className="v2-heart h2">♥</span>
                    <span className="v2-heart h3">♥</span>
                  </div>
                ))}

                {/* 10 个精准交互热区 */}
                <div
                  className={`v2-hotspots-layer ${inRoom ? 'is-active' : ''}`}
                  aria-hidden={!inRoom}
                >
                  {V2_ROOM_HOTSPOTS.map((spot) => {
                    const isHovered = hoveredId === spot.id;
                    const isEgg = spot.kind === 'egg';
                    const radius = hotspotRadii[spot.id] ?? spot.hitRadius;
                    const diameter = radius * 2;
                    return (
                      <button
                        key={spot.id}
                        type="button"
                        className={`v2-hotspot ${isEgg ? 'is-egg' : 'is-drawer'} ${
                          isHovered ? 'is-hovered' : ''
                        } ${!showHotspots ? 'is-subtle' : ''}`}
                        style={{
                          left: `${spot.x}%`,
                          top: `${spot.y}%`,
                          width: `${diameter}px`,
                          height: `${diameter}px`,
                        }}
                        onClick={() => handleHotspotClick(spot)}
                        onMouseEnter={() => setHoveredId(spot.id)}
                        onMouseLeave={() =>
                          setHoveredId((prev) => (prev === spot.id ? null : prev))
                        }
                        aria-label={`${spot.label}：${spot.tooltipDesc}`}
                      >
                        <span className="v2-beacon">
                          <span className="v2-beacon-ring" />
                          <span className="v2-beacon-core" />
                        </span>
                        <span className="v2-tooltip">
                          <span className="v2-tip-title">{spot.label}</span>
                          <span className="v2-tip-sub">{spot.tooltipDesc}</span>
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* 彩蛋与打盹轻气泡 */}
                <div className="v2-bubbles-layer" aria-live="polite">
                  {bubbles.map((b) => (
                    <div
                      key={b.id}
                      className={`v2-egg-bubble variant-${b.variant}`}
                      style={{ left: `${b.x}%`, top: `${b.y}%` }}
                    >
                      {b.text}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* 立体景深层 C：室内近景微虚化垂藤与叶影（2.3x 高速视差 + 轻柔微风摇曳） */}
            <div
              ref={foregroundPlantsRef}
              className={`v2-room-foreground-plants ${inRoom && !activeDrawer ? 'is-visible' : ''} ${
                mode === 'day' ? 'is-day' : ''
              }`}
              aria-hidden="true"
            >
              <svg
                viewBox="0 0 1600 900"
                preserveAspectRatio="xMidYMid slice"
                className="v2-fg-plants-svg"
              >
                {/* 顶部左中微晃绿萝垂藤（近景景深） */}
                <g className="v2-sway-slow" fill="#17241a" opacity="0.58">
                  <path
                    d="M210,-20 C216,38 202,88 214,132"
                    stroke="#17241a"
                    strokeWidth="4"
                    fill="none"
                  />
                  <ellipse cx="196" cy="48" rx="22" ry="11" transform="rotate(-28 196 48)" />
                  <ellipse cx="226" cy="78" rx="20" ry="10" transform="rotate(22 226 78)" />
                  <ellipse cx="204" cy="112" rx="18" ry="9" transform="rotate(-18 204 112)" />

                  <path
                    d="M275,-20 C268,26 282,62 272,96"
                    stroke="#17241a"
                    strokeWidth="3.5"
                    fill="none"
                  />
                  <ellipse cx="260" cy="36" rx="18" ry="9" transform="rotate(-24 260 36)" />
                  <ellipse cx="288" cy="68" rx="16" ry="8" transform="rotate(25 288 68)" />
                </g>

                {/* 左下与右下极边缘近景虚化龟背竹叶角（拉出强纵深包裹感） */}
                <g fill="#121c16" opacity="0.46">
                  <ellipse cx="-12" cy="870" rx="125" ry="52" transform="rotate(-28 -12 870)" />
                  <ellipse cx="48" cy="910" rx="95" ry="42" transform="rotate(-12 48 910)" />
                  <ellipse cx="1610" cy="878" rx="135" ry="56" transform="rotate(26 1610 878)" />
                  <ellipse cx="1540" cy="915" rx="96" ry="40" transform="rotate(10 1540 915)" />
                </g>
              </svg>
            </div>
          </div>

          {/* 远景与空气氛围画布：夜晚斜雨 + 光尘 / 清晨丁达尔体积光束 */}
          <V2AtmosphereCanvas mode={mode} active={inRoom} />

          {/* 开场穿窗前景层 2：木窗框 + 绿萝（上层）与独立可拉开手绘亚麻双窗帘（内槽层） */}
          <div
            ref={windowLayerRef}
            className="v2-window-foreground"
            style={{
              pointerEvents: scrollProgress > 0.78 ? 'none' : 'auto',
            }}
            aria-hidden="true"
          >
            <div className="v2-window-rig-box">
              {/* 窗洞裁切内槽：两片饱满手绘亚麻窗帘只在此内框内向两侧丝滑拉开 */}
              <div className="v2-curtain-clip-box">
                <div ref={slitGlowRef} className="v2-slit-warm-glow" />
                <img
                  ref={leftCurtainRef}
                  src="/assets/v2/curtain-left.webp"
                  alt=""
                  className="v2-curtain-panel v2-curtain-left"
                  draggable={false}
                />
                <img
                  ref={rightCurtainRef}
                  src="/assets/v2/curtain-right.webp"
                  alt=""
                  className="v2-curtain-panel v2-curtain-right"
                  draggable={false}
                />
              </div>

              {/* 上层外墙 + 手绘胡桃木窗框 + 绿萝垂藤 */}
              <img
                src="/assets/v2/window-frame.webp"
                alt=""
                className="v2-window-frame-img"
                draggable={false}
              />
            </div>
          </div>

          {/* 开场穿窗前景层 1：最外层雨夜树影剪影 */}
          <div
            ref={outerFoliageRef}
            className="v2-outer-foliage"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 1600 900"
              preserveAspectRatio="xMidYMid slice"
              className="v2-foliage-svg"
            >
              <g fill="#09101d" opacity="0.74">
                <path d="M-40,-30 L345,-30 C275,70 185,135 80,195 C30,225 -10,280 -40,340 Z" />
                <ellipse cx="210" cy="48" rx="95" ry="38" transform="rotate(-18 210 48)" />
                <ellipse cx="110" cy="135" rx="84" ry="34" transform="rotate(-32 110 135)" />
                <path d="M1640,-30 L1240,-30 C1330,72 1425,138 1525,210 C1575,245 1615,305 1640,360 Z" />
                <ellipse cx="1395" cy="52" rx="98" ry="36" transform="rotate(20 1395 52)" />
                <path d="M-40,930 L-40,610 C45,675 110,745 215,825 C270,868 330,905 395,930 Z" />
                <path d="M1640,930 L1640,600 C1545,675 1475,750 1365,830 C1310,870 1255,905 1190,930 Z" />
              </g>
            </svg>
          </div>
        </div>

        {/* 开场氛围标语与滚动指引 */}
        <div ref={introHudRef} className="v2-intro-hud">
          <div className="v2-intro-top">
            <span className="v2-intro-kicker">RAINY NIGHT STUDIO · EDITION II</span>
            <h1 className="v2-intro-headline">推开这扇窗，走进我的小房间</h1>
          </div>

          <div className="v2-intro-bottom">
            <p className="v2-intro-sub">
              {PROFILE_DATA.owner.title} · 向下滚动拉开窗帘，穿窗入室
            </p>
            <button
              type="button"
              className="v2-scroll-cue"
              onClick={scrollToRoom}
            >
              <span>滚动拉开窗帘进入</span>
              <ChevronDown size={16} className="v2-bounce-y" />
            </button>
          </div>
        </div>

        {/* 进入房间后的底部快捷悬浮导航坞 */}
        <footer className={`v2-room-dock ${inRoom && !activeDrawer ? 'is-visible' : ''}`}>
          <div className="v2-dock-hint">
            <Sparkles size={13} />
            <span>
              {hoveredSpot
                ? `${hoveredSpot.label} · ${hoveredSpot.hint}`
                : '点击房间里的高光点展开介绍 · 也可以点一点氛围彩蛋'}
            </span>
          </div>

          <div className="v2-dock-pill">
            <nav className="v2-dock-links" aria-label="房间快速导航">
              {DOCK_ITEMS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`v2-dock-btn ${activeDrawer === item.key ? 'is-active' : ''}`}
                  onClick={() => onOpenDrawer(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <span className="v2-dock-div" aria-hidden="true" />

            <button
              type="button"
              className="v2-dock-icon-btn"
              onClick={() => setShowHotspots((v) => !v)}
              title={showHotspots ? '隐藏光点提示（纯净赏画）' : '显示光点提示'}
              aria-label={showHotspots ? '隐藏光点提示' : '显示光点提示'}
            >
              {showHotspots ? <Eye size={15} /> : <EyeOff size={15} />}
            </button>
          </div>
        </footer>

        {/* 右侧极细滚动推进进度条 */}
        {!inRoom && (
          <div className="v2-progress-rail" aria-hidden="true">
            <div
              className="v2-progress-fill"
              style={{ height: `${Math.min(100, Math.round(scrollProgress * 100))}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
