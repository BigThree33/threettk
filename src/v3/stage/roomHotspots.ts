import type { PanelKey } from '../types';

export type RoomActionId =
  | PanelKey
  | 'chair'
  | 'lamp'
  | 'fairy'
  | 'floorLamp'
  | 'window'
  | 'samoyed'
  | 'ball'
  | 'coffee'
  | 'vinyl';

export type CursorKind =
  | 'code'
  | 'read'
  | 'note'
  | 'art'
  | 'tools'
  | 'trophy'
  | 'phone'
  | 'desk'
  | 'lamp'
  | 'weather'
  | 'pet'
  | 'ball'
  | 'coffee'
  | 'music';

export interface RoomHotspot {
  id: RoomActionId;
  kind: 'panel' | 'scene' | 'interact';
  label: string;
  sublabel: string;
  objectName: string;
  cursor: CursorKind;
  /** 基于 1344×756 房间原画的多边形轮廓点（可多组，例如分散在屏幕边缘的便利贴） */
  polygons: string[];
  /** 提示牌与光点指引锚点（1344×756 坐标） */
  anchor: { x: number; y: number };
  /** 打开面板时镜头推近聚焦的变换（让对应物品落在屏幕左侧留白黄金区） */
  focus?: { scale: number; tx: number; ty: number };
}

/**
 * 1344×756 房间精准多边形轮廓热区（基于网格实测描边）
 * 悬停时沿着真实轮廓亮起手绘柔光描边，平时隐藏不打扰画面。
 */
