import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Command, Disc3, Eye, EyeOff, LampDesk, Terminal } from 'lucide-react';
import { createV3ImgFallbackHandler, getV3AssetUrl, useAssetTier } from '../../utils/hdMedia';
import { getAllPosts } from '../content/blog';
import type { DayPhase, LightState, PanelKey, RecordId } from '../types';
import { DESK_HOTSPOTS, type DeskActionId, type DeskHotspot } from './deskHotspots';
import { getCursorCss } from './roomHotspots';

export interface DeskStageProps {
  phase: DayPhase;
  lights: LightState;
  music: RecordId | null;
  clockText: string;
  postCount?: number;
  eqBars: number[];
  showHints: boolean;
  onToggleHints: () => void;
  onBackToRoom: () => void;
  onOpenPanel: (panel: PanelKey, slug?: string) => void;
  onToggleLamp: () => void;
  onOpenMixer: () => void;
  onOpenCommand: () => void;
  onSfx: (name: string) => void;
}

/**
 * 书桌正视特写二级场景（Desk Close-up Sub-scene）
 * 从 3/4 房间点击书桌转椅或 HUD「坐近书桌」无缝进入：
 * - 正视高清书桌画面（支持深夜 / 黄昏 / 清晨三态光影 + 台灯独立开关拉绳动效）
 * - 实时活屏幕预览（当前时钟 + Web Audio 频谱 + 博客数量 + 终端闪烁光标）
 * - 充电手机微光锁屏 + 随音乐鼓点脉动的小音箱 + 机械键盘直进终端
 */
