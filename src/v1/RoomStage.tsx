import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import {
  ChevronDown,
  Disc3,
  Eye,
  EyeOff,
  FastForward,
  Moon,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import {
  PROFILE_DATA,
  ROOM_HOTSPOTS,
  type DrawerKey,
  type EggKey,
  type HotspotConfig,
  type TimeMode,
} from '../data/profile';
import { lofiAudio } from '../utils/lofiAudio';
import { DustCanvas } from './DustCanvas';

gsap.registerPlugin(ScrollTrigger);

interface FloatingBubble {
  id: number;
  x: number;
  y: number;
  text: string;
  variant: 'samoyed' | 'coffee' | 'lamp' | 'vinyl';
}

interface RoomStageProps {
  mode: TimeMode;
  onToggleMode: () => void;
  activeDrawer: DrawerKey | null;
  onOpenDrawer: (key: DrawerKey) => void;
  onSwitchVersion?: () => void;
}

const DOCK_ITEMS: { key: DrawerKey; label: string }[] = [
  { key: 'projects', label: '项目' },
  { key: 'about', label: '关于我' },
  { key: 'skills', label: '技术栈' },
  { key: 'awards', label: '获奖' },
  { key: 'resume', label: '简历' },
  { key: 'contact', label: '联系' },
];

export function RoomStage({
  mode,
  onToggleMode,
  activeDrawer,
  onOpenDrawer,
  onSwitchVersion,
}: RoomStageProps) {
  const scrollTrackRef = useRef<HTMLDivElement | null>(null);
  const outerFoliageRef = useRef<HTMLDivElement | null>(null);
  const windowLayerRef = useRef<HTMLDivElement | null>(null);
  const roomScaleRef = useRef<HTMLDivElement | null>(null);
  const introHudRef = useRef<HTMLDivElement | null>(null);
  const roomParallaxRef = useRef<HTMLDivElement | null>(null);
  const lenisRef = useRef<Lenis | null>(null);

  const [scrollProgress, setScrollProgress] = useState(0);
  const [inRoom, setInRoom] = useState(false);
  const [showHotspots, setShowHotspots] = useState(true);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [musicPlaying, setMusicPlaying] = useState(false);
  const [coffeeSteaming, setCoffeeSteaming] = useState(false);
  const [samoyedHearts, setSamoyedHearts] = useState<number[]>([]);
  const [bubbles, setBubbles] = useState<FloatingBubble[]>([]);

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

  // 初始化 Lenis 平滑滚动 + GSAP ScrollTrigger 多图层穿窗推进时间轴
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

      // 开场标语与滚轮提示最先柔和隐去
      tl.to(
        introHudRef.current,
        {
          opacity: 0,
          y: -24,
          duration: 0.28,
          ease: 'power2.out',
        },
        0,
      );

      // 最外层夜色树影：高速放大向四角退散，制造浅景深错速
      tl.fromTo(
        outerFoliageRef.current,
        { scale: 1, opacity: 0.92 },
        { scale: 2.9, opacity: 0, duration: 0.56, ease: 'power2.in' },
        0,
      );

      // 主前景：手绘胡桃木窗框 + 纱帘以窗洞中心为原点平滑放大穿入
      tl.fromTo(
        windowLayerRef.current,
        { scale: 1.02, opacity: 1 },
        { scale: 3.35, duration: 0.82, ease: 'power2.inOut' },
        0,
      );
      tl.to(
        windowLayerRef.current,
        { opacity: 0, duration: 0.24, ease: 'power1.out' },
        0.64,
      );

      // 背景房间全貌：从透过窗口微微拉远，丝滑推进至 100% 完整定格
      tl.fromTo(
        roomScaleRef.current,
        { scale: 0.88, filter: 'brightness(0.9)' },
        { scale: 1, filter: 'brightness(1)', duration: 0.92, ease: 'power2.out' },
        0,
      );
    }, scrollTrackRef);

    return () => {
      ctx.revert();
      gsap.ticker.remove(tickerFn);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  // 打开抽屉时锁定页面滚动，避免阅读抽屉时误触发外层页面回滚
  useEffect(() => {
    const lenis = lenisRef.current;
    if (activeDrawer) {
      lenis?.stop();
      document.body.style.overflow = 'hidden';
    } else {
      lenis?.start();
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [activeDrawer]);

  // 卸载时清理背景音频与定时器
  useEffect(() => {
    return () => {
      lofiAudio.stop();
      if (coffeeTimerRef.current) window.clearTimeout(coffeeTimerRef.current);
    };
  }, []);

  // 进入房间后激活柔和的 2.5D 鼠标微视差
  useEffect(() => {
    const target = roomParallaxRef.current;
    if (!target) return;

    if (!inRoom || activeDrawer) {
      gsap.to(target, { x: 0, y: 0, duration: 0.6, ease: 'power2.out' });
      return;
    }

    const handleMouseMove = (e: MouseEvent) => {
      const nx = e.clientX / window.innerWidth - 0.5;
      const ny = e.clientY / window.innerHeight - 0.5;
      gsap.to(target, {
        x: -nx * 14,
        y: -ny * 9,
        duration: 0.75,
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
    (anchorX = 32.8, anchorY = 47.0) => {
      const nowPlaying = lofiAudio.toggle();
      setMusicPlaying(nowPlaying);
      spawnBubble(
        anchorX,
        anchorY,
        nowPlaying ? '♪ Lo-fi 暖夜黑胶播放中' : '⏸ 唱针已轻轻抬起',
        'vinyl',
      );
    },
    [spawnBubble],
  );

  const handleEggClick = (spot: HotspotConfig) => {
    const id = spot.id as EggKey;

    if (id === 'lamp') {
      const nextMode: TimeMode = mode === 'night' ? 'day' : 'night';
      onToggleMode();
      spawnBubble(
        spot.x,
        spot.y - 10,
        nextMode === 'day' ? '☀ 切换至清晨暖阳' : '🌙 回到深夜暖灯',
        'lamp',
      );
      return;
    }

    if (id === 'samoyed') {
      const list = PROFILE_DATA.easterEggs.samoyedMessages;
      const msg = list[samoyedIdxRef.current % list.length];
      samoyedIdxRef.current += 1;
      spawnBubble(spot.x + 2, spot.y - 14, msg, 'samoyed');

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
        spot.y - 11,
        PROFILE_DATA.easterEggs.coffeeMessage,
        'coffee',
      );
      setCoffeeSteaming(true);
      if (coffeeTimerRef.current) window.clearTimeout(coffeeTimerRef.current);
      coffeeTimerRef.current = window.setTimeout(() => {
        setCoffeeSteaming(false);
      }, 2800);
      return;
    }

    if (id === 'vinyl') {
      handleToggleMusic(spot.x, spot.y - 9);
    }
  };

  const handleHotspotClick = (spot: HotspotConfig) => {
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
    () => ROOM_HOTSPOTS.find((h) => h.id === hoveredId) ?? null,
    [hoveredId],
  );

  return (
    <div ref={scrollTrackRef} className="scroll-track">
      <div className={`viewport-stage ${mode === 'day' ? 'is-day' : 'is-night'}`}>
        {/* 顶栏轻控制区 */}
        <header className="top-bar">
          <div className="brand-pill">
            <span className={`brand-dot ${mode}`} />
            <span className="brand-name">{PROFILE_DATA.owner.name}</span>
            <span className="brand-sep">·</span>
            <span className="brand-sub">
              {inRoom
                ? mode === 'night'
                  ? '深夜暖灯'
                  : '清晨暖阳'
                : '窗外 · 准备入室'}
            </span>
          </div>

          <div className="top-actions">
            {onSwitchVersion && (
              <button
                type="button"
                className="glass-btn"
                onClick={onSwitchVersion}
                title="前往第二版：3/4 立体斜角 + 活人感房间"
              >
                <Sparkles size={14} />
                <span>切到 V2 立体版</span>
              </button>
            )}
            {!inRoom ? (
              <button
                type="button"
                className="glass-btn is-accent"
                onClick={scrollToRoom}
              >
                <FastForward size={15} />
                <span>跳过开场 · 直达房间</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  className="glass-btn"
                  onClick={() => {
                    const nextMode: TimeMode = mode === 'night' ? 'day' : 'night';
                    onToggleMode();
                    spawnBubble(
                      42.6,
                      37,
                      nextMode === 'day' ? '☀ 清晨暖阳已洒入' : '🌙 台灯已重新点亮',
                      'lamp',
                    );
                  }}
                  title="切换昼夜光影（也可直接点击桌面台灯）"
                >
                  {mode === 'night' ? <Sun size={15} /> : <Moon size={15} />}
                  <span className="hide-sm">
                    {mode === 'night' ? '切换清晨' : '回到深夜'}
                  </span>
                </button>
                <button
                  type="button"
                  className={`glass-btn ${musicPlaying ? 'is-playing' : ''}`}
                  onClick={() => handleToggleMusic()}
                  title="黑胶 Lo-fi 氛围音乐"
                >
                  <Disc3
                    size={15}
                    className={musicPlaying ? 'spin-slow' : undefined}
                  />
                  <span className="hide-sm">
                    {musicPlaying ? 'Lo-fi 播放中' : '黑胶音乐'}
                  </span>
                </button>
                <button
                  type="button"
                  className="glass-btn"
                  onClick={scrollToWindow}
                  title="回到窗外重温穿窗进入动画"
                >
                  <RotateCcw size={14} />
                  <span className="hide-sm">回到窗外</span>
                </button>
              </>
            )}
          </div>
        </header>

        {/* 16:9 精准锁定场景舞台：保证所有热区百分比坐标在任何屏幕比例下 100% 对齐物体 */}
        <div className="stage-centerer">
          <div ref={roomParallaxRef} className="room-parallax-wrap">
            <div ref={roomScaleRef} className="room-canvas-box">
              {/* 底层：深夜暖灯原画 */}
              <img
                src="/assets/v1/room-night.webp"
                alt="温暖厚涂插画个人房间（深夜暖灯）"
                className="room-art-img"
                draggable={false}
              />
              {/* 叠层：像素级对齐的清晨暖阳原画，点击台灯平滑交叉淡入 */}
              <img
                src="/assets/v1/room-day.webp"
                alt="温暖厚涂插画个人房间（清晨暖阳）"
                className={`room-art-img room-art-day ${mode === 'day' ? 'is-visible' : ''}`}
                draggable={false}
              />

              {/* 台灯夜间呼吸柔光叠层 */}
              <div
                className={`lamp-glow-aura ${mode === 'night' ? 'is-on' : ''}`}
                aria-hidden="true"
              />

              {/* 咖啡机点击热气动效层 */}
              {coffeeSteaming && (
                <div
                  className="coffee-steam-layer"
                  style={{ left: '80.5%', top: '42%' }}
                  aria-hidden="true"
                >
                  <span className="steam-wisp wisp-1" />
                  <span className="steam-wisp wisp-2" />
                  <span className="steam-wisp wisp-3" />
                </div>
              )}

              {/* 黑胶唱机播放飘浮音符 */}
              {musicPlaying && inRoom && (
                <div
                  className="vinyl-notes-layer"
                  style={{ left: '32.8%', top: '49%' }}
                  aria-hidden="true"
                >
                  <span className="music-note note-1">♪</span>
                  <span className="music-note note-2">♫</span>
                  <span className="music-note note-3">♪</span>
                </div>
              )}

              {/* 萨摩耶摸头飘起的小爱心 */}
              {samoyedHearts.map((batchId) => (
                <div
                  key={batchId}
                  className="samoyed-hearts-layer"
                  style={{ left: '33%', top: '71%' }}
                  aria-hidden="true"
                >
                  <span className="float-heart h-1">♥</span>
                  <span className="float-heart h-2">♥</span>
                  <span className="float-heart h-3">♥</span>
                </div>
              ))}

              {/* 房间交互热区层（到达房间后可点选） */}
              <div
                className={`hotspots-layer ${inRoom ? 'is-active' : ''}`}
                aria-hidden={!inRoom}
              >
                {ROOM_HOTSPOTS.map((spot) => {
                  const isHovered = hoveredId === spot.id;
                  const isEgg = spot.kind === 'egg';
                  return (
                    <button
                      key={spot.id}
                      type="button"
                      className={`hotspot-area ${isEgg ? 'is-egg' : 'is-drawer'} ${
                        isHovered ? 'is-hovered' : ''
                      } ${!showHotspots ? 'is-subtle' : ''}`}
                      style={{
                        left: `${spot.x}%`,
                        top: `${spot.y}%`,
                        width: `${spot.w ?? 10}%`,
                        height: `${spot.h ?? 10}%`,
                      }}
                      onClick={() => handleHotspotClick(spot)}
                      onMouseEnter={() => setHoveredId(spot.id)}
                      onMouseLeave={() =>
                        setHoveredId((prev) => (prev === spot.id ? null : prev))
                      }
                      aria-label={`${spot.objectName}：${spot.label}`}
                    >
                      <span className="hotspot-beacon">
                        <span className="beacon-ring" />
                        <span className="beacon-core" />
                      </span>

                      <span className="hotspot-tooltip">
                        <span className="tooltip-title">{spot.label}</span>
                        <span className="tooltip-sub">{spot.objectName}</span>
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* 彩蛋轻气泡弹层 */}
              <div className="bubbles-layer" aria-live="polite">
                {bubbles.map((b) => (
                  <div
                    key={b.id}
                    className={`egg-bubble variant-${b.variant}`}
                    style={{ left: `${b.x}%`, top: `${b.y}%` }}
                  >
                    {b.text}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 轻量化飘浮暖光尘埃粒子 */}
          <DustCanvas mode={mode} active={inRoom} />

          {/* 前景层 2：手绘胡桃木窗框 + 纱帘（透明中空，随滚轮放大穿入） */}
          <div
            ref={windowLayerRef}
            className="window-foreground-layer"
            style={{
              pointerEvents: scrollProgress > 0.72 ? 'none' : 'auto',
            }}
            aria-hidden="true"
          >
            <img
              src="/assets/v1/window-frame.webp"
              alt=""
              className="window-frame-img"
              draggable={false}
            />
          </div>

          {/* 前景层 1：最外层夜色树影剪影（增强浅景深穿入层次） */}
          <div
            ref={outerFoliageRef}
            className="outer-foliage-layer"
            aria-hidden="true"
          >
            <svg
              viewBox="0 0 1600 900"
              preserveAspectRatio="xMidYMid slice"
              className="foliage-svg"
            >
              <g fill="#0c1322" opacity="0.72">
                {/* 左上角近景树枝剪影 */}
                <path d="M-40,-30 L340,-30 C270,70 185,135 80,195 C30,225 -10,280 -40,340 Z" />
                <ellipse cx="210" cy="48" rx="95" ry="38" transform="rotate(-18 210 48)" />
                <ellipse cx="110" cy="135" rx="84" ry="34" transform="rotate(-32 110 135)" />
                <ellipse cx="290" cy="18" rx="68" ry="26" transform="rotate(-8 290 18)" />
                {/* 右上角近景树枝剪影 */}
                <path d="M1640,-30 L1240,-30 C1330,72 1425,138 1525,210 C1575,245 1615,305 1640,360 Z" />
                <ellipse cx="1395" cy="52" rx="98" ry="36" transform="rotate(20 1395 52)" />
                <ellipse cx="1505" cy="148" rx="85" ry="34" transform="rotate(34 1505 148)" />
                {/* 左下角模糊叶丛 */}
                <path d="M-40,930 L-40,610 C45,675 110,745 215,825 C270,868 330,905 395,930 Z" />
                <ellipse cx="95" cy="790" rx="96" ry="42" transform="rotate(26 95 790)" />
                {/* 右下角模糊叶丛 */}
                <path d="M1640,930 L1640,600 C1545,675 1475,750 1365,830 C1310,870 1255,905 1190,930 Z" />
                <ellipse cx="1495" cy="795" rx="102" ry="44" transform="rotate(-24 1495 795)" />
              </g>
            </svg>
          </div>
        </div>

        {/* 开场氛围标语与滚动指引（位于窗口上下边缘，不挡屋里画面与萨摩耶） */}
        <div ref={introHudRef} className="intro-hud">
          <div className="intro-top-caption">
            <span className="intro-kicker">WELCOME TO MY COZY ROOM</span>
            <h1 className="intro-headline">推开这扇窗，进来坐坐</h1>
          </div>

          <div className="intro-bottom-cue">
            <p className="intro-subline">
              {PROFILE_DATA.owner.title} · 向下滑动穿窗入室
            </p>
            <button
              type="button"
              className="scroll-cue-btn"
              onClick={scrollToRoom}
            >
              <span>向下滚动进入房间</span>
              <ChevronDown size={16} className="bounce-y" />
            </button>
          </div>
        </div>

        {/* 进入房间后的底部极简悬浮导航坞 */}
        <footer className={`room-dock ${inRoom ? 'is-visible' : ''}`}>
          <div className="dock-hint-bar">
            <Sparkles size={13} />
            <span>
              {hoveredSpot
                ? `${hoveredSpot.objectName} · ${hoveredSpot.hint}`
                : '点击房间任意物品探索内容 · 试试点台灯、咖啡机、黑胶唱机或摸摸萨摩耶'}
            </span>
          </div>

          <div className="dock-pill">
            <nav className="dock-links" aria-label="房间快速导航">
              {DOCK_ITEMS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={`dock-btn ${activeDrawer === item.key ? 'is-active' : ''}`}
                  onClick={() => onOpenDrawer(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </nav>

            <span className="dock-divider" aria-hidden="true" />

            <button
              type="button"
              className="dock-icon-btn"
              onClick={() => setShowHotspots((v) => !v)}
              title={showHotspots ? '隐藏光点提示（纯净赏画）' : '显示光点提示'}
              aria-label={showHotspots ? '隐藏光点提示' : '显示光点提示'}
            >
              {showHotspots ? <Eye size={15} /> : <EyeOff size={15} />}
            </button>
          </div>
        </footer>

        {/* 右侧极细滚动推进进度条（仅在穿窗阶段可见） */}
        {!inRoom && (
          <div className="scroll-progress-rail" aria-hidden="true">
            <div
              className="scroll-progress-fill"
              style={{ height: `${Math.min(100, Math.round(scrollProgress * 100))}%` }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
