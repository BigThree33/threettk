import type { DrawerKey, EggKey } from '../data/profile';

export interface V2HotspotConfig {
  id: DrawerKey | EggKey;
  kind: 'drawer' | 'egg';
  label: string;
  objectName: string;
  hint: string;
  /** 基于 V2 16:9 斜角转角书房原画的精准百分比坐标 */
  x: number;
  y: number;
  w: number;
  h: number;
  /** 点击抽屉物品时的镜头推近聚焦目标（让物体优雅落在抽屉左侧黄金区） */
  focus?: {
    scale: number;
    /** 焦点在房间内的百分比坐标 */
    tx: number;
    ty: number;
  };
}

export const V2_ROOM_HOTSPOTS: V2HotspotConfig[] = [
  {
    id: 'projects',
    kind: 'drawer',
    label: '代表项目',
    objectName: '桌面宽屏显示器',
    hint: '推近屏幕查看代表作品与实验项目',
    x: 57.4,
    y: 49.0,
    w: 13.8,
    h: 16.5,
    focus: { scale: 1.24, tx: -12, ty: 2 },
  },
  {
    id: 'about',
    kind: 'drawer',
    label: '关于我',
    objectName: '左墙装裱海报',
    hint: '关于这间小屋的主人与创作理念',
    x: 9.4,
    y: 30.2,
    w: 9.2,
    h: 22.0,
    focus: { scale: 1.22, tx: 16, ty: 10 },
  },
  {
    id: 'skills',
    kind: 'drawer',
    label: '技术栈',
    objectName: '原木洞洞板',
    hint: '推近工具墙查看顺手开发武器库',
    x: 65.0,
    y: 30.5,
    w: 13.0,
    h: 19.5,
    focus: { scale: 1.25, tx: -16, ty: 12 },
  },
  {
    id: 'awards',
    kind: 'drawer',
    label: '获奖成就',
    objectName: '原木窄隔板',
    hint: '一路走来的小小里程碑',
    x: 49.8,
    y: 29.2,
    w: 14.0,
    h: 11.5,
    focus: { scale: 1.26, tx: -8, ty: 13 },
  },
  {
    id: 'resume',
    kind: 'drawer',
    label: '一页纸简历',
    objectName: '皮质手账本',
    hint: '翻开手账快速浏览履历与核心能力',
    x: 64.6,
    y: 65.2,
    w: 8.8,
    h: 7.4,
    focus: { scale: 1.28, tx: -15, ty: -8 },
  },
  {
    id: 'contact',
    kind: 'drawer',
    label: '联系我',
    objectName: '桌面充电手机',
    hint: '一键复制邮箱与社交链接',
    x: 69.1,
    y: 59.2,
    w: 4.4,
    h: 7.4,
    focus: { scale: 1.28, tx: -18, ty: -4 },
  },
  {
    id: 'lamp',
    kind: 'egg',
    label: '昼夜台灯',
    objectName: '复古黄铜台灯',
    hint: '切换深夜雨夜暖灯 / 清晨暖阳',
    x: 45.2,
    y: 49.8,
    w: 6.4,
    h: 16.0,
  },
  {
    id: 'samoyed',
    kind: 'egg',
    label: '萨摩耶',
    objectName: '打盹中的萨摩耶',
    hint: '轻轻摸一摸叫醒小家伙',
    x: 24.4,
    y: 85.2,
    w: 17.5,
    h: 18.0,
  },
  {
    id: 'coffee',
    kind: 'egg',
    label: '咖啡机',
    objectName: '窗边意式咖啡机',
    hint: '现磨一杯热拿铁',
    x: 79.8,
    y: 61.2,
    w: 8.8,
    h: 17.5,
  },
  {
    id: 'vinyl',
    kind: 'egg',
    label: '黑胶唱机',
    objectName: '床头复古黑胶唱机',
    hint: '播放 / 暂停雨夜 Lo-fi 黑胶音乐',
    x: 34.4,
    y: 61.5,
    w: 9.0,
    h: 12.5,
  },
];
