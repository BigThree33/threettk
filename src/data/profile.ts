export type DrawerKey =
  | 'projects'
  | 'about'
  | 'skills'
  | 'awards'
  | 'resume'
  | 'contact';

export type EggKey = 'lamp' | 'samoyed' | 'coffee' | 'vinyl';

export type TimeMode = 'night' | 'day';

export interface HotspotConfig {
  id: DrawerKey | EggKey;
  kind: 'drawer' | 'egg';
  label: string;
  objectName: string;
  hint: string;
  /** 百分比坐标（基于 16:9 房间画布），生成实图后按真实像素位置精确校准 */
  x: number;
  y: number;
  /** 可选可点击热区宽高（百分比），提升点选容错 */
  w?: number;
  h?: number;
}

export interface ProjectItem {
  id: string;
  name: string;
  status: '已上线' | '迭代中' | '开源实验';
  tagline: string;
  description: string;
  techStack: string[];
  year: string;
  liveUrl?: string;
  repoUrl?: string;
  highlight?: string;
}

export interface SkillGroup {
  category: string;
  subtitle: string;
  items: {
    name: string;
    level: '主力' | '熟练' | '常用';
    note?: string;
  }[];
}

export interface AwardItem {
  id: string;
  title: string;
  issuer: string;
  year: string;
  rank: string;
  summary: string;
}

export interface ExperienceItem {
  period: string;
  role: string;
  org: string;
  bullets: string[];
}

