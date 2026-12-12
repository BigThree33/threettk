/**
 * V3 站点内容数据（占位）
 * --------------------------------------------------------------------------
 * 这里集中放「房间里每个物品」要展示的结构化内容。所有标注了「占位」的条目
 * 都是示例，直接改这里即可，组件不需要动。
 *
 * 项目 / 技能 / 奖项 / 简历 / 联系方式 仍复用 src/data/profile.ts 的 PROFILE_DATA。
 */
import { PROFILE_DATA } from '../../data/profile';

export type { ProjectItem, SkillGroup, AwardItem, ExperienceItem } from '../../data/profile';

/* ------------------------------------------------ 复用 V2 的资料 */

export const owner = PROFILE_DATA.owner;
export const projects = PROFILE_DATA.projects;
export const skills = PROFILE_DATA.skills;
export const awards = PROFILE_DATA.awards;
export const resume = PROFILE_DATA.resume;
export const contact = PROFILE_DATA.contact;

/** GitHub 用户名（显示器里的 GitHub 动态 app 使用） */
export const githubUser = 'BigThree33';

export const site = {
  name: "Threeee33's Room",
  osName: 'ThreeOS',
  hostname: 'threeos',
  since: '2024',
};

/* ------------------------------------------------ 洞洞板：装备与软件 */

export interface UseItem {
  name: string;
  note: string;
  link?: string;
}

export interface UseGroup {
  id: 'hardware' | 'software' | 'devtools';
  title: string;
  subtitle: string;
  items: UseItem[];
}

export const uses: UseGroup[] = [
  {
    id: 'hardware',
    title: '桌面装备',
    subtitle: '（占位）每天摸得到的东西',
    items: [
      { name: '27" 4K 显示器', note: '占位：文字锐利，屏幕上贴满便利贴' },
      { name: '75% 机械键盘', note: '占位：线性轴，敲起来像下小雨' },
      { name: '黄铜台灯', note: '占位：深夜唯一的光源' },
      { name: '黑胶唱机', note: '占位：Lo-fi 和钢琴轮流转' },
    ],
  },
  {
    id: 'software',
    title: '软件与编辑器',
    subtitle: '（占位）打开电脑第一件事',
    items: [
      { name: 'VS Code', note: '占位：主题暖色系，字体 JetBrains Mono', link: 'https://code.visualstudio.com' },
      { name: 'Figma', note: '占位：草图、原型和这间房间的布局稿', link: 'https://figma.com' },
      { name: 'Obsidian', note: '占位：读书笔记和碎碎念的大本营', link: 'https://obsidian.md' },
      { name: 'Arc / Chrome', note: '占位：DevTools 常驻右半屏' },
    ],
  },
  {
    id: 'devtools',
    title: '开发工具',
    subtitle: '（占位）趁手的小工具',
    items: [
      { name: 'Vite', note: '占位：秒开的开发服务器', link: 'https://vitejs.dev' },
      { name: 'pnpm / npm', note: '占位：包管理' },
      { name: 'Vercel', note: '占位：推送即部署', link: 'https://vercel.com' },
      { name: 'Windows Terminal', note: '占位：配了一套暖色主题' },
    ],
  },
];

/* ------------------------------------------------ 洞洞板：书影音 */

export type ShelfKind = 'book' | 'film' | 'game' | 'music';
export type ShelfStatus = '在读' | '读过' | '在看' | '看过' | '在玩' | '玩过' | '在听' | '想看';

export interface ShelfItem {
  kind: ShelfKind;
  title: string;
  creator?: string;
  status: ShelfStatus;
  /** 1–5 */
  rating?: number;
  review: string;
}

export const shelf: ShelfItem[] = [
  { kind: 'book', title: '设计心理学（占位）', creator: 'Don Norman', status: '在读', rating: 5, review: '「好设计让人感觉不到它的存在。」' },
  { kind: 'book', title: '写给大家看的设计书（占位）', creator: 'Robin Williams', status: '读过', rating: 4, review: '亲密、对齐、重复、对比，抄在了便利贴上。' },
  { kind: 'film', title: '海街日记（占位）', creator: '是枝裕和', status: '看过', rating: 5, review: '像一个很长很软的夏天。' },
  { kind: 'film', title: '完美的日子（占位）', creator: 'Wim Wenders', status: '想看', review: '听说适合一个人安静地看。' },
  { kind: 'game', title: 'Unpacking（占位）', status: '玩过', rating: 5, review: '靠摆放物品讲故事，这间房间的灵感之一。' },
  { kind: 'music', title: 'Lo-fi Beats to Code To（占位）', status: '在听', rating: 4, review: '写代码时的白噪音。' },
];

