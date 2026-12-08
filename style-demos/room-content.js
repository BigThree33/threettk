// 两个 Demo 共用的占位内容。真实数据（技术栈清单、获奖、项目、照片）确定后替换这里即可。
// 凡是标了「占位」的字段，都需要你提供真实内容。

const icon = (body) => `<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">${body}</svg>`;

export const STACK = [
  { name: 'React', color: '#4be1c3', svg: icon('<circle cx="12" cy="12" r="2.1"/><ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="currentColor" stroke-width="1.6"/><ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="currentColor" stroke-width="1.6" transform="rotate(60 12 12)"/><ellipse cx="12" cy="12" rx="10" ry="4" fill="none" stroke="currentColor" stroke-width="1.6" transform="rotate(120 12 12)"/>') },
  { name: 'Next.js', color: '#eceafc', svg: icon('<circle cx="12" cy="12" r="10" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M8 16V8l8 9V8" fill="none" stroke="currentColor" stroke-width="1.8"/>') },
  { name: 'TypeScript', color: '#4ba3ff', svg: icon('<rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 10h6M10 10v8" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M19 11.2c-.8-.6-1.7-.9-2.6-.9-1.3 0-2.1.6-2.1 1.6 0 2.2 4.4 1.2 4.4 3.3 0 1-1 1.7-2.4 1.7-1 0-1.9-.4-2.6-1.1" stroke="currentColor" stroke-width="1.6" fill="none"/>') },
  { name: 'JavaScript', color: '#ffd23f', svg: icon('<rect x="2" y="2" width="20" height="20" rx="3" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M10 10v6.2c0 1-.6 1.6-1.6 1.6-.6 0-1.1-.2-1.5-.6" stroke="currentColor" stroke-width="1.8" fill="none"/><path d="M19 11.2c-.8-.6-1.7-.9-2.6-.9-1.3 0-2.1.6-2.1 1.6 0 2.2 4.4 1.2 4.4 3.3 0 1-1 1.7-2.4 1.7-1 0-1.9-.4-2.6-1.1" stroke="currentColor" stroke-width="1.6" fill="none"/>') },
  { name: 'Tailwind CSS', color: '#3cc7ad', svg: icon('<path d="M6 10c1.4-2.8 3.3-4 5.6-4 3.4 0 4.4 2.6 6.4 3.2 1.3.4 2.4 0 3-1 .1 1.6-.5 3.6-2.4 4.4-3.4 1.4-4.6-2.6-6.6-3.2-1.3-.4-2.4 0-3 1z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M3 16c1.4-2.8 3.3-4 5.6-4 3.4 0 4.4 2.6 6.4 3.2 1.3.4 2.4 0 3-1 .1 1.6-.5 3.6-2.4 4.4-3.4 1.4-4.6-2.6-6.6-3.2-1.3-.4-2.4 0-3 1z" fill="none" stroke="currentColor" stroke-width="1.6"/>') },
  { name: 'Node.js', color: '#6fcf6f', svg: icon('<path d="M12 2.5 20 7v10l-8 4.5L4 17V7z" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M9.5 15V9.5l5 6.5V9.5" fill="none" stroke="currentColor" stroke-width="1.7"/>') },
  { name: 'Python', color: '#ffd23f', svg: icon('<path d="M12 2c-3 0-5 1-5 3.5V8h5v1H6.5C4.5 9 3 10.5 3 13s1.5 4 3.5 4H9v-2.5C9 12.5 10 11.5 11.5 11.5h5c1.2 0 2-.8 2-2V5.5C18.5 3.5 16.5 2 12 2z" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M12 22c3 0 5-1 5-3.5V16h-5v-1h5.5c2 0 3.5-1.5 3.5-4" fill="none" stroke="currentColor" stroke-width="1.5" opacity=".55"/>') },
  { name: 'Git', color: '#ff6b9d', svg: icon('<circle cx="6" cy="6" r="2.2"/><circle cx="6" cy="18" r="2.2"/><circle cx="18" cy="10" r="2.2"/><path d="M6 8.2v7.6M18 12.2c0 3-4 3.4-6 5" fill="none" stroke="currentColor" stroke-width="1.6"/>') },
  { name: 'Vercel', color: '#eceafc', svg: icon('<path d="M12 4 21 19H3z"/>') },
  { name: 'Neon', color: '#4be1c3', svg: icon('<rect x="3" y="5" width="18" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M7 9v6M7 9l5 6V9M15 15v-3.2c0-1 .7-1.8 1.7-1.8H18" fill="none" stroke="currentColor" stroke-width="1.6"/>') },
  { name: 'Tauri', color: '#ffd23f', svg: icon('<circle cx="9" cy="12" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="15" cy="12" r="5.5" fill="none" stroke="currentColor" stroke-width="1.6"/>') },
  { name: 'Figma', color: '#ff6b9d', svg: icon('<circle cx="9" cy="6" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="15" cy="6" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/><circle cx="9" cy="18" r="3" fill="none" stroke="currentColor" stroke-width="1.6"/>') },
  { name: 'Vite', color: '#8b7cff', svg: icon('<path d="M13 2 4 13.5h6L9 22l11-12.5h-6z"/>') },
  { name: 'PostgreSQL', color: '#4ba3ff', svg: icon('<ellipse cx="12" cy="6" rx="7" ry="3.2" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M5 6v8c0 1.8 3.1 3.2 7 3.2s7-1.4 7-3.2V6M5 10c0 1.8 3.1 3.2 7 3.2s7-1.4 7-3.2" fill="none" stroke="currentColor" stroke-width="1.6"/>') }
];

