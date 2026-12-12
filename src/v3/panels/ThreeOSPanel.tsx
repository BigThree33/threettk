import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from 'react';
import {
  ArrowLeft,
  BatteryCharging,
  BookOpen,
  Code2,
  ExternalLink,
  FileText,
  Folder,
  FolderGit2,
  GitBranch,
  GitCommit,
  GitFork,
  GitPullRequest,
  Github,
  Globe,
  Maximize2,
  Minus,
  Music,
  RefreshCw,
  Sparkles,
  Star,
  StickyNote,
  Terminal as TerminalIcon,
  Wifi,
  X,
} from 'lucide-react';
import { getAllPosts, getPostExcerpt } from '../content/blog';
import {
  contact,
  githubUser,
  notes,
  owner,
  projects,
  site,
  skills,
  terminal as terminalData,
  type ProjectItem,
} from '../content/site';
import type { DayPhaseSetting, PanelKey, RecordId, Weather } from '../types';
import {
  CloseButton,
  formatClock,
  hashString,
  useClock,
  useMediaQuery,
  useThrottledSfx,
  type PanelProps,
} from './shared';

/* ------------------------------------------------------------------ types */

type AppId = 'projects' | 'terminal' | 'github';

interface WindowState {
  open: boolean;
  minimized: boolean;
  maximized: boolean;
  x: number;
  y: number;
  w: number;
  h: number;
  z: number;
}

const APP_TITLES: Record<AppId, string> = {
  projects: '作品集 · Finder',
  terminal: '终端 · three-sh',
  github: 'GitHub 动态',
};

function parseSlug(slug?: string): { app: AppId; projectId: string | null } {
  if (!slug || slug === 'projects') return { app: 'projects', projectId: null };
  if (slug === 'terminal') return { app: 'terminal', projectId: null };
  if (slug === 'github') return { app: 'github', projectId: null };
  if (slug.startsWith('project-')) {
    const id = slug.slice('project-'.length);
    return { app: 'projects', projectId: projects.some((p) => p.id === id) ? id : null };
  }
  return { app: 'projects', projectId: null };
}

function createInitialWindows(initialApp: AppId): Record<AppId, WindowState> {
  return {
    projects: {
      open: initialApp === 'projects',
      minimized: false,
      maximized: false,
      x: 104,
      y: 18,
      w: 730,
      h: 480,
      z: initialApp === 'projects' ? 12 : 4,
    },
    terminal: {
      open: initialApp === 'terminal',
      minimized: false,
      maximized: false,
      x: 136,
      y: 38,
      w: 690,
      h: 455,
      z: initialApp === 'terminal' ? 12 : 5,
    },
    github: {
      open: initialApp === 'github',
      minimized: false,
      maximized: false,
      x: 120,
      y: 28,
      w: 720,
      h: 470,
      z: initialApp === 'github' ? 12 : 6,
    },
  };
}

/* --------------------------------------------------------- Projects App */

const BANNER_PALETTES = [
  ['#4e3422', '#9c6236', '#e7a74a'],
  ['#2d3a3a', '#4e6e67', '#e5b870'],
  ['#3f2b36', '#7a4f5c', '#e8a87c'],
  ['#2b3347', '#4a5c7a', '#e3b261'],
];