export const PROFILE_DATA = {
  owner: {
    name: 'Threeee33',
    handle: '@BigThree33',
    title: '前端工程师 · 独立产品与交互创作者',
    location: '中国 · 在线创作中',
    statusText: '正在打磨有趣又有温度的数字产品',
    email: 'Threeee33@outlook.com',
    github: 'https://github.com/BigThree33',
    tagline: '把代码写得像一间暖灯常亮的小房间——既有工程的克制，也有生活的温度。',
    bioParagraphs: [
      '你好，欢迎推开这扇窗来到我的小房间。我是一名热爱界面细节与交互叙事的开发者，长期深耕现代 Web 前端、AI 应用落地与独立小产品。',
      '相比冰冷的参数清单，我更喜欢用有温度的视觉和顺手的交互去表达想法：无论是一个服务真实场景的小工具，还是像眼前这样一间可以四处点点看的数字房间。',
      '工作之外，喜欢折腾桌面美学、听着黑胶 Lo-fi 喝一杯意式咖啡，还有和家里那只毛茸茸的萨摩耶一起发呆。',
    ],
    principles: [
      { title: '体验优先', desc: '动效与视觉永远服务于情绪与清晰度，克制但不平庸。' },
      { title: '快速闭环', desc: '先做出真正可用、好玩的 V1，再在真实反馈里持续打磨。' },
      { title: '保持好奇', desc: '把前沿 AI 能力揉进具体生活和工作流，做趁手的数字工具。' },
    ],
    hobbies: ['桌面美学', '意式咖啡', '黑胶 Lo-fi', '独立产品', '萨摩耶铲屎官'],
  },

  projects: [
    {
      id: 'room-portfolio',
      name: 'Warm Room — 交互式个人空间',
      status: '迭代中',
      year: '2026',
      tagline: '温暖厚涂 2D 多图层穿窗推进 × 昼夜光影切换个人主页',
      description:
        '以「真实有人住的温暖单间」为起点，结合多图层滚动景深推进、昼夜光影切换与房间活态小彩蛋，将个人作品集重构为一次可探索的拜访体验。',
      techStack: ['React', 'TypeScript', 'Vite', 'GSAP', 'Lenis'],
      repoUrl: 'https://github.com/BigThree33/threettk',
      highlight: '纯 2D 高精原画分层 + 轻量 Web Audio 氛围音效',
    },
    {
      id: 'ai-workspace',
      name: 'AI 创意协作工作台（占位示例）',
      status: '已上线',
      year: '2026',
      tagline: '面向创作者与教学场景的轻量 AI 工作流与出图辅助工具',
      description:
        '整合多模态提示词编排、一致性出图迭代与结构化结果沉淀，帮助非技术用户把复杂生成流程变成直观的点选体验。（可随时替换为你的真实项目详情）',
      techStack: ['React', 'TypeScript', 'Next.js', 'Tailwind CSS', 'LLM API'],
      highlight: '流式交互体验 + 模板化工作流',
    },
    {
      id: 'classroom-miniapp',
      name: '轻量效率与互动小程序（占位示例）',
      status: '已上线',
      year: '2025',
      tagline: '开箱即用的轻量互动计分与日常协作工具',
      description:
        '针对高频小场景打磨的极简产品，主打零学习成本、流畅反馈动效与稳定的数据同步。（后续可在 src/data/profile.ts 中直接替换真实项目链接）',
      techStack: ['TypeScript', 'React', 'Node.js', 'Canvas'],
      highlight: '极速首屏启动 + 高频场景微交互',
    },
    {
      id: 'creative-lab',
      name: 'Creative Web Lab 动效实验库（占位示例）',
      status: '开源实验',
      year: '2025',
      tagline: '收集视差叙事、微交互组件与着色器氛围实验的小型画廊',
      description:
        '把日常探索过的滚动叙事、光影粒子、复古界面与组件动效整理为可复用的轻量 Demo，持续沉淀前端手感。',
      techStack: ['GSAP', 'Three.js', 'CSS Houdini', 'Web Audio'],
      repoUrl: 'https://github.com/BigThree33',
      highlight: '注重性能预算与移动端适配',
    },
  ] as ProjectItem[],

  skills: [
    {
      category: '前端核心与交互',
      subtitle: '日常吃饭的家伙，追求丝滑帧率与代码可维护性',
      items: [
        { name: 'React / Next.js', level: '主力', note: '组件架构与复杂交互状态管理' },
        { name: 'TypeScript', level: '主力', note: '严格类型建模与工程约束' },
        { name: 'Vite / 现代构建体系', level: '主力', note: '极速开发与产物体积优化' },
        { name: 'GSAP / Lenis / Framer Motion', level: '熟练', note: '滚动叙事与自然阻尼动效' },
        { name: 'Tailwind CSS / CSS 架构', level: '主力', note: '高还原设计系统与响应式布局' },
      ],
    },
    {
      category: '工程化与全栈能力',
      subtitle: '让独立产品从想法顺畅跑通到线上部署',
      items: [
        { name: 'Node.js / REST & Stream API', level: '熟练', note: 'BFF 层、流式响应与工具脚本' },
        { name: 'Git / CI-CD / Vercel', level: '主力', note: '自动化预览部署与版本管理' },
        { name: 'Web Audio / Canvas 2D', level: '常用', note: '轻量化氛围音效与粒子渲染' },
        { name: '性能优化与可访问性', level: '熟练', note: '首屏加载、图片策略与键盘交互' },
      ],
    },
    {
      category: 'AI 应用与创意工具链',
      subtitle: '善用前沿工具放大个人创造力半径',
      items: [
        { name: 'AI Agent & Prompt 编排', level: '熟练', note: '将大模型融入真实工作流' },
        { name: '视觉生成与一致性工作流', level: '常用', note: '插画分镜、状态图与素材整合' },
        { name: '产品原型与体验设计', level: '熟练', note: '从交互草图到最终细节落地' },
      ],
    },
  ] as SkillGroup[],

  awards: [
    {
      id: 'award-1',
      title: '前端创意与产品开发竞赛奖项（占位）',
      issuer: '主办机构 / 赛事名称',
      year: '2026',
      rank: '一等奖',
      summary: '负责核心交互设计与前端工程落地，作品以流畅体验与高完成度获得评委认可。（可在 profile.ts 替换为真实奖项）',
    },
    {
      id: 'award-2',
      title: '优秀开源 / 独立作品推荐（占位）',
      issuer: '开发者社区 / 评选活动',
      year: '2025',
      rank: '精选作品',
      summary: '因独特的视觉氛围与轻量化工程实现获得社区推荐与关注。',
    },
    {
      id: 'award-3',
      title: '年度突出贡献 / 最佳实践奖（占位）',
      issuer: '团队 / 学校 / 机构名称',
      year: '2024',
      rank: '年度荣誉',
      summary: '主导核心模块重构与体验升级，显著提升页面流畅度与研发交付效率。',
    },
  ] as AwardItem[],

  resume: {
    summary:
      '注重工程质量与设计表达的前端开发者，擅长 React + TypeScript 生态、现代滚动交互叙事与 AI 产品快速落地，能够独立完成从交互原型、视觉质感把控到线上部署的全链路交付。',
    highlights: [
      'React / Next.js / TypeScript 深度实践',
      '高质感交互动效与性能平衡（GSAP / Lenis / Canvas）',
      'AI 应用与独立产品从 0 到 1 落地经验',
    ],
    experiences: [
      {
        period: '2024 — 至今',
        role: '前端开发工程师 / 独立产品实践（占位）',
        org: '你的当前团队或独立创作阶段',
        bullets: [
          '主导核心 Web 应用前端架构与交互体验打磨，推动设计系统落地。',
          '探索 AI 辅助创作工具与多模态交互界面，完成多个项目从 0 到 1 上线。',
          '持续优化首屏加载与动效帧率，兼顾桌面端表现力与移动端流畅度。',
        ],
      },
      {
        period: '2022 — 2024',
        role: '前端开发 / 项目核心成员（占位）',
        org: '过往公司 / 工作室 / 实验室',
        bullets: [
          '负责多端业务页面与数据可视化模块开发，建立规范化组件库。',
          '参与产品体验评审，通过微交互和性能调优提升用户留存与满意度。',
        ],
      },
    ] as ExperienceItem[],
    education: {
      period: '2019 — 2023（占位）',
      school: '你的毕业院校',
      major: '计算机科学与技术 / 软件工程 / 相关专业',
    },
  },

  contact: {
    greeting: '无论是前端合作、有趣的产品想法，还是单纯聊聊咖啡和萨摩耶，都很欢迎来信。',
    responseTime: '通常在 24 小时内回复',
    socials: [
      {
        name: 'Email',
        value: 'Threeee33@outlook.com',
        href: 'mailto:Threeee33@outlook.com',
        copyable: true,
        note: '最推荐的联系方式',
      },
      {
        name: 'GitHub',
        value: 'github.com/BigThree33',
        href: 'https://github.com/BigThree33',
        copyable: false,
        note: '查看开源代码与实验项目',
      },
    ],
  },

  easterEggs: {
    samoyedMessages: [
      '汪！欢迎来做客 🐾',
      '摸摸头，今天也辛苦啦 ♥',
      '尾巴摇成小风扇了～',
      '在这儿陪你写一会儿代码 ☁️',
    ],
    coffeeMessage: '续命 +1',
  },
};

