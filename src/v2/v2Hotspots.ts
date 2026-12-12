import type { DrawerKey, EggKey } from '../data/profile';

export interface V2HotspotConfig {
  id: DrawerKey | EggKey;
  kind: 'drawer' | 'egg';
  /** 悬浮主标题：展示该物品代表的个人维度或互动意义 */
  label: string;
  /** 悬浮副文案：不描述家具名称，只介绍对应的个人内容或互动体验 */
  tooltipDesc: string;
  /** 底部状态栏悬停提示 */
  hint: string;
  /** 基于 V2 16:9 斜角转角书房原画的精准百分比坐标（高光点圆心） */
  x: number;
  y: number;
  /** 期望的圆形点击半径（px），运行时会根据相邻高光点实际像素距离自动收紧防冲突 */
  hitRadius: number;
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
    label: '做过的项目',
    tooltipDesc: '上线作品、个人实验与正在打磨的产品',
    hint: '查看做过的代表项目与实验作品',
    x: 57.4,
    y: 49.0,
    hitRadius: 82,
    focus: { scale: 1.24, tx: -12, ty: 2 },
  },
  {
    id: 'about',
    kind: 'drawer',
    label: '关于我',
    tooltipDesc: '个人简介、创作理念与最近想法',
    hint: '了解我的个人故事、原则与兴趣标签',
    x: 9.4,
    y: 30.2,
    hitRadius: 86,
    focus: { scale: 1.22, tx: 16, ty: 10 },
  },
  {
    id: 'skills',
    kind: 'drawer',
    label: '技术栈',
    tooltipDesc: '前后端开发、工程化与 AI Agent 工具',
    hint: '查看顺手的技术栈与开发武器库',
    x: 65.0,
    y: 30.5,
    hitRadius: 80,
    focus: { scale: 1.25, tx: -16, ty: 12 },
  },
  {
    id: 'awards',
    kind: 'drawer',
    label: '荣誉与成就',
    tooltipDesc: '拿过的奖项荣誉与阶段性里程碑',
    hint: '翻看一路走来的奖项与里程碑',
    x: 49.8,
    y: 29.2,
    hitRadius: 76,
    focus: { scale: 1.26, tx: -8, ty: 13 },
  },
  {
    id: 'resume',
    kind: 'drawer',
    label: '履历与学历',
    tooltipDesc: '个人经历、教育背景与核心能力',
    hint: '一页速览工作实践经历与学历背景',
    x: 64.6,
    y: 65.2,
    hitRadius: 68,
    focus: { scale: 1.28, tx: -15, ty: -8 },
  },
  {
    id: 'contact',
    kind: 'drawer',
    label: '联系我',
    tooltipDesc: '邮箱、GitHub 与合作交流入口',
    hint: '一键复制邮箱或通过社交主页联系我',
    x: 69.1,
    y: 59.2,
    hitRadius: 64,
    focus: { scale: 1.28, tx: -18, ty: -4 },
  },
  {
    id: 'lamp',
    kind: 'egg',
    label: '昼夜氛围',
    tooltipDesc: '切换深夜暖灯 / 清晨暖阳心情',
    hint: '切换房间昼夜光影与氛围',
    x: 45.2,
    y: 49.8,
    hitRadius: 68,
  },
  {
    id: 'samoyed',
    kind: 'egg',
    label: '生活陪伴',
    tooltipDesc: '日常治愈瞬间 · 戳一戳互动',
    hint: '轻轻摸一摸，触发治愈小彩蛋',
    x: 24.4,
    y: 85.2,
    hitRadius: 92,
  },
  {
    id: 'coffee',
    kind: 'egg',
    label: '续命日常',
    tooltipDesc: '写代码必备能量补给 · 点一下',
    hint: '来一份开发续命能量补给',
    x: 79.8,
    y: 61.2,
    hitRadius: 74,
  },
  {
    id: 'vinyl',
    kind: 'egg',
    label: '写代码 BGM',
    tooltipDesc: '播放 / 暂停雨夜 Lo-fi 专注音乐',
    hint: '开启或暂停写代码时的专注 BGM',
    x: 34.4,
    y: 61.5,
    hitRadius: 72,
  },
];

/**
 * 基于房间画布当前真实像素尺寸，计算每个高光点安全且互不重叠的圆形点击半径。
 * 任意两点 i, j 满足 r_i + r_j <= distance(i, j) - minGap，确保临近热区绝不冲突。
 */
export function computeSafeHotspotRadii(
  spots: V2HotspotConfig[],
  canvasWidth: number,
  canvasHeight: number,
  minGap = 10,
): Record<string, number> {
  const safeWidth = Math.max(canvasWidth, 320);
  const safeHeight = Math.max(canvasHeight, 180);

  const coords = spots.map((spot) => ({
    id: spot.id,
    desired: spot.hitRadius,
    px: (spot.x / 100) * safeWidth,
    py: (spot.y / 100) * safeHeight,
  }));

  const radii: Record<string, number> = {};

  for (let i = 0; i < coords.length; i += 1) {
    const cur = coords[i];
    let minHalfDist = Infinity;

    for (let j = 0; j < coords.length; j += 1) {
      if (i === j) continue;
      const other = coords[j];
      const dist = Math.hypot(cur.px - other.px, cur.py - other.py);
      const maxAllowed = (dist - minGap) / 2;
      if (maxAllowed < minHalfDist) {
        minHalfDist = maxAllowed;
      }
    }

    const clamped = Math.min(cur.desired, Math.floor(minHalfDist));
    radii[cur.id] = Math.max(18, clamped);
  }

  return radii;
}
