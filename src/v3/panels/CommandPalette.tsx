import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactElement,
} from 'react';
import {
  BookOpen,
  Clock,
  CloudLightning,
  CloudRain,
  Compass,
  Disc3,
  FolderGit2,
  Home,
  Lamp,
  LampFloor,
  Moon,
  Search,
  Sparkles,
  Square,
  Sun,
  Sunrise,
  VolumeX,
  type LucideIcon,
} from 'lucide-react';
import { getAllPosts } from '../content/blog';
import { projects } from '../content/site';
import type { DayPhase, RecordId, RoomActions, SceneKey } from '../types';
import { PANEL_META, PANEL_ORDER } from './shared';
import './panels.css';

export interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  actions: RoomActions;
  /** 当前所在视角（可选，用于标注推荐视角切换） */
  scene?: SceneKey;
  /** 当前生效时段（可选，用于配色与高亮） */
  phase?: DayPhase;
  /** 当前播放中的唱片（可选） */
  musicPlaying?: RecordId | null;
  /** 可选音效回调 */
  onSfx?: (name: string) => void;
}

type GroupKey = 'recent' | 'panels' | 'posts' | 'projects' | 'scene' | 'room';

interface CommandItem {
  id: string;
  group: Exclude<GroupKey, 'recent'>;
  title: string;
  subtitle?: string;
  badge?: string;
  keywords: string;
  icon: LucideIcon;
  run: () => void;
}

const GROUP_LABELS: Record<GroupKey, string> = {
  recent: '最近使用',
  panels: '房间物品',
  posts: '博客文章',
  projects: '代表作品',
  scene: '视角切换',
  room: '房间氛围与控制',
};

const GROUP_ORDER: GroupKey[] = ['recent', 'panels', 'posts', 'projects', 'scene', 'room'];
const RECENT_STORAGE_KEY = 'v3-cmd-recent';
const MAX_RECENT = 4;

function loadRecentIds(): string[] {
  try {
    const raw = localStorage.getItem(RECENT_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, MAX_RECENT) : [];
  } catch {
    return [];
  }
}