function ProjectBanner({ project, large = false }: { project: ProjectItem; large?: boolean }) {
  const h = hashString(project.id);
  const [c1, c2, c3] = BANNER_PALETTES[h % BANNER_PALETTES.length];
  const angle = 125 + (h % 35);
  return (
    <div
      className={`v3p-proj-banner ${large ? 'v3p-proj-banner-lg' : ''}`}
      style={{ background: `linear-gradient(${angle}deg, ${c1} 0%, ${c2} 58%, ${c3} 100%)` }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 320 120" className="v3p-proj-banner-svg" preserveAspectRatio="xMidYMid slice">
        <circle cx={245 + (h % 24)} cy={26 + (h % 18)} r="46" fill="rgba(255,244,224,0.14)" />
        <circle cx={62 + (h % 20)} cy="108" r="54" fill="rgba(24,14,8,0.18)" />
        <rect x="22" y="24" width="110" height="68" rx="8" fill="rgba(255,248,236,0.1)" stroke="rgba(255,248,236,0.22)" />
        <line x1="34" y1="44" x2="96" y2="44" stroke="rgba(255,248,236,0.34)" strokeWidth="3" strokeLinecap="round" />
        <line x1="34" y1="58" x2="114" y2="58" stroke="rgba(255,248,236,0.2)" strokeWidth="2.5" strokeLinecap="round" />
        <line x1="34" y1="70" x2="82" y2="70" stroke="rgba(255,248,236,0.2)" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
      <span className="v3p-proj-banner-year">{project.year}</span>
    </div>
  );
}

function statusClass(status: ProjectItem['status']): string {
  if (status === '已上线') return 'v3p-badge-live';
  if (status === '迭代中') return 'v3p-badge-wip';
  return 'v3p-badge-lab';
}

function ProjectsApp({
  selectedId,
  onSelectProject,
}: {
  selectedId: string | null;
  onSelectProject: (id: string | null) => void;
}) {
  const [filter, setFilter] = useState<'all' | ProjectItem['status']>('all');

  const selectedProject = useMemo(
    () => (selectedId ? projects.find((p) => p.id === selectedId) ?? null : null),
    [selectedId],
  );

  const visibleProjects = useMemo(
    () => (filter === 'all' ? projects : projects.filter((p) => p.status === filter)),
    [filter],
  );

  const counts = useMemo(
    () => ({
      all: projects.length,
      已上线: projects.filter((p) => p.status === '已上线').length,
      迭代中: projects.filter((p) => p.status === '迭代中').length,
      开源实验: projects.filter((p) => p.status === '开源实验').length,
    }),
    [],
  );

  const filters: { id: 'all' | ProjectItem['status']; label: string }[] = [
    { id: 'all', label: '全部作品' },
    { id: '已上线', label: '已上线' },
    { id: '迭代中', label: '迭代中' },
    { id: '开源实验', label: '开源实验' },
  ];

  return (
    <div className="v3p-finder">
      <aside className="v3p-finder-side" aria-label="作品分类">
        <div className="v3p-finder-side-title">位置与分类</div>
        <div className="v3p-finder-nav">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`v3p-finder-nav-btn ${filter === f.id && !selectedProject ? 'is-active' : ''}`}
              onClick={() => {
                setFilter(f.id);
                onSelectProject(null);
              }}
            >
              <Folder size={14} />
              <span>{f.label}</span>
              <span className="v3p-finder-count">{counts[f.id]}</span>
            </button>
          ))}
        </div>
        <div className="v3p-finder-side-foot">
          <Sparkles size={13} />
          <span>点击任意卡片查看详情</span>
        </div>
      </aside>

      <div className="v3p-finder-main" data-lenis-prevent>
        {selectedProject ? (
          <div className="v3p-proj-detail">
            <div className="v3p-proj-detail-top">
              <button type="button" className="v3p-btn-ghost" onClick={() => onSelectProject(null)}>
                <ArrowLeft size={14} />
                <span>返回作品列表</span>
              </button>
              <span className={`v3p-status-badge ${statusClass(selectedProject.status)}`}>
                {selectedProject.status}
              </span>
            </div>

            <ProjectBanner project={selectedProject} large />

            <div className="v3p-proj-detail-head">
              <h3>{selectedProject.name}</h3>
              <p className="v3p-proj-tagline">{selectedProject.tagline}</p>
            </div>

            <p className="v3p-proj-desc">{selectedProject.description}</p>

            {selectedProject.highlight && (
              <div className="v3p-proj-highlight">
                <Sparkles size={15} />
                <div>
                  <strong>亮点速览</strong>
                  <p>{selectedProject.highlight}</p>
                </div>
              </div>
            )}

            <div className="v3p-proj-section">
              <div className="v3p-proj-section-label">技术栈</div>
              <div className="v3p-tag-list">
                {selectedProject.techStack.map((tech) => (
                  <span key={tech} className="v3p-tech-tag">
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="v3p-proj-actions">
              {selectedProject.liveUrl && (
                <a
                  className="v3p-btn-primary"
                  href={selectedProject.liveUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  <Globe size={15} />
                  <span>在线预览</span>
                  <ExternalLink size={13} />
                </a>
              )}
              {selectedProject.repoUrl && (
                <a
                  className="v3p-btn-secondary"
                  href={selectedProject.repoUrl}
                  target="_blank"
                  rel="noreferrer noopener"
                >
                  <Github size={15} />
                  <span>查看仓库</span>
                  <ExternalLink size={13} />
                </a>
              )}
              {!selectedProject.liveUrl && !selectedProject.repoUrl && (
                <span className="v3p-muted-note">示例占位项目 · 可在 src/data/profile.ts 填入线上与仓库链接</span>
              )}
            </div>
          </div>
        ) : (
          <div className="v3p-proj-grid">
            {visibleProjects.map((project) => (
              <button
                key={project.id}
                type="button"
                className="v3p-proj-card"
                onClick={() => onSelectProject(project.id)}
              >
                <ProjectBanner project={project} />
                <div className="v3p-proj-card-body">
                  <div className="v3p-proj-card-top">
                    <span className="v3p-proj-card-title">{project.name}</span>
                    <span className={`v3p-status-badge ${statusClass(project.status)}`}>{project.status}</span>
                  </div>
                  <p className="v3p-proj-card-tagline">{project.tagline}</p>
                  <div className="v3p-tag-list">
                    {project.techStack.slice(0, 4).map((t) => (
                      <span key={t} className="v3p-tech-tag v3p-tech-tag-sm">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/* --------------------------------------------------------- Terminal App */

type VirtualDir = '~' | '~/blog' | '~/projects' | '~/notes';

interface TermEntry {
  id: number;
  kind: 'cmd' | 'out' | 'err' | 'accent' | 'ascii';
  prompt?: string;
  text: string;
}

const TERM_COMMANDS = [
  'help',
  'whoami',
  'pwd',
  'ls',
  'cd',
  'cat',
  'blog',
  'open',
  'projects',
  'skills',
  'contact',
  'theme',
  'weather',
  'lamp',
  'music',
  'sudo',
  'clear',
  'date',
  'echo',
  'neofetch',
  'exit',
] as const;

function resolveDir(cwd: VirtualDir, arg?: string): VirtualDir | null {
  if (!arg || arg === '~' || arg === '/' || arg === '$HOME') return '~';
  const clean = arg.replace(/\/+$/, '');
  if (clean === '.') return cwd;
  if (clean === '..') return '~';
  if (clean === '~/blog' || (cwd === '~' && clean === 'blog')) return '~/blog';
  if (clean === '~/projects' || (cwd === '~' && clean === 'projects')) return '~/projects';
  if (clean === '~/notes' || (cwd === '~' && clean === 'notes')) return '~/notes';
  return null;
}

function TerminalApp({
  phase,
  musicPlaying,
  actions,
  onSfx,
}: {
  phase: PanelProps['phase'];
  musicPlaying: RecordId | null;
  actions: PanelProps['actions'];
  onSfx: (name: string) => void;
}) {
  const posts = useMemo(() => getAllPosts(), []);
  const nextId = useRef(1);
  const [cwd, setCwd] = useState<VirtualDir>('~');
  const [input, setInput] = useState('');
  const [history, setHistory] = useState<string[]>([]);
  const [histIndex, setHistIndex] = useState<number>(-1);
  const [entries, setEntries] = useState<TermEntry[]>(() =>
    terminalData.motd.map((line, i) => ({
      id: -100 + i,
      kind: i === 0 ? 'accent' : 'out',
      text: line,
    })),
  );

  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const playKeySfx = useThrottledSfx(onSfx, 'keyboard', 65);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [entries]);

  const pushLines = useCallback((lines: Omit<TermEntry, 'id'>[]) => {
    setEntries((prev) => [
      ...prev,
      ...lines.map((l) => ({ ...l, id: nextId.current++ })),
    ]);
  }, []);

  const promptLabel = `guest@${site.hostname}:${cwd}$`;

  const runCommand = useCallback(
    (raw: string) => {
      const trimmed = raw.trim();
      const cmdEntry: Omit<TermEntry, 'id'> = { kind: 'cmd', prompt: promptLabel, text: trimmed };

      if (!trimmed) {
        pushLines([cmdEntry]);
        return;
      }

      setHistory((prev) => (prev[prev.length - 1] === trimmed ? prev : [...prev, trimmed]));
      setHistIndex(-1);

      const parts = trimmed.split(/\s+/);
      const cmd = parts[0].toLowerCase();
      const args = parts.slice(1);
      const arg0 = args[0];

      const out: Omit<TermEntry, 'id'>[] = [cmdEntry];
      const add = (text: string, kind: TermEntry['kind'] = 'out') => out.push({ kind, text });

      switch (cmd) {
        case 'help': {
          add('可用命令一览：', 'accent');
          add('  [浏览]  ls [dir]        列出当前目录或指定目录内容');
          add('          cd <dir>        切换目录 (~, ~/blog, ~/projects, ~/notes)');
          add('          pwd             显示当前路径');
          add('          cat <file>      查看 about.txt、文章摘要或项目说明');
          add('          blog            列出全部手账博客文章');
          add('          open <slug>     打开博客文章、项目详情或任意面板');
          add('  [档案]  whoami          关于房间主人');
          add('          projects        作品列表');
          add('          skills          技术栈概览');
          add('          contact         联系方式');
          add('  [房间]  theme <mode>    切换时段: day | dusk | night | auto');
          add('          weather <type>  切换天气: clear | rain | storm');
          add('          lamp            开关书桌黄铜台灯');
          add('          music <track>   播放唱片: lofi | piano | synth | off');
          add('  [系统]  neofetch        显示 ThreeOS 系统信息');
          add('          date / echo / clear / exit');
          break;
        }
        case 'whoami': {
          add(`${owner.name} (${owner.handle})`, 'accent');
          add(`角色：${owner.title}`);
          add(`坐标：${owner.location}`);
          add(`状态：${owner.statusText}`);
          add(`签名：${owner.tagline}`);
          break;
        }
        case 'pwd': {
          add(cwd);
          break;
        }
        case 'ls': {
          const target = arg0 ? resolveDir(cwd, arg0) : cwd;
          if (!target) {
            add(`ls: 无法访问 '${arg0}': 没有那个目录`, 'err');
            break;
          }
          if (target === '~') {
            add('about.txt    blog/    projects/    notes/', 'accent');
          } else if (target === '~/blog') {
            for (const p of posts) {
              add(`${p.date}  ${p.slug.padEnd(28, ' ')}  ${p.title}`);
            }
          } else if (target === '~/projects') {
            for (const p of projects) {
              add(`[${p.status}]  ${p.id.padEnd(18, ' ')}  ${p.name}`);
            }
          } else if (target === '~/notes') {
            for (const n of notes) {
              add(`${n.date}  ${n.id}  ${n.text}`);
            }
          }
          break;
        }
        case 'cd': {
          const next = resolveDir(cwd, arg0);
          if (!next) {
            add(`cd: 没有那个目录: ${arg0}（可用: ~, ~/blog, ~/projects, ~/notes）`, 'err');
          } else {
            setCwd(next);
          }
          break;
        }
        case 'cat': {
          if (!arg0) {
            add('用法：cat <about.txt | 文章slug | 项目id>', 'err');
            break;
          }
          const clean = arg0.replace(/^~\/(blog|projects|notes)\//, '').replace(/^(blog|projects|notes)\//, '').replace(/\.md$/, '');
          if (clean === 'about.txt' || clean === 'about') {
            for (const line of terminalData.aboutTxt) add(line);
            break;
          }
          const post = posts.find((p) => p.slug === clean);
          if (post) {
            add(`# ${post.title}`, 'accent');
            add(`日期：${post.date} · 约 ${post.readingMinutes} 分钟 · 标签：${post.tags.join(', ')}`);
            add('');
            add(getPostExcerpt(post.slug, 420));
            add('');
            add(`提示：输入 open ${post.slug} 在皮质手账中阅读全文。`, 'accent');
            break;
          }
          const proj = projects.find((p) => p.id === clean);
          if (proj) {
            add(`# ${proj.name} (${proj.year} · ${proj.status})`, 'accent');
            add(proj.tagline);
            add('');
            add(proj.description);
            add(`技术栈：${proj.techStack.join(' · ')}`);
            break;
          }
          const note = notes.find((n) => n.id === clean);
          if (note) {
            add(`[${note.date}] ${note.text}`);
            break;
          }
          add(`cat: ${arg0}: 没有找到该文件或文章`, 'err');
          break;
        }
        case 'blog': {
          add(`共 ${posts.length} 篇文章（输入 cat <slug> 预览，open <slug> 打开手账）：`, 'accent');
          for (const p of posts) {
            add(`  ${p.date}  ${p.slug}  —  ${p.title} (${p.readingMinutes}m)`);
          }
          break;
        }
        case 'open': {
          if (!arg0) {
            add('用法：open <文章slug | 项目id | blog | resume | about | uses | awards | contact | notes>', 'err');
            break;
          }
          const clean = arg0.replace(/\.md$/, '');
          const panelKeys: PanelKey[] = ['projects', 'blog', 'resume', 'about', 'uses', 'awards', 'contact', 'notes'];
          if (posts.some((p) => p.slug === clean)) {
            add(`正在翻开皮质手账 → ${clean} ...`, 'accent');
            actions.openPanel('blog', clean);
            break;
          }
          if (projects.some((p) => p.id === clean)) {
            add(`正在打开作品详情 → ${clean} ...`, 'accent');
            actions.openPanel('projects', `project-${clean}`);
            break;
          }
          if (panelKeys.includes(clean as PanelKey)) {
            add(`正在打开面板 → ${clean} ...`, 'accent');
            actions.openPanel(clean as PanelKey);
            break;
          }
          add(`open: 找不到 '${arg0}'。输入 blog 查看文章 slug，或 projects 查看项目 id。`, 'err');
          break;
        }
        case 'projects': {
          add(`代表作品（${projects.length}）：`, 'accent');
          for (const p of projects) {
            add(`  • [${p.status}] ${p.name}  (id: ${p.id})`);
            add(`    ${p.tagline}`);
          }
          add('提示：输入 open <id> 可在作品集中查看详情。');
          break;
        }
        case 'skills': {
          for (const g of skills) {
            add(`▸ ${g.category}`, 'accent');
            add(`  ${g.items.map((i) => `${i.name}[${i.level}]`).join(' · ')}`);
          }
          break;
        }
        case 'contact': {
          add(`Email  : ${owner.email}`, 'accent');
          add(`GitHub : ${owner.github}`);
          add(`响应   : ${contact.responseTime}`);
          add(`附言   : ${contact.greeting}`);
          break;
        }
        case 'theme': {
          const valid: DayPhaseSetting[] = ['day', 'dusk', 'night', 'auto'];
          if (!arg0 || !valid.includes(arg0 as DayPhaseSetting)) {
            add('用法：theme day | dusk | night | auto', 'err');
            break;
          }
          actions.setPhase(arg0 as DayPhaseSetting);
          add(`房间时段已切换为：${arg0}`, 'accent');
          break;
        }
        case 'weather': {
          const valid: Weather[] = ['clear', 'rain', 'storm'];
          if (!arg0 || !valid.includes(arg0 as Weather)) {
            add('用法：weather clear | rain | storm', 'err');
            break;
          }
          actions.setWeather(arg0 as Weather);
          add(`窗外天气已调整为：${arg0}`, 'accent');
          break;
        }
        case 'lamp': {
          actions.toggleLamp();
          add('咔嗒——已切换黄铜台灯开关。', 'accent');
          break;
        }
        case 'music': {
          if (!arg0 || !['lofi', 'piano', 'synth', 'off'].includes(arg0)) {
            add('用法：music lofi | piano | synth | off', 'err');
            break;
          }
          if (arg0 === 'off') {
            actions.playRecord(null);
            add('已抬起唱针，黑胶唱机停止播放。', 'accent');
          } else {
            actions.playRecord(arg0 as RecordId);
            add(`正在播放黑胶唱片：${arg0} ♪`, 'accent');
          }
          break;
        }
        case 'sudo': {
          add('guest 不在 sudoers 文件中。此事将立即汇报给地毯上的萨摩耶 🐾', 'err');
          add('（摸一摸小家伙或许能拿到更高权限）');
          break;
        }
        case 'clear': {
          setEntries([]);
          return;
        }
        case 'date': {
          add(new Date().toLocaleString('zh-CN', { dateStyle: 'full', timeStyle: 'medium' }));
          break;
        }
        case 'echo': {
          add(args.join(' '));
          break;
        }
        case 'neofetch': {
          const info = [
            `guest@${site.hostname}`,
            '──────────────────────────',
            `OS      : ${site.osName} 3.0 (Warm Room Edition)`,
            `Owner   : ${owner.name} (${owner.handle})`,
            `Phase   : ${phase}`,
            `Music   : ${musicPlaying ?? 'off'}`,
            `Shell   : three-sh 3.0`,
            `Posts   : ${posts.length} published`,
            `Palette : ████ Walnut  ████ Amber  ████ Cream`,
          ];
          const rows = Math.max(terminalData.ascii.length, info.length);
          for (let i = 0; i < rows; i++) {
            const left = (terminalData.ascii[i] ?? '').padEnd(30, ' ');
            const right = info[i] ?? '';
            add(`${left}  ${right}`, 'ascii');
          }
          break;
        }
        case 'exit': {
          actions.closePanel();
          return;
        }
        default: {
          add(`three-sh: 未找到命令 '${cmd}'。输入 help 查看支持的命令。`, 'err');
        }
      }

      pushLines(out);
    },
    [actions, cwd, musicPlaying, phase, posts, promptLabel, pushLines],
  );

  const handleTab = useCallback(() => {
    const raw = input;
    const hasTrailingSpace = /\s$/.test(raw);
    const tokens = raw.trim().split(/\s+/).filter(Boolean);

    if (tokens.length === 0) return;

    if (tokens.length === 1 && !hasTrailingSpace) {
      const prefix = tokens[0].toLowerCase();
      const matches = TERM_COMMANDS.filter((c) => c.startsWith(prefix));
      if (matches.length === 1) {
        setInput(`${matches[0]} `);
      } else if (matches.length > 1) {
        pushLines([
          { kind: 'cmd', prompt: promptLabel, text: raw },
          { kind: 'out', text: matches.join('   ') },
        ]);
      }
      return;
    }

    const cmd = tokens[0].toLowerCase();
    const partial = hasTrailingSpace ? '' : tokens[tokens.length - 1];
    let pool: string[] = [];

    if (cmd === 'theme') pool = ['day', 'dusk', 'night', 'auto'];
    else if (cmd === 'weather') pool = ['clear', 'rain', 'storm'];
    else if (cmd === 'music') pool = ['lofi', 'piano', 'synth', 'off'];
    else if (cmd === 'cd' || cmd === 'ls') pool = ['~', '~/blog', '~/projects', '~/notes', 'blog', 'projects', 'notes', '..'];
    else if (cmd === 'cat') pool = ['about.txt', ...posts.map((p) => p.slug), ...projects.map((p) => p.id)];
    else if (cmd === 'open')
      pool = [
        ...posts.map((p) => p.slug),
        ...projects.map((p) => p.id),
        'blog',
        'resume',
        'about',
        'uses',
        'awards',
        'contact',
        'notes',
      ];

    const matches = pool.filter((item) => item.toLowerCase().startsWith(partial.toLowerCase()));
    if (matches.length === 1) {
      const head = hasTrailingSpace ? tokens : tokens.slice(0, -1);
      setInput(`${[...head, matches[0]].join(' ')} `);
    } else if (matches.length > 1) {
      pushLines([
        { kind: 'cmd', prompt: promptLabel, text: raw },
        { kind: 'out', text: matches.join('   ') },
      ]);
    }
  }, [input, posts, promptLabel, pushLines]);

  const handleKeyDown = (e: ReactKeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const value = input;
      setInput('');
      runCommand(value);
      return;
    }
    if (e.key === 'Tab') {
      e.preventDefault();
      handleTab();
      return;
    }
    if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (history.length === 0) return;
      const nextIdx = histIndex < 0 ? history.length - 1 : Math.max(0, histIndex - 1);
      setHistIndex(nextIdx);
      setInput(history[nextIdx]);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (histIndex < 0) return;
      const nextIdx = histIndex + 1;
      if (nextIdx >= history.length) {
        setHistIndex(-1);
        setInput('');
      } else {
        setHistIndex(nextIdx);
        setInput(history[nextIdx]);
      }
      return;
    }
    if (e.key === 'l' && e.ctrlKey) {
      e.preventDefault();
      setEntries([]);
      return;
    }
    if (e.key.length === 1) {
      playKeySfx();
    }
  };

  return (
    <div
      className="v3p-term"
      onClick={() => inputRef.current?.focus()}
      data-lenis-prevent
      ref={scrollRef}
    >
      <div className="v3p-term-log" role="log" aria-live="polite">
        {entries.map((entry) => (
          <div key={entry.id} className={`v3p-term-line v3p-term-${entry.kind}`}>
            {entry.kind === 'cmd' && <span className="v3p-term-prompt">{entry.prompt}</span>}
            <span>{entry.text}</span>
          </div>
        ))}
      </div>
      <div className="v3p-term-input-row">
        <span className="v3p-term-prompt">{promptLabel}</span>
        <input
          ref={inputRef}
          type="text"
          className="v3p-term-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={handleKeyDown}
          spellCheck={false}
          autoCapitalize="off"
          autoComplete="off"
          aria-label="ThreeOS 终端命令输入"
          placeholder="输入 help 开始..."
        />
      </div>
    </div>
  );
}

/* --------------------------------------------------------- GitHub App */

interface GhProfile {
  login: string;
  name: string | null;
  avatar_url: string;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  html_url: string;
}

interface GhEvent {
  id: string;
  type: string;
  repo: { name: string };
  created_at: string;
  payload?: {
    commits?: { message: string }[];
    ref_type?: string;
    ref?: string;
    action?: string;
  };
}

interface GhCachePayload {
  ts: number;
  profile: GhProfile;
  events: GhEvent[];
  fallback: boolean;
}

const GH_CACHE_KEY = `v3-github-cache-${githubUser}`;
const GH_TTL_MS = 10 * 60 * 1000;

function makeSampleGitHubData(): GhCachePayload {
  const now = Date.now();
  const day = 24 * 60 * 60 * 1000;
  const sampleEvents: GhEvent[] = [];
  const repos = [
    `${githubUser}/threettk`,
    `${githubUser}/creative-web-lab`,
    `${githubUser}/ai-workspace-kit`,
    `${githubUser}/warm-ui-tokens`,
  ];
  const messages = [
    'feat(v3): 打磨 ThreeOS 多窗口与手账博客排版',
    'style(room): 调整深夜台灯光晕与温暖纸张配色',
    'perf(audio): 优化黑胶 Web Audio 合成与防抖',
    'docs(blog): 新增 Markdown 排版示例文章',
    'refactor(panels): 统一面板快捷键与无障碍焦点',
    'feat(terminal): 支持虚拟目录、Tab 补全与 neofetch',
  ];

  // 生成过去 13 周内分布自然的示例事件
  for (let d = 0; d < 91; d++) {
    const seed = hashString(`gh-sample-${githubUser}-${d}`);
    const count = seed % 5 === 0 ? 0 : seed % 4 === 0 ? 3 : seed % 2 === 0 ? 1 : 2;
    for (let k = 0; k < count; k++) {
      const idx = d * 3 + k;
      const type = idx % 7 === 0 ? 'CreateEvent' : idx % 11 === 0 ? 'WatchEvent' : 'PushEvent';
      sampleEvents.push({
        id: `sample-${d}-${k}`,
        type,
        repo: { name: repos[idx % repos.length] },
        created_at: new Date(now - d * day - k * 3600 * 1000).toISOString(),
        payload:
          type === 'PushEvent'
            ? { commits: [{ message: messages[idx % messages.length] }] }
            : type === 'CreateEvent'
              ? { ref_type: 'branch', ref: 'feat/warm-room-v3' }
              : { action: 'started' },
      });
    }
  }

  return {
    ts: now,
    fallback: true,
    profile: {
      login: githubUser,
      name: owner.name,
      avatar_url: '',
      bio: owner.tagline,
      public_repos: 18,
      followers: 42,
      following: 26,
      html_url: owner.github,
    },
    events: sampleEvents.slice(0, 100),
  };
}

function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return '刚刚';
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)} 分钟前`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)} 小时前`;
  const days = Math.floor(diffSec / 86400);
  if (days < 30) return `${days} 天前`;
  return iso.slice(0, 10);
}

function describeEvent(ev: GhEvent): { icon: ReactNode; summary: string } {
  switch (ev.type) {
    case 'PushEvent': {
      const count = ev.payload?.commits?.length ?? 1;
      const firstMsg = ev.payload?.commits?.[0]?.message?.split('\n')[0];
      return {
        icon: <GitCommit size={14} />,
        summary: firstMsg ? `推送 ${count} 次提交：${firstMsg}` : `向仓库推送了 ${count} 次提交`,
      };
    }
    case 'CreateEvent':
      return {
        icon: <GitBranch size={14} />,
        summary: `新建 ${ev.payload?.ref_type ?? '分支'} ${ev.payload?.ref ?? ''}`.trim(),
      };
    case 'PullRequestEvent':
      return {
        icon: <GitPullRequest size={14} />,
        summary: `${ev.payload?.action === 'closed' ? '合并/关闭' : '发起'}了一个 Pull Request`,
      };
    case 'WatchEvent':
      return { icon: <Star size={14} />, summary: '点亮了 Star' };
    case 'ForkEvent':
      return { icon: <GitFork size={14} />, summary: 'Fork 了该仓库' };
    default:
      return { icon: <Code2 size={14} />, summary: ev.type.replace(/Event$/, ' 活动') };
  }
}

function buildHeatmap(events: GhEvent[]): { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[][] {
  const counts = new Map<string, number>();
  for (const ev of events) {
    const key = ev.created_at.slice(0, 10);
    const weight = ev.type === 'PushEvent' ? Math.max(1, ev.payload?.commits?.length ?? 1) : 1;
    counts.set(key, (counts.get(key) ?? 0) + weight);
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const totalDays = 13 * 7;
  const start = new Date(today.getTime() - (totalDays - 1) * 86400000);
  const weeks: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[][] = [];

  let cursor = new Date(start);
  for (let w = 0; w < 13; w++) {
    const col: { date: string; count: number; level: 0 | 1 | 2 | 3 | 4 }[] = [];
    for (let d = 0; d < 7; d++) {
      const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
      const c = counts.get(iso) ?? 0;
      const level: 0 | 1 | 2 | 3 | 4 = c === 0 ? 0 : c === 1 ? 1 : c <= 3 ? 2 : c <= 5 ? 3 : 4;
      col.push({ date: iso, count: c, level });
      cursor = new Date(cursor.getTime() + 86400000);
    }
    weeks.push(col);
  }
  return weeks;
}

function GitHubApp() {
  const [data, setData] = useState<GhCachePayload | null>(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (force = false) => {
    setLoading(true);
    if (!force) {
      try {
        const cachedRaw = sessionStorage.getItem(GH_CACHE_KEY);
        if (cachedRaw) {
          const parsed = JSON.parse(cachedRaw) as GhCachePayload;
          if (Date.now() - parsed.ts < GH_TTL_MS) {
            setData(parsed);
            setLoading(false);
            return;
          }
        }
      } catch {
        // ignore storage errors
      }
    }

    try {
      const [uRes, eRes] = await Promise.all([
        fetch(`https://api.github.com/users/${githubUser}`, { headers: { Accept: 'application/vnd.github+json' } }),
        fetch(`https://api.github.com/users/${githubUser}/events/public?per_page=100`, {
          headers: { Accept: 'application/vnd.github+json' },
        }),
      ]);
      if (!uRes.ok || !eRes.ok) throw new Error('GitHub API unavailable');
      const profile = (await uRes.json()) as GhProfile;
      const events = (await eRes.json()) as GhEvent[];
      const payload: GhCachePayload = { ts: Date.now(), profile, events: Array.isArray(events) ? events : [], fallback: false };
      try {
        sessionStorage.setItem(GH_CACHE_KEY, JSON.stringify(payload));
      } catch {
        // ignore
      }
      setData(payload);
    } catch {
      const sample = makeSampleGitHubData();
      setData(sample);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load(false);
  }, [load]);

  const weeks = useMemo(() => buildHeatmap(data?.events ?? []), [data]);
  const totalRecent = useMemo(
    () => weeks.flat().reduce((acc, cell) => acc + cell.count, 0),
    [weeks],
  );

  if (loading && !data) {
    return (
      <div className="v3p-gh v3p-gh-loading" data-lenis-prevent>
        <div className="v3p-gh-skel-head" />
        <div className="v3p-gh-skel-map" />
        <div className="v3p-gh-skel-row" />
        <div className="v3p-gh-skel-row" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="v3p-gh" data-lenis-prevent>
      <div className="v3p-gh-header">
        <div className="v3p-gh-avatar">
          {data.profile.avatar_url ? (
            <img src={data.profile.avatar_url} alt={data.profile.login} loading="lazy" />
          ) : (
            <span>T3</span>
          )}
        </div>
        <div className="v3p-gh-identity">
          <div className="v3p-gh-name-row">
            <h3>{data.profile.name || data.profile.login}</h3>
            <span className="v3p-gh-login">@{data.profile.login}</span>
            {data.fallback && <span className="v3p-gh-fallback-badge">离线 / 限流示例数据</span>}
          </div>
          {data.profile.bio && <p className="v3p-gh-bio">{data.profile.bio}</p>}
          <div className="v3p-gh-stats">
            <span>
              <strong>{data.profile.public_repos}</strong> 公开仓库
            </span>
            <span>
              <strong>{data.profile.followers}</strong> Followers
            </span>
            <span>
              <strong>{data.profile.following}</strong> Following
            </span>
          </div>
        </div>
        <div className="v3p-gh-head-actions">
          <button
            type="button"
            className="v3p-btn-icon"
            onClick={() => void load(true)}
            title="刷新动态"
            aria-label="刷新 GitHub 动态"
          >
            <RefreshCw size={14} className={loading ? 'v3p-spin' : ''} />
          </button>
          <a
            href={data.profile.html_url}
            target="_blank"
            rel="noreferrer noopener"
            className="v3p-btn-secondary v3p-btn-sm"
          >
            <Github size={14} />
            <span>主页</span>
          </a>
        </div>
      </div>

      <section className="v3p-gh-heatmap-card" aria-label="近 13 周活跃度">
        <div className="v3p-gh-section-head">
          <span>近 13 周公开事件热力图</span>
          <span className="v3p-gh-subtle">共 {totalRecent} 次记录</span>
        </div>
        <div className="v3p-gh-heatmap">
          {weeks.map((week, wi) => (
            <div key={wi} className="v3p-gh-week">
              {week.map((cell) => (
                <span
                  key={cell.date}
                  className={`v3p-gh-cell v3p-gh-lv${cell.level}`}
                  title={`${cell.date} · ${cell.count} 次公开事件`}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="v3p-gh-legend">
          <span>少</span>
          <i className="v3p-gh-cell v3p-gh-lv0" />
          <i className="v3p-gh-cell v3p-gh-lv1" />
          <i className="v3p-gh-cell v3p-gh-lv2" />
          <i className="v3p-gh-cell v3p-gh-lv3" />
          <i className="v3p-gh-cell v3p-gh-lv4" />
          <span>多</span>
        </div>
      </section>

      <section className="v3p-gh-feed" aria-label="近期动态">
        <div className="v3p-gh-section-head">
          <span>近期动态</span>
          <span className="v3p-gh-subtle">最新 {Math.min(data.events.length, 12)} 条</span>
        </div>
        <ul className="v3p-gh-list">
          {data.events.slice(0, 12).map((ev) => {
            const { icon, summary } = describeEvent(ev);
            return (
              <li key={ev.id} className="v3p-gh-item">
                <span className="v3p-gh-item-icon">{icon}</span>
                <div className="v3p-gh-item-body">
                  <div className="v3p-gh-item-top">
                    <a
                      href={`https://github.com/${ev.repo.name}`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="v3p-gh-repo"
                    >
                      {ev.repo.name}
                    </a>
                    <span className="v3p-gh-time">{formatRelativeTime(ev.created_at)}</span>
                  </div>
                  <p className="v3p-gh-summary">{summary}</p>
                </div>
              </li>
            );
          })}
          {data.events.length === 0 && <li className="v3p-muted-note">最近暂无公开事件记录。</li>}
        </ul>
      </section>
    </div>
  );
}

/* --------------------------------------------------------- ThreeOS Main */

export function ThreeOSPanel({ slug, phase, actions, musicPlaying, onSfx, onClose }: PanelProps) {
  const initial = useMemo(() => parseSlug(slug), [slug]);
  const [windows, setWindows] = useState<Record<AppId, WindowState>>(() => createInitialWindows(initial.app));
  const [activeApp, setActiveApp] = useState<AppId | null>(initial.app);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(initial.projectId);
  const zCounter = useRef(15);
  const desktopRef = useRef<HTMLDivElement>(null);
  const isCompact = useMediaQuery('(max-width: 780px)');
  const now = useClock(10000);

  const prevSlugRef = useRef<string | undefined>(slug);

  // 当外部路由 slug 变化时（如命令面板跳转），同步聚焦目标 app 与项目详情
  useEffect(() => {
    if (prevSlugRef.current === slug) return;
    prevSlugRef.current = slug;
    const parsed = parseSlug(slug);
    if (parsed.app === 'projects') {
      setSelectedProjectId(parsed.projectId);
    }
    zCounter.current += 1;
    const nextZ = zCounter.current;
    setWindows((prev) => ({
      ...prev,
      [parsed.app]: { ...prev[parsed.app], open: true, minimized: false, z: nextZ },
    }));
    setActiveApp(parsed.app);
  }, [slug]);

  // 窄桌面尺寸下保证窗口不会超出可视区域
  useEffect(() => {
    const el = desktopRef.current;
    if (!el || isCompact) return;
    const clamp = () => {
      const rect = el.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      setWindows((prev) => {
        const next = { ...prev };
        let changed = false;
        for (const id of ['projects', 'terminal', 'github'] as AppId[]) {
          const w = prev[id];
          const clampedW = Math.min(w.w, Math.max(320, rect.width - 24));
          const clampedH = Math.min(w.h, Math.max(260, rect.height - 84));
          const clampedX = Math.max(8, Math.min(w.x, Math.max(8, rect.width - clampedW - 12)));
          const clampedY = Math.max(8, Math.min(w.y, Math.max(8, rect.height - clampedH - 72)));
          if (clampedW !== w.w || clampedH !== w.h || clampedX !== w.x || clampedY !== w.y) {
            next[id] = { ...w, w: clampedW, h: clampedH, x: clampedX, y: clampedY };
            changed = true;
          }
        }
        return changed ? next : prev;
      });
    };
    clamp();
    window.addEventListener('resize', clamp);
    return () => window.removeEventListener('resize', clamp);
  }, [isCompact]);

  const syncSlug = useCallback(
    (nextSlug: string) => {
      if (slug !== nextSlug) {
        actions.openPanel('projects', nextSlug);
      }
    },
    [actions, slug],
  );

  const focusOrOpenApp = useCallback(
    (app: AppId, projectId?: string | null) => {
      zCounter.current += 1;
      const nextZ = zCounter.current;
      setWindows((prev) => ({
        ...prev,
        [app]: { ...prev[app], open: true, minimized: false, z: nextZ },
      }));
      setActiveApp(app);
      if (app === 'projects') {
        const nextPid = projectId !== undefined ? projectId : selectedProjectId;
        if (projectId !== undefined) setSelectedProjectId(projectId);
        syncSlug(nextPid ? `project-${nextPid}` : 'projects');
      } else {
        syncSlug(app);
      }
    },
    [selectedProjectId, syncSlug],
  );

  const closeWindow = useCallback(
    (app: AppId) => {
      setWindows((prev) => {
        const next = { ...prev, [app]: { ...prev[app], open: false, minimized: false } };
        const topRemaining = (['projects', 'terminal', 'github'] as AppId[])
          .filter((id) => next[id].open && !next[id].minimized)
          .sort((a, b) => next[b].z - next[a].z)[0] ?? null;
        setActiveApp(topRemaining);
        return next;
      });
    },
    [],
  );

  const minimizeWindow = useCallback((app: AppId) => {
    setWindows((prev) => {
      const next = { ...prev, [app]: { ...prev[app], minimized: true } };
      const topRemaining = (['projects', 'terminal', 'github'] as AppId[])
        .filter((id) => next[id].open && !next[id].minimized)
        .sort((a, b) => next[b].z - next[a].z)[0] ?? null;
      setActiveApp(topRemaining);
      return next;
    });
  }, []);

  const toggleMaximize = useCallback((app: AppId) => {
    zCounter.current += 1;
    const nextZ = zCounter.current;
    setWindows((prev) => ({
      ...prev,
      [app]: { ...prev[app], maximized: !prev[app].maximized, z: nextZ },
    }));
    setActiveApp(app);
  }, []);

  // 窗口标题栏拖拽（Pointer Events + 边界约束）
  const dragRef = useRef<{
    app: AppId;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    winW: number;
    winH: number;
  } | null>(null);

  const onTitlePointerDown = (app: AppId, e: ReactPointerEvent<HTMLDivElement>) => {
    if (isCompact || windows[app].maximized) return;
    if ((e.target as HTMLElement).closest('button')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    focusOrOpenApp(app);
    dragRef.current = {
      app,
      startX: e.clientX,
      startY: e.clientY,
      origX: windows[app].x,
      origY: windows[app].y,
      winW: windows[app].w,
      winH: windows[app].h,
    };
  };

  const onTitlePointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || !desktopRef.current) return;
    const bounds = desktopRef.current.getBoundingClientRect();
    const dx = e.clientX - drag.startX;
    const dy = e.clientY - drag.startY;
    const maxX = Math.max(0, bounds.width - Math.min(drag.winW, bounds.width) + Math.min(180, drag.winW * 0.35));
    const minX = -Math.min(180, drag.winW * 0.35);
    const maxY = Math.max(0, bounds.height - 96);
    const nextX = Math.max(minX, Math.min(maxX, drag.origX + dx));
    const nextY = Math.max(0, Math.min(maxY, drag.origY + dy));
    setWindows((prev) => ({
      ...prev,
      [drag.app]: { ...prev[drag.app], x: nextX, y: nextY },
    }));
  };

  const onTitlePointerUp = (e: ReactPointerEvent<HTMLDivElement>) => {
    if (dragRef.current && e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    dragRef.current = null;
  };

  const desktopIcons: { id: string; label: string; icon: ReactNode; accent: string; onClick: () => void }[] = [
    {
      id: 'projects',
      label: '作品集',
      icon: <FolderGit2 size={22} />,
      accent: 'amber',
      onClick: () => focusOrOpenApp('projects'),
    },
    {
      id: 'terminal',
      label: '终端',
      icon: <TerminalIcon size={22} />,
      accent: 'espresso',
      onClick: () => focusOrOpenApp('terminal'),
    },
    {
      id: 'github',
      label: 'GitHub',
      icon: <Github size={22} />,
      accent: 'plum',
      onClick: () => focusOrOpenApp('github'),
    },
    {
      id: 'blog',
      label: '手账博客',
      icon: <BookOpen size={22} />,
      accent: 'leather',
      onClick: () => actions.openPanel('blog'),
    },
    {
      id: 'resume',
      label: '一页简历',
      icon: <FileText size={22} />,
      accent: 'sage',
      onClick: () => actions.openPanel('resume'),
    },
    {
      id: 'notes',
      label: '便利贴墙',
      icon: <StickyNote size={22} />,
      accent: 'butter',
      onClick: () => actions.openPanel('notes'),
    },
  ];

  const appOrder: AppId[] = ['projects', 'terminal', 'github'];

  return (
    <div className="v3p-monitor" role="dialog" aria-modal="true" aria-label="ThreeOS 桌面显示器">
      <div className="v3p-monitor-bezel">
        <div className="v3p-os-screen">
          {/* 顶部菜单栏 */}
          <header className="v3p-os-menubar">
            <div className="v3p-os-menubar-left">
              <span className="v3p-os-brand">
                <span className="v3p-os-brand-dot" aria-hidden="true" />
                <strong>{site.osName}</strong>
              </span>
              <span className="v3p-os-active-app">{activeApp ? APP_TITLES[activeApp] : '桌面'}</span>
            </div>
            <div className="v3p-os-menubar-right">
              {musicPlaying && (
                <button
                  type="button"
                  className="v3p-os-status-pill"
                  onClick={() => actions.playRecord(null)}
                  title="点击停止播放"
                >
                  <Music size={12} />
                  <span>{musicPlaying}</span>
                </button>
              )}
              <span className="v3p-os-status-icon" title="已连接房间 Wi-Fi">
                <Wifi size={13} />
              </span>
              <span className="v3p-os-status-icon" title="电量 100%">
                <BatteryCharging size={14} />
              </span>
              <time className="v3p-os-clock">{formatClock(now)}</time>
              <CloseButton onClose={onClose} className="v3p-os-close" label="退出显示器" />
            </div>
          </header>

          {/* 桌面壁纸与多窗口区域 */}
          <div className={`v3p-os-desktop v3p-os-wp-${phase}`} ref={desktopRef}>
            {/* 桌面图标列 */}
            <nav className="v3p-os-icons" aria-label="桌面快捷方式">
              {desktopIcons.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  className="v3p-os-icon-btn"
                  onClick={item.onClick}
                >
                  <span className={`v3p-os-icon-tile v3p-tile-${item.accent}`}>{item.icon}</span>
                  <span className="v3p-os-icon-label">{item.label}</span>
                </button>
              ))}
            </nav>

            {/* 多窗口层 */}
            {appOrder.map((app) => {
              const win = windows[app];
              if (!win.open || win.minimized) return null;
              const isFocused = activeApp === app;
              const style =
                isCompact || win.maximized
                  ? { zIndex: win.z }
                  : {
                      left: `${win.x}px`,
                      top: `${win.y}px`,
                      width: `${win.w}px`,
                      height: `${win.h}px`,
                      zIndex: win.z,
                    };

              return (
                <section
                  key={app}
                  className={`v3p-os-win ${isFocused ? 'is-focused' : ''} ${win.maximized || isCompact ? 'is-max' : ''}`}
                  style={style}
                  onMouseDown={() => {
                    if (!isFocused) focusOrOpenApp(app);
                  }}
                  aria-label={APP_TITLES[app]}
                >
                  <div
                    className="v3p-os-win-bar"
                    onPointerDown={(e) => onTitlePointerDown(app, e)}
                    onPointerMove={onTitlePointerMove}
                    onPointerUp={onTitlePointerUp}
                    onDoubleClick={() => toggleMaximize(app)}
                  >
                    <div className="v3p-os-lights">
                      <button
                        type="button"
                        className="v3p-light v3p-light-close"
                        onClick={() => closeWindow(app)}
                        aria-label={`关闭 ${APP_TITLES[app]}`}
                        title="关闭窗口"
                      >
                        <X size={8} />
                      </button>
                      <button
                        type="button"
                        className="v3p-light v3p-light-min"
                        onClick={() => minimizeWindow(app)}
                        aria-label={`最小化 ${APP_TITLES[app]}`}
                        title="最小化"
                      >
                        <Minus size={8} />
                      </button>
                      <button
                        type="button"
                        className="v3p-light v3p-light-max"
                        onClick={() => toggleMaximize(app)}
                        aria-label={`缩放 ${APP_TITLES[app]}`}
                        title={win.maximized ? '还原窗口' : '最大化'}
                      >
                        <Maximize2 size={7} />
                      </button>
                    </div>
                    <div className="v3p-os-win-title">{APP_TITLES[app]}</div>
                    <div className="v3p-os-win-spacer" />
                  </div>

                  <div className="v3p-os-win-body">
                    {app === 'projects' && (
                      <ProjectsApp
                        selectedId={selectedProjectId}
                        onSelectProject={(pid) => {
                          setSelectedProjectId(pid);
                          syncSlug(pid ? `project-${pid}` : 'projects');
                        }}
                      />
                    )}
                    {app === 'terminal' && (
                      <TerminalApp phase={phase} musicPlaying={musicPlaying} actions={actions} onSfx={onSfx} />
                    )}
                    {app === 'github' && <GitHubApp />}
                  </div>
                </section>
              );
            })}

            {/* 底部 Dock */}
            <div className="v3p-os-dock-wrap">
              <div className="v3p-os-dock" role="toolbar" aria-label="ThreeOS Dock">
                {(
                  [
                    { id: 'projects' as AppId, label: '作品集', icon: <FolderGit2 size={19} />, tile: 'amber' },
                    { id: 'terminal' as AppId, label: '终端', icon: <TerminalIcon size={19} />, tile: 'espresso' },
                    { id: 'github' as AppId, label: 'GitHub 动态', icon: <Github size={19} />, tile: 'plum' },
                  ]
                ).map((item) => {
                  const win = windows[item.id];
                  const isActive = activeApp === item.id && win.open && !win.minimized;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`v3p-dock-item ${isActive ? 'is-active' : ''}`}
                      onClick={() => focusOrOpenApp(item.id)}
                      title={item.label}
                      aria-label={item.label}
                    >
                      <span className={`v3p-dock-tile v3p-tile-${item.tile}`}>{item.icon}</span>
                      <span className="v3p-dock-tip">{item.label}</span>
                      {win.open && <span className="v3p-dock-dot" aria-hidden="true" />}
                    </button>
                  );
                })}

                <span className="v3p-dock-sep" aria-hidden="true" />

                <button
                  type="button"
                  className="v3p-dock-item"
                  onClick={() => actions.openPanel('blog')}
                  title="皮质手账 · 博客"
                  aria-label="打开博客手账"
                >
                  <span className="v3p-dock-tile v3p-tile-leather">
                    <BookOpen size={18} />
                  </span>
                  <span className="v3p-dock-tip">手账博客</span>
                </button>
                <button
                  type="button"
                  className="v3p-dock-item"
                  onClick={() => actions.openPanel('resume')}
                  title="一页纸简历"
                  aria-label="打开一页纸简历"
                >
                  <span className="v3p-dock-tile v3p-tile-sage">
                    <FileText size={18} />
                  </span>
                  <span className="v3p-dock-tip">一页简历</span>
                </button>
                <button
                  type="button"
                  className="v3p-dock-item"
                  onClick={() => actions.openPanel('notes')}
                  title="便利贴墙"
                  aria-label="打开便利贴墙"
                >
                  <span className="v3p-dock-tile v3p-tile-butter">
                    <StickyNote size={18} />
                  </span>
                  <span className="v3p-dock-tip">便利贴墙</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* 显示器下巴与指示灯 */}
        <div className="v3p-monitor-chin" aria-hidden="true">
          <span className="v3p-monitor-logo">THREE · 27&quot;</span>
          <span className="v3p-monitor-led" />
        </div>
      </div>
    </div>
  );
}