export const ROOM_HOTSPOTS: RoomHotspot[] = [
  {
    id: 'projects',
    kind: 'panel',
    label: '作品与终端 · ThreeOS',
    sublabel: '点亮桌面显示器，浏览作品、敲终端、看 GitHub 动态',
    objectName: '桌面显示器',
    cursor: 'code',
    polygons: ['684,313 857,323 858,433 684,412'],
    anchor: { x: 770, y: 368 },
    focus: { scale: 1.34, tx: -11, ty: 2 },
  },
  {
    id: 'notes',
    kind: 'panel',
    label: '便利贴墙 · 碎碎念',
    sublabel: '翻看近期碎碎念，也可以贴一张你的访客便利贴',
    objectName: '显示器便利贴',
    cursor: 'note',
    polygons: [
      '848,334 872,336 870,388 846,386',
      '691,408 737,414 734,439 688,432',
      '825,425 852,429 849,451 822,447',
    ],
    anchor: { x: 862, y: 356 },
    focus: { scale: 1.38, tx: -13, ty: 4 },
  },
  {
    id: 'blog',
    kind: 'panel',
    label: '个人博客 · 手账本',
    sublabel: '翻开皮质手账，阅读 Markdown 长文与笔记',
    objectName: '皮质手账本',
    cursor: 'read',
    polygons: ['806,491 849,466 916,480 882,519 834,511'],
    anchor: { x: 862, y: 492 },
    focus: { scale: 1.38, tx: -13, ty: -8 },
  },
  {
    id: 'resume',
    kind: 'panel',
    label: '一页纸简历',
    sublabel: '翻开螺旋便签本，速览经历与一键打印 PDF',
    objectName: '螺旋便签本',
    cursor: 'read',
    polygons: ['597,458 634,436 677,444 641,472'],
    anchor: { x: 636, y: 454 },
    focus: { scale: 1.32, tx: -9, ty: -6 },
  },
  {
    id: 'about',
    kind: 'panel',
    label: '关于我',
    sublabel: '墙上装裱海报里的个人故事与创作原则',
    objectName: '左墙装裱海报',
    cursor: 'art',
    polygons: ['68,147 184,157 184,311 68,314'],
    anchor: { x: 126, y: 230 },
    focus: { scale: 1.34, tx: 12, ty: 9 },
  },
  {
    id: 'uses',
    kind: 'panel',
    label: '技术栈 · 装备 · 书影',
    sublabel: '挂在原木洞洞板上的开发武器库与书影音清单',
    objectName: '原木洞洞板',
    cursor: 'tools',
    polygons: ['785,162 962,152 962,299 785,296'],
    anchor: { x: 874, y: 226 },
    focus: { scale: 1.38, tx: -13, ty: 10 },
  },
  {
    id: 'awards',
    kind: 'panel',
    label: '荣誉与里程碑',
    sublabel: '原木窄隔板上的小小奖杯与阶段记录',
    objectName: '奖杯隔板',
    cursor: 'trophy',
    polygons: ['575,176 752,176 752,258 575,258'],
    anchor: { x: 664, y: 214 },
    focus: { scale: 1.34, tx: -9, ty: 10 },
  },
  {
    id: 'contact',
    kind: 'panel',
    label: '联系我 · Now',
    sublabel: '拿起充电手机，对话式了解近况与联系方式',
    objectName: '桌面充电手机',
    cursor: 'phone',
    polygons: ['917,420 947,424 940,476 908,471'],
    anchor: { x: 929, y: 446 },
    focus: { scale: 1.4, tx: -13, ty: -5 },
  },

  /* -------------------------------- 二级视角：坐近书桌 -------------------------------- */
  {
    id: 'chair',
    kind: 'scene',
    label: '坐到书桌前',
    sublabel: '拉近切换至书桌正视特写，细看屏幕、键盘与手账',
    objectName: '书桌转椅',
    cursor: 'desk',
    polygons: ['522,442 606,449 652,538 726,568 722,626 650,672 586,628 525,584'],
    anchor: { x: 604, y: 552 },
  },

  /* -------------------------------- 活态环境与彩蛋物品 -------------------------------- */
  {
    id: 'lamp',
    kind: 'interact',
    label: '黄铜台灯',
    sublabel: '点击单独开 / 关书桌暖灯（带清脆开关声）',
    objectName: '复古银行家台灯',
    cursor: 'lamp',
    polygons: ['572,338 643,325 656,358 625,367 624,414 644,436 586,438 594,412 604,369 582,366'],
    anchor: { x: 612, y: 365 },
  },
  {
    id: 'fairy',
    kind: 'interact',
    label: '床头串灯',
    sublabel: '点击切换：常亮 → 轻柔呼吸 → 关闭',
    objectName: '暖光氛围串灯',
    cursor: 'lamp',
    polygons: ['4,344 134,374 266,286 368,328 452,296 456,374 372,354 266,316 136,400 4,370'],
    anchor: { x: 266, y: 312 },
  },
  {
    id: 'floorLamp',
    kind: 'interact',
    label: '角落落地灯',
    sublabel: '点击开关右侧落地暖灯',
    objectName: '布艺落地灯',
    cursor: 'lamp',
    polygons: ['1274,308 1344,306 1344,414 1270,406'],
    anchor: { x: 1308, y: 358 },
  },
  {
    id: 'window',
    kind: 'interact',
    label: '窗外天气',
    sublabel: '点击切换窗外天气：细雨 → 雷雨 → 晴朗',
    objectName: '右侧大飘窗',
    cursor: 'weather',
    polygons: ['1040,100 1254,90 1254,448 1040,434'],
    anchor: { x: 1148, y: 248 },
  },
  {
    id: 'samoyed',
    kind: 'interact',
    label: '摸摸萨摩耶',
    sublabel: '叫醒打盹的小家伙，看它抬头微笑摇尾巴',
    objectName: '地毯上的萨摩耶',
    cursor: 'pet',
    polygons: ['202,638 258,590 348,582 418,608 438,672 380,694 276,698 206,690'],
    anchor: { x: 326, y: 632 },
  },
  {
    id: 'ball',
    kind: 'interact',
    label: '丢小球',
    sublabel: '把地毯上的小球抛出去逗一逗萨摩耶',
    objectName: '玩具小球',
    cursor: 'ball',
    polygons: ['318,684 344,678 356,698 342,718 318,714 310,696'],
    anchor: { x: 334, y: 698 },
  },
  {
    id: 'coffee',
    kind: 'interact',
    label: '意式咖啡角',
    sublabel: '点击现磨萃取一杯热咖啡（完整研磨与蒸汽动效）',
    objectName: '意式咖啡机',
    cursor: 'coffee',
    polygons: ['1020,388 1108,388 1110,516 1152,482 1170,518 1118,532 1018,522'],
    anchor: { x: 1068, y: 454 },
  },
  {
    id: 'vinyl',
    kind: 'interact',
    label: '黑胶唱机 · 混音台',
    sublabel: '切换三张唱片并独立调节音乐、雨声与环境音',
    objectName: '复古黑胶唱机',
    cursor: 'music',
    polygons: ['408,430 512,434 516,492 404,486'],
    anchor: { x: 460, y: 460 },
  },
];

/** 为不同物品提供细腻的 SVG 情境光标 */
export function getCursorCss(kind: CursorKind | null): string {
  if (!kind) return 'default';
  const glyphMap: Record<CursorKind, string> = {
    code: '💻',
    read: '📖',
    note: '📌',
    art: '🖼️',
    tools: '🔧',
    trophy: '🏆',
    phone: '📱',
    desk: '🪑',
    lamp: '💡',
    weather: '🌦️',
    pet: '🐾',
    ball: '🎾',
    coffee: '☕',
    music: '🎵',
  };
  const glyph = glyphMap[kind];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"><circle cx="16" cy="16" r="14" fill="rgba(26,20,16,0.78)" stroke="rgba(244,199,124,0.85)" stroke-width="1.5"/><text x="16" y="21" text-anchor="middle" font-size="14">${glyph}</text></svg>`;
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}") 16 16, pointer`;
}