function saveRecentId(id: string): string[] {
  const prev = loadRecentIds().filter((x) => x !== id);
  const next = [id, ...prev].slice(0, MAX_RECENT);
  try {
    localStorage.setItem(RECENT_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

/** 轻量模糊匹配评分：完整前缀 > 连续子串 > 顺序子序列 */
function fuzzyScore(query: string, target: string): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;
  const hay = target.toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);
  let total = 0;

  for (const term of terms) {
    const idx = hay.indexOf(term);
    if (idx === 0) {
      total += 120;
      continue;
    }
    if (idx > 0) {
      total += 80 - Math.min(30, idx);
      continue;
    }
    // 顺序子序列匹配
    let ti = 0;
    let streak = 0;
    let subScore = 0;
    for (let hi = 0; hi < hay.length && ti < term.length; hi++) {
      if (hay[hi] === term[ti]) {
        ti++;
        streak++;
        subScore += 10 + streak * 3;
      } else {
        streak = 0;
      }
    }
    if (ti < term.length) return 0;
    total += subScore;
  }
  return total;
}

export function CommandPalette({
  open,
  onClose,
  actions,
  scene,
  phase = 'night',
  musicPlaying = null,
  onSfx,
}: CommandPaletteProps): ReactElement | null {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [recentIds, setRecentIds] = useState<string[]>(() => loadRecentIds());
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  const posts = useMemo(() => getAllPosts(), []);

  const allItems = useMemo<CommandItem[]>(() => {
    const panelItems: CommandItem[] = PANEL_ORDER.map((key) => {
      const meta = PANEL_META[key];
      return {
        id: `panel:${key}`,
        group: 'panels',
        title: meta.title,
        subtitle: `${meta.object} · ${meta.hint}`,
        icon: meta.icon,
        keywords: `${meta.title} ${meta.object} ${meta.hint} ${meta.keywords} ${key}`,
        run: () => actions.openPanel(key),
      };
    });

    const postItems: CommandItem[] = posts.map((post) => ({
      id: `post:${post.slug}`,
      group: 'posts',
      title: post.title,
      subtitle: `${post.date} · ${post.tags.map((t) => `#${t}`).join(' ')}`,
      badge: `${post.readingMinutes}m`,
      icon: BookOpen,
      keywords: `${post.title} ${post.slug} ${post.tags.join(' ')} ${post.summary} blog boke`,
      run: () => actions.openPanel('blog', post.slug),
    }));

    const projectItems: CommandItem[] = projects.map((proj) => ({
      id: `project:${proj.id}`,
      group: 'projects',
      title: proj.name,
      subtitle: proj.tagline,
      badge: proj.status,
      icon: FolderGit2,
      keywords: `${proj.name} ${proj.id} ${proj.tagline} ${proj.techStack.join(' ')} project zuopin`,
      run: () => actions.openPanel('projects', `project-${proj.id}`),
    }));

    const sceneItems: CommandItem[] = [
      {
        id: 'scene:desk',
        group: 'scene',
        title: '切换到书桌特写',
        subtitle: '推进镜头至书桌与显示器',
        badge: scene === 'desk' ? '当前' : undefined,
        icon: Compass,
        keywords: 'desk closeup shuzhuo texie 书桌 特写 切换 视角',
        run: () => actions.goScene('desk'),
      },
      {
        id: 'scene:room',
        group: 'scene',
        title: '返回房间全景',
        subtitle: '拉远镜头浏览整间小房间',
        badge: scene === 'room' ? '当前' : undefined,
        icon: Home,
        keywords: 'room overview fangjian quanjing 房间 全景 返回 视角',
        run: () => actions.goScene('room'),
      },
    ];

    const roomItems: CommandItem[] = [
      {
        id: 'phase:day',
        group: 'room',
        title: '时段：白天',
        subtitle: '明亮晨光洒进房间',
        badge: phase === 'day' ? '当前' : undefined,
        icon: Sun,
        keywords: 'day light morning baitian theme 白天 清晨 时段',
        run: () => actions.setPhase('day'),
      },
      {
        id: 'phase:dusk',
        group: 'room',
        title: '时段：黄昏',
        subtitle: '落日余晖与蜜糖暮色',
        badge: phase === 'dusk' ? '当前' : undefined,
        icon: Sunrise,
        keywords: 'dusk sunset huanghun theme 黄昏 傍晚 落日 时段',
        run: () => actions.setPhase('dusk'),
      },
      {
        id: 'phase:night',
        group: 'room',
        title: '时段：深夜',
        subtitle: '静谧夜色与书桌暖灯',
        badge: phase === 'night' ? '当前' : undefined,
        icon: Moon,
        keywords: 'night dark shenye theme 深夜 夜晚 晚安 时段',
        run: () => actions.setPhase('night'),
      },
      {
        id: 'phase:auto',
        group: 'room',
        title: '时段：自动（跟随本地时间）',
        subtitle: '根据你所在城市的时间自动切换昼夜',
        icon: Clock,
        keywords: 'auto local time zidong theme 自动 本地时间 时段',
        run: () => actions.setPhase('auto'),
      },
      {
        id: 'weather:clear',
        group: 'room',
        title: '天气：晴天',
        subtitle: '窗外晴朗通透',
        icon: Sun,
        keywords: 'weather clear sunny qingtian 晴天 晴朗 天气',
        run: () => actions.setWeather('clear'),
      },
      {
        id: 'weather:rain',
        group: 'room',
        title: '天气：细雨',
        subtitle: '窗玻璃微雨与柔和白噪音',
        icon: CloudRain,
        keywords: 'weather rain xiyu xiayu 细雨 下雨 雨声 天气',
        run: () => actions.setWeather('rain'),
      },
      {
        id: 'weather:storm',
        group: 'room',
        title: '天气：雷雨',
        subtitle: '远雷细雨，最适合缩在暖灯下',
        icon: CloudLightning,
        keywords: 'weather storm thunder leiyu baoyu 雷雨 暴雨 闪电 天气',
        run: () => actions.setWeather('storm'),
      },
      {
        id: 'light:lamp',
        group: 'room',
        title: '开关台灯',
        subtitle: '切换书桌黄铜台灯明暗',
        icon: Lamp,
        keywords: 'lamp desk light taideng 开关 台灯 灯光',
        run: () => actions.toggleLamp(),
      },
      {
        id: 'light:fairy',
        group: 'room',
        title: '切换串灯',
        subtitle: '在常亮 / 呼吸 / 关闭之间循环切换床头串灯',
        icon: Sparkles,
        keywords: 'fairy string lights chuandeng 串灯 氛围灯 切换',
        run: () => actions.cycleFairy(),
      },
      {
        id: 'light:floor',
        group: 'room',
        title: '开关落地灯',
        subtitle: '切换房间右侧温暖落地灯',
        icon: LampFloor,
        keywords: 'floor lamp luodideng 落地灯 灯光',
        run: () => actions.toggleFloorLamp(),
      },
      {
        id: 'music:lofi',
        group: 'room',
        title: '播放唱片：Lo-fi',
        subtitle: '温暖黑胶颗粒感 Lo-fi 氛围循环',
        badge: musicPlaying === 'lofi' ? '播放中' : undefined,
        icon: Disc3,
        keywords: 'music vinyl lofi 音乐 唱片 播放',
        run: () => actions.playRecord('lofi'),
      },
      {
        id: 'music:piano',
        group: 'room',
        title: '播放唱片：钢琴',
        subtitle: '轻柔夜间独奏钢琴旋律',
        badge: musicPlaying === 'piano' ? '播放中' : undefined,
        icon: Disc3,
        keywords: 'music vinyl piano gangqin 钢琴 音乐 唱片 播放',
        run: () => actions.playRecord('piano'),
      },
      {
        id: 'music:synth',
        group: 'room',
        title: '播放唱片：合成器',
        subtitle: '柔和模拟合成器氛围铺底',
        badge: musicPlaying === 'synth' ? '播放中' : undefined,
        icon: Disc3,
        keywords: 'music vinyl synth hechengqi 合成器 音乐 唱片 播放',
        run: () => actions.playRecord('synth'),
      },
      {
        id: 'music:off',
        group: 'room',
        title: '停止音乐',
        subtitle: '抬起唱针，恢复房间安静',
        icon: musicPlaying ? VolumeX : Square,
        keywords: 'music stop off mute tingzhi guanbi 停止 静音 关闭 音乐',
        run: () => actions.playRecord(null),
      },
    ];

    return [...panelItems, ...postItems, ...projectItems, ...sceneItems, ...roomItems];
  }, [actions, musicPlaying, phase, posts, scene]);

  const sections = useMemo(() => {
    const q = query.trim();
    const map = new Map<GroupKey, CommandItem[]>();
    for (const g of GROUP_ORDER) map.set(g, []);

    if (!q) {
      const byId = new Map(allItems.map((it) => [it.id, it]));
      const recents = recentIds.map((id) => byId.get(id)).filter((x): x is CommandItem => Boolean(x));
      if (recents.length > 0) map.set('recent', recents);
      for (const item of allItems) {
        map.get(item.group)!.push(item);
      }
    } else {
      const scored = allItems
        .map((item) => ({
          item,
          score: Math.max(
            fuzzyScore(q, item.title) * 1.4,
            fuzzyScore(q, `${item.title} ${item.subtitle ?? ''} ${item.keywords}`),
          ),
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score);

      for (const { item } of scored) {
        map.get(item.group)!.push(item);
      }
    }

    return GROUP_ORDER.map((key) => ({
      key,
      label: GROUP_LABELS[key],
      items: map.get(key)!,
    })).filter((sec) => sec.items.length > 0);
  }, [allItems, query, recentIds]);

  const flatItems = useMemo(() => sections.flatMap((sec) => sec.items), [sections]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      setRecentIds(loadRecentIds());
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  // 滚动当前选中项到视野内
  useEffect(() => {
    if (!open) return;
    const activeEl = listRef.current?.querySelector<HTMLElement>('[data-cmd-active="true"]');
    activeEl?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open]);

  const execute = useCallback(
    (item: CommandItem) => {
      setRecentIds(saveRecentId(item.id));
      onSfx?.('click');
      onClose();
      item.run();
    },
    [onClose, onSfx],
  );

  // 捕获阶段监听 Escape 与方向键，避免关闭命令面板时误关底层面板
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        onClose();
        return;
      }
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        if (flatItems.length > 0) {
          setActiveIndex((i) => (i + 1) % flatItems.length);
        }
        return;
      }
      if (e.key === 'ArrowUp') {
        e.preventDefault();
        if (flatItems.length > 0) {
          setActiveIndex((i) => (i - 1 + flatItems.length) % flatItems.length);
        }
        return;
      }
      if (e.key === 'Enter') {
        if (flatItems[activeIndex]) {
          e.preventDefault();
          execute(flatItems[activeIndex]);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [activeIndex, execute, flatItems, onClose, open]);

  if (!open) return null;

  let runningIdx = -1;

  return (
    <div
      className={`v3p-root v3p-phase-${phase} v3p-cmd-overlay`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="v3p-cmd-dialog" role="dialog" aria-modal="true" aria-label="快捷命令面板">
        <div className="v3p-cmd-input-wrap">
          <Search size={17} className="v3p-cmd-search-icon" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索房间物品、博客文章、作品，或输入指令（如 细雨 / 钢琴 / 深夜）..."
            aria-label="搜索命令"
            className="v3p-cmd-input"
          />
          <kbd className="v3p-kbd">Esc</kbd>
        </div>

        <div className="v3p-cmd-list" ref={listRef} data-lenis-prevent role="listbox">
          {sections.map((sec) => (
            <div key={sec.key} className="v3p-cmd-group">
              <div className="v3p-cmd-group-label">{sec.label}</div>
              {sec.items.map((item) => {
                runningIdx += 1;
                const idx = runningIdx;
                const isActive = idx === activeIndex;
                const Icon = item.icon;
                return (
                  <button
                    key={`${sec.key}-${item.id}`}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    data-cmd-active={isActive ? 'true' : undefined}
                    className={`v3p-cmd-item ${isActive ? 'is-active' : ''}`}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => execute(item)}
                  >
                    <span className="v3p-cmd-item-icon">
                      <Icon size={16} />
                    </span>
                    <span className="v3p-cmd-item-text">
                      <strong>{item.title}</strong>
                      {item.subtitle && <small>{item.subtitle}</small>}
                    </span>
                    {item.badge && <span className="v3p-cmd-item-badge">{item.badge}</span>}
                  </button>
                );
              })}
            </div>
          ))}

          {flatItems.length === 0 && (
            <div className="v3p-cmd-empty">
              没有匹配「{query}」的房间物品或指令，试试输入“台灯”、“博客”或“钢琴”。
            </div>
          )}
        </div>

        <footer className="v3p-cmd-footer">
          <span>
            <kbd className="v3p-kbd">↑</kbd> <kbd className="v3p-kbd">↓</kbd> 选择
          </span>
          <span>
            <kbd className="v3p-kbd">↵</kbd> 执行
          </span>
          <span>
            <kbd className="v3p-kbd">Esc</kbd> 关闭
          </span>
        </footer>
      </div>
    </div>
  );
}