export const CONTENT = {
  about: {
    title: '我是谁',
    kicker: 'SAVE FILE / 角色卡',
    summary: '墙上那张画像就是我。先看角色卡，再往下读。',
    name: 'Your Name',
    role: '前端开发 · 独立产品制作者',
    lines: [
      '占位：一句话介绍你是谁、现在在做什么。',
      '占位：你怎么走到这条路上的。',
      '占位：你在意什么、想做什么样的东西。'
    ],
    stats: [
      { label: 'HP 体力', value: 7 },
      { label: 'MP 灵感', value: 6 },
      { label: '好奇心', value: 9 },
      { label: '早睡', value: 2 }
    ]
  },
  projects: {
    title: '项目',
    kicker: 'MISSION LOG / 任务日志',
    summary: '书桌上的显示器就是我的任务日志，4 个项目按稀有度排。',
    items: [
      { name: 'NOEVA', tag: '个人 · 已上线', rarity: '★★★', desc: '记思路、复盘自己的 App。第一次生产部署已上线。', stack: ['Next.js', 'Vercel', 'Neon'] },
      { name: 'GeeGeeKing', tag: '个人 · 开发中', rarity: '★★', desc: '像素风桌面待办小组件，正在用 Tauri 做成桌面安装包。', stack: ['Tauri', 'React'] },
      { name: '课堂计分小程序', tag: '接单', rarity: '★', desc: '老师上课用的计分板，加分时有动画。', stack: ['小程序'] },
      { name: 'AI 出图工具 / 教师 Agent', tag: '上班', rarity: '★★', desc: '面向普通用户的出图工具，以及给老师用的智能助手。', stack: ['React', 'TypeScript'] }
    ]
  },
  stack: {
    title: '技术栈',
    kicker: 'EQUIPMENT / 装备栏',
    summary: '书架就是装备栏，图标 + 原名，想加多少个都行。',
    note: '占位：下面 14 个图标只是示意，真实清单要你给。图标建议最终换成 simple-icons 或 devicon 的官方 SVG。',
    items: STACK
  },
  awards: {
    title: '获奖',
    kicker: 'ACHIEVEMENT / 成就',
    summary: '显示器上方的奖杯架，只放最有含金量的几座。',
    note: '占位：只放最有含金量的，建议不超过 5 个。',
    items: [
      { name: '奖项名称占位 01', year: '2025', org: '颁发机构占位', tier: '金' },
      { name: '奖项名称占位 02', year: '2024', org: '颁发机构占位', tier: '银' },
      { name: '奖项名称占位 03', year: '2024', org: '颁发机构占位', tier: '铜' },
      { name: '奖项名称占位 04', year: '2023', org: '颁发机构占位', tier: '优' }
    ]
  },
  resume: {
    title: '简历速览',
    kicker: 'DOCUMENT / 一页纸',
    summary: '桌角那份黄色文件夹，就是给只想看干货的人准备的一页纸。',
    name: 'Your Name',
    role: '前端开发 · 独立产品制作者',
    contact: ['邮箱占位', 'GitHub 占位', '城市占位'],
    sections: [
      { heading: '技能', body: 'React / Next.js / TypeScript / Tailwind CSS / Node.js / Tauri（占位，按真实情况改）' },
      { heading: '项目', body: 'NOEVA（已上线）· GeeGeeKing（开发中）· 课堂计分小程序 · AI 出图工具与教师 Agent' },
      { heading: '获奖', body: '奖项占位 01 / 02 / 03 / 04' },
      { heading: '教育', body: '占位：学校、专业、时间' }
    ]
  },
  now: {
    title: '近况',
    kicker: 'STATUS / 存档点',
    summary: '床这一带是最近的生活存档点。',
    items: [
      { date: '2026.12', text: '占位：最近在忙什么。' },
      { date: '2026.11', text: 'NOEVA 第一次生产部署上线了。' },
      { date: '2026.10', text: '在研究用 Tauri 把 GeeGeeKing 做成桌面安装包。' }
    ]
  },
  dog: {
    title: '萨摩耶',
    kicker: 'COMPANION / 伙伴',
    summary: '地上那团白色就是它。',
    name: '名字占位',
    lines: [
      '占位：它叫什么、几岁、什么性格。',
      '占位：它最喜欢做的事。',
      '占位：一个只有你知道的小习惯。'
    ]
  },
  photos: {
    title: '摄影',
    kicker: 'GALLERY / 阳台取景',
    summary: '阳台栏杆上挂着的照片，就是我随手拍的。',
    note: '占位：这里放你的手机摄影作品。Demo 里用渐变色块代替。',
    items: [
      { title: '占位 01', tone: 'linear-gradient(135deg,#4be1c3,#8b7cff)' },
      { title: '占位 02', tone: 'linear-gradient(135deg,#ffd23f,#ff6b9d)' },
      { title: '占位 03', tone: 'linear-gradient(135deg,#8b7cff,#ff6b9d)' },
      { title: '占位 04', tone: 'linear-gradient(135deg,#4ba3ff,#4be1c3)' },
      { title: '占位 05', tone: 'linear-gradient(135deg,#ff6b9d,#ffd23f)' },
      { title: '占位 06', tone: 'linear-gradient(135deg,#2f2c60,#8b7cff)' }
    ]
  }
};

export const PERIOD_LABEL = {
  day: { name: '白天 · 职业的我', hint: '白天模式：书桌、书架、奖杯架、简历这些「工作面」会被点亮。' },
  night: { name: '夜晚 · 生活的我', hint: '夜晚模式：阳台、狗、床、墙上的画像这些「生活面」会被点亮。' }
};