/* ------------------------------------------------ 便利贴：碎碎念 */

export type NoteColor = 'yellow' | 'pink' | 'mint' | 'blue' | 'lilac' | 'peach';

export interface StickyNote {
  id: string;
  date: string;
  text: string;
  color: NoteColor;
}

export const notes: StickyNote[] = [
  { id: 'n1', date: '2026-12-10', text: '（占位）今天把台灯的光晕调了三遍，终于暖得刚刚好。', color: 'yellow' },
  { id: 'n2', date: '2026-12-06', text: '（占位）萨摩耶学会了在我写代码时趴在脚边。', color: 'pink' },
  { id: 'n3', date: '2026-12-01', text: '（占位）记住：先做出来，再做好看。', color: 'mint' },
  { id: 'n4', date: '2026-11-24', text: '（占位）雨天 + 钢琴唱片 + 热拿铁 = 最高效率。', color: 'blue' },
  { id: 'n5', date: '2026-11-18', text: '（占位）待办：给博客写第一篇真正的文章。', color: 'peach' },
];

/* ------------------------------------------------ Now 页 */

export const now = {
  updatedAt: '2026-12-12',
  location: '（占位）在家，窗外在下小雨',
  items: [
    '（占位）把个人主页 V3 打磨成一间真正可以「拜访」的房间',
    '（占位）读《设计心理学》，每天一章',
    '（占位）练习手冲咖啡，目标：不再苦',
    '（占位）每周给萨摩耶梳一次毛',
  ],
};

/* ------------------------------------------------ 手机：聊天名片脚本 */

export interface ChatLine {
  text: string;
  /** 气泡类型：普通文字 / 链接卡片 */
  kind?: 'text' | 'link';
  href?: string;
  /** 链接卡片的标题 */
  label?: string;
}

/** 打开手机时，主人依次发来的消息 */
export const chatIntro: ChatLine[] = [
  { text: '嗨，你找到我的手机啦 👋' },
  { text: `我是 ${PROFILE_DATA.owner.name}，${PROFILE_DATA.owner.title}。` },
  { text: '喜欢把界面做得有温度，也喜欢咖啡、黑胶和我家的萨摩耶。' },
  { text: '想聊合作、聊想法，或者只是打个招呼，都可以点下面的按钮 ↓' },
];

/** 快捷回复：访客说的话 + 主人的回复 */
export const chatQuickReplies: { id: 'email' | 'github' | 'now' | 'collab'; label: string; ask: string; reply: ChatLine[] }[] = [
  {
    id: 'email',
    label: '复制邮箱',
    ask: '能给我你的邮箱吗？',
    reply: [{ text: `当然：${PROFILE_DATA.owner.email}` }, { text: '已经帮你复制到剪贴板啦 ✓' }],
  },
  {
    id: 'github',
    label: 'GitHub',
    ask: '你的 GitHub 在哪？',
    reply: [
      { text: '代码和实验都在这里：' },
      { text: 'github.com/BigThree33', kind: 'link', href: PROFILE_DATA.owner.github, label: 'GitHub · BigThree33' },
    ],
  },
  {
    id: 'now',
    label: '现在在忙什么？',
    ask: '最近在忙什么呀？',
    reply: [], // 由 now 数据动态生成
  },
  {
    id: 'collab',
    label: '想合作',
    ask: '我有个项目想找你合作！',
    reply: [
      { text: '太好了！简单写写项目背景、时间和预算范围，发到邮箱就好～' },
      { text: PROFILE_DATA.contact.responseTime + ' ☕️' },
      { text: '写封邮件', kind: 'link', href: `mailto:${PROFILE_DATA.owner.email}?subject=${encodeURIComponent('合作邀约')}`, label: `写信给 ${PROFILE_DATA.owner.email}` },
    ],
  },
];

/* ------------------------------------------------ 终端 */

export const terminal = {
  motd: [
    `欢迎来到 ThreeOS（占位版本 3.0）`,
    `上次登录：今天，来自 ${PROFILE_DATA.owner.location}`,
    `输入 help 查看可用命令，Tab 补全，↑↓ 翻历史。`,
  ],
  ascii: [
    ' _____ _                    ',
    '|_   _| |__  _ __ ___  ___  ',
    "  | | | '_ \\| '__/ _ \\/ _ \\ ",
    '  | | | | | | | |  __/  __/ ',
    '  |_| |_| |_|_|  \\___|\\___| ',
  ],
  aboutTxt: [
    `# about.txt`,
    ``,
    PROFILE_DATA.owner.tagline,
    ``,
    ...PROFILE_DATA.owner.bioParagraphs,
  ],
};