export function DeskStage({
  phase,
  lights,
  music,
  clockText,
  postCount: postCountProp,
  eqBars,
  showHints,
  onToggleHints,
  onBackToRoom,
  onOpenPanel,
  onToggleLamp,
  onOpenMixer,
  onOpenCommand,
  onSfx,
}: DeskStageProps) {
  const assetTier = useAssetTier();
  const postCount = useMemo(() => postCountProp ?? getAllPosts().length, [postCountProp]);
  const [hoveredId, setHoveredId] = useState<DeskActionId | null>(null);
  const [chainPulling, setChainPulling] = useState(false);
  const [typingFlash, setTypingFlash] = useState(false);
  const tiltRef = useRef<HTMLDivElement | null>(null);

  const hoveredSpot = useMemo(
    () => DESK_HOTSPOTS.find((h) => h.id === hoveredId) ?? null,
    [hoveredId],
  );

  // 极轻微的桌面俯仰微视差
  useEffect(() => {
    const el = tiltRef.current;
    if (!el) return;
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced) return;

    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let raf = 0;

    const onMove = (e: MouseEvent) => {
      tx = (e.clientX / window.innerWidth - 0.5) * -18;
      ty = (e.clientY / window.innerHeight - 0.5) * -10;
    };
    window.addEventListener('mousemove', onMove, { passive: true });

    const loop = () => {
      cx += (tx - cx) * 0.08;
      cy += (ty - cy) * 0.08;
      el.style.transform = `translate3d(${cx.toFixed(2)}px, ${cy.toFixed(2)}px, 0) scale(1.03)`;
      raf = window.requestAnimationFrame(loop);
    };
    raf = window.requestAnimationFrame(loop);

    return () => {
      window.removeEventListener('mousemove', onMove);
      window.cancelAnimationFrame(raf);
    };
  }, []);

  const handleSpotClick = (spot: DeskHotspot) => {
    if (spot.id === 'lamp') {
      setChainPulling(true);
      onToggleLamp();
      window.setTimeout(() => setChainPulling(false), 380);
      return;
    }
    if (spot.id === 'terminal') {
      setTypingFlash(true);
      onSfx('keyboard');
      window.setTimeout(() => onSfx('keyboard'), 95);
      window.setTimeout(() => {
        setTypingFlash(false);
        onOpenPanel('projects', 'terminal');
      }, 220);
      return;
    }
    if (spot.id === 'speaker') {
      onSfx('uiTick');
      onOpenMixer();
      return;
    }
    onOpenPanel(spot.id);
  };

  const cursorCss = getCursorCss(hoveredSpot?.cursor ?? null);
  const lampOffAtNight = !lights.lamp && phase !== 'day';

  return (
    <section
      className={`v3-desk-scene is-${phase} ${lampOffAtNight ? 'is-lamp-off' : ''}`}
      style={{ cursor: cursorCss }}
      aria-label="书桌正视特写"
    >
      {/* 顶部返回与快捷控制栏 */}
      <div className="v3-desk-topbar">
        <button type="button" className="v3-glass-btn is-accent" onClick={onBackToRoom}>
          <ArrowLeft size={15} />
          <span>返回房间全景</span>
          <kbd className="v3-kbd">Esc</kbd>
        </button>

        <div className="v3-desk-topbar-right">
          <button
            type="button"
            className="v3-glass-btn"
            onClick={() => {
              setChainPulling(true);
              onToggleLamp();
              window.setTimeout(() => setChainPulling(false), 380);
            }}
            title="开关黄铜台灯"
          >
            <LampDesk size={14} />
            <span className="v3-hide-sm">{lights.lamp ? '台灯亮着' : '台灯已关'}</span>
          </button>
          <button
            type="button"
            className={`v3-glass-btn ${music ? 'is-playing' : ''}`}
            onClick={onOpenMixer}
            title="打开黑胶与雨声调音台"
          >
            <Disc3 size={14} className={music ? 'v3-spin-slow' : undefined} />
            <span className="v3-hide-sm">{music ? '唱片播放中' : '调音台'}</span>
          </button>
          <button type="button" className="v3-glass-btn" onClick={onOpenCommand} title="命令面板">
            <Command size={14} />
            <kbd className="v3-kbd">K</kbd>
          </button>
          <button
            type="button"
            className={`v3-glass-btn ${showHints ? 'is-active' : ''}`}
            onClick={onToggleHints}
            title={showHints ? '隐藏可点物品标签' : '显示全部可点物品'}
          >
            {showHints ? <Eye size={14} /> : <EyeOff size={14} />}
          </button>
        </div>
      </div>

      {/* 正视 16:9 书桌画布 */}
      <div className="v3-desk-stage-wrap">
        <div ref={tiltRef} className="v3-desk-canvas-box">
          <img
            src={getV3AssetUrl('desk-night.webp', assetTier)}
            onError={createV3ImgFallbackHandler('desk-night.webp')}
            alt="书桌正视特写（雨夜）"
            className="v3-desk-img"
            draggable={false}
          />
          <img
            src={getV3AssetUrl('desk-day.webp', assetTier)}
            onError={createV3ImgFallbackHandler('desk-day.webp')}
            alt="书桌正视特写（清晨）"
            className="v3-desk-img v3-desk-img-day"
            style={{ opacity: phase === 'day' ? 1 : phase === 'dusk' ? 0.42 : 0 }}
            draggable={false}
          />

          {/* 黄昏琥珀滤光 / 关灯局部压暗 */}
          {phase === 'dusk' && <div className="v3-desk-dusk-wash" aria-hidden="true" />}
          <div className={`v3-desk-lamp-dim ${lampOffAtNight ? 'is-on' : ''}`} aria-hidden="true" />
          <div className={`v3-desk-lamp-glow ${lights.lamp && phase !== 'day' ? 'is-on' : ''}`} aria-hidden="true" />

          {/* 台灯可动拉绳动效 */}
          <div className={`v3-desk-chain ${chainPulling ? 'is-pulled' : ''}`} aria-hidden="true" />

          {/* 显示器内嵌实时预览小屏（对齐 436,202 → 904,428） */}
          <div className={`v3-desk-screen-hud ${phase === 'day' ? 'is-day' : ''}`} aria-hidden="true">
            <div className="v3-ds-bar">
              <span className="v3-ds-brand">ThreeOS 3.0</span>
              <span className="v3-ds-clock">{clockText}</span>
            </div>
            <div className="v3-ds-body">
              <div className="v3-ds-pill">
                <Terminal size={11} />
                <span>guest@threeos:~$ click_to_boot</span>
                <span className="v3-ds-cursor" />
              </div>
              <div className="v3-ds-meta">
                <span>手账博客 {postCount} 篇</span>
                <span>·</span>
                <span>{music ? '♪ 唱片运转中' : '安静工作模式'}</span>
              </div>
            </div>
            <div className="v3-ds-eq">
              {eqBars.map((v, i) => (
                <span key={i} style={{ transform: `scaleY(${Math.max(0.14, v).toFixed(2)})` }} />
              ))}
            </div>
          </div>

          {/* 充电手机微光锁屏 */}
          <div className="v3-desk-phone-screen" aria-hidden="true">
            <span className="v3-dp-time">{clockText}</span>
            <span className="v3-dp-badge">1 条新消息</span>
          </div>

          {/* 键盘敲击微闪 */}
          {typingFlash && <div className="v3-desk-kb-flash" aria-hidden="true" />}

          {/* 小音箱低音律动圈 */}
          <div className={`v3-desk-speaker-pulse ${music ? 'is-active' : ''}`} aria-hidden="true" />

          {/* 精准 SVG 多边形轮廓交互层 */}
          <svg
            className="v3-hotspot-svg"
            viewBox="0 0 1344 756"
            preserveAspectRatio="none"
            role="group"
            aria-label="书桌交互物品"
          >
            <defs>
              <filter id="v3-desk-glow" x="-15%" y="-15%" width="130%" height="130%">
                <feGaussianBlur stdDeviation="4" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>
            {DESK_HOTSPOTS.map((spot) => {
              const isHover = hoveredId === spot.id;
              return (
                <g
                  key={spot.id}
                  className={`v3-poly-group ${isHover ? 'is-hovered' : ''} ${showHints ? 'is-hinted' : ''}`}
                  role="button"
                  tabIndex={0}
                  aria-label={`${spot.label}：${spot.sublabel}`}
                  onMouseEnter={() => {
                    setHoveredId(spot.id);
                    onSfx('uiTick');
                  }}
                  onMouseLeave={() => setHoveredId((prev) => (prev === spot.id ? null : prev))}
                  onFocus={() => setHoveredId(spot.id)}
                  onBlur={() => setHoveredId((prev) => (prev === spot.id ? null : prev))}
                  onClick={() => handleSpotClick(spot)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSpotClick(spot);
                    }
                  }}
                >
                  {spot.polygons.map((pts, idx) => (
                    <polygon
                      key={idx}
                      points={pts}
                      className="v3-poly-shape"
                      filter={isHover ? 'url(#v3-desk-glow)' : undefined}
                    />
                  ))}
                </g>
              );
            })}
          </svg>

          {/* 悬停浮窗 / 指引标签 */}
          <div className="v3-labels-layer" aria-hidden="true">
            {DESK_HOTSPOTS.map((spot) => {
              const isHover = hoveredId === spot.id;
              if (!isHover && !showHints) return null;
              return (
                <div
                  key={spot.id}
                  className={`v3-spot-tag ${isHover ? 'is-hovered' : 'is-hint'}`}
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
        </div>
      </div>

      {/* 底部极简提示条 */}
      <div className="v3-desk-bottom-hint">
        <span>
          {hoveredSpot
            ? `${hoveredSpot.label} · ${hoveredSpot.sublabel}`
            : '书桌近景 · 鼠标滑过显示器、键盘、手账本、台灯或手机即可直接互动'}
        </span>
      </div>
    </section>
  );
}