/**
 * 房间热区精准坐标配置（基于 room-night.jpg / room-day.jpg 16:9 画面实测校准）
 */
export const ROOM_HOTSPOTS: HotspotConfig[] = [
  {
    id: 'projects',
    kind: 'drawer',
    label: '代表项目',
    objectName: '桌面显示器',
    hint: '查看线上作品与实验项目',
    x: 54.0,
    y: 43.5,
    w: 15.0,
    h: 17.5,
  },
  {
    id: 'about',
    kind: 'drawer',
    label: '关于我',
    objectName: '墙上海报',
    hint: '个人故事与创作理念',
    x: 34.4,
    y: 28.5,
    w: 10.2,
    h: 23.0,
  },
  {
    id: 'skills',
    kind: 'drawer',
    label: '技术栈',
    objectName: '原木洞洞板',
    hint: '顺手的开发武器库',
    x: 72.6,
    y: 29.8,
    w: 14.5,
    h: 21.0,
  },
  {
    id: 'awards',
    kind: 'drawer',
    label: '获奖成就',
    objectName: '原木窄隔板',
    hint: '一路走来的小里程碑',
    x: 54.0,
    y: 22.8,
    w: 17.5,
    h: 11.0,
  },
  {
    id: 'resume',
    kind: 'drawer',
    label: '一页纸简历',
    objectName: '皮质手账本',
    hint: '快速浏览履历与核心能力',
    x: 64.2,
    y: 57.5,
    w: 8.6,
    h: 6.5,
  },
  {
    id: 'contact',
    kind: 'drawer',
    label: '联系我',
    objectName: '桌面手机',
    hint: '邮箱一键复制与社交链接',
    x: 65.2,
    y: 49.8,
    w: 4.5,
    h: 6.8,
  },
  {
    id: 'lamp',
    kind: 'egg',
    label: '昼夜台灯',
    objectName: '复古暖光台灯',
    hint: '切换深夜暖灯 / 清晨暖阳',
    x: 42.6,
    y: 47.0,
    w: 6.8,
    h: 15.5,
  },
  {
    id: 'samoyed',
    kind: 'egg',
    label: '萨摩耶',
    objectName: '毛绒地毯上的萨摩耶',
    hint: '摸一摸小家伙',
    x: 30.8,
    y: 81.5,
    w: 18.0,
    h: 20.0,
  },
  {
    id: 'coffee',
    kind: 'egg',
    label: '咖啡机',
    objectName: '意式咖啡机',
    hint: '来一杯热咖啡',
    x: 82.2,
    y: 47.5,
    w: 8.5,
    h: 15.5,
  },
  {
    id: 'vinyl',
    kind: 'egg',
    label: '黑胶唱机',
    objectName: '复古黑胶唱机',
    hint: '播放 / 暂停温暖 Lo-fi 氛围音',
    x: 32.8,
    y: 54.2,
    w: 9.2,
    h: 13.0,
  },
];
