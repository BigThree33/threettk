import type { PanelKey } from '../types';
import type { CursorKind } from './roomHotspots';

export type DeskActionId = PanelKey | 'terminal' | 'lamp' | 'speaker';

export interface DeskHotspot {
  id: DeskActionId;
  label: string;
  sublabel: string;
  cursor: CursorKind;
  polygons: string[];
  anchor: { x: number; y: number };
}

/**
 * 1344×756 书桌正视特写（desk-night.webp / desk-day.webp）精准多边形热区
 */
export const DESK_HOTSPOTS: DeskHotspot[] = [
  {
    id: 'projects',
    label: '点亮 ThreeOS 桌面',
    sublabel: '进入桌面显示器浏览作品集、终端与 GitHub 动态',
    cursor: 'code',
    polygons: ['424,174 919,174 919,450 424,450'],
    anchor: { x: 672, y: 312 },
  },
  {
    id: 'notes',
    label: '显示器便利贴',
    sublabel: '查看碎碎念或给书房留一张便利贴',
    cursor: 'note',
    polygons: [
      '904,210 950,210 946,318 902,318',
      '458,434 570,434 568,482 456,480',
      '825,434 872,434 870,482 823,480',
    ],
    anchor: { x: 928, y: 266 },
  },
  {
    id: 'terminal',
    label: '机械键盘 · 直进终端',
    sublabel: '敲两下键盘，直接打开 ThreeOS 交互终端',
    cursor: 'code',
    polygons: ['518,563 812,563 812,642 518,642'],
    anchor: { x: 664, y: 602 },
  },
  {
    id: 'resume',
    label: '螺旋便签本 · 简历',
    sublabel: '翻开一页纸简历，支持直接打印保存 PDF',
    cursor: 'read',
    polygons: ['346,564 478,564 476,660 344,658'],
    anchor: { x: 412, y: 610 },
  },
  {
    id: 'blog',
    label: '皮质手账本 · 博客',
    sublabel: '翻开手账本阅读全部 Markdown 博客文章',
    cursor: 'read',
    polygons: ['972,548 1272,554 1262,684 968,662'],
    anchor: { x: 1120, y: 614 },
  },
  {
    id: 'contact',
    label: '桌面充电手机',
    sublabel: '查看对话式名片、近况 Now 与联系方式',
    cursor: 'phone',
    polygons: ['1088,402 1196,404 1194,546 1086,542'],
    anchor: { x: 1142, y: 472 },
  },
  {
    id: 'lamp',
    label: '黄铜银行家台灯',
    sublabel: '拉一下灯绳，单独开 / 关书桌暖灯',
    cursor: 'lamp',
    polygons: ['120,224 362,224 362,566 146,566 146,356 120,310'],
    anchor: { x: 242, y: 318 },
  },
  {
    id: 'speaker',
    label: '桌面小音箱 · 调音台',
    sublabel: '打开黑胶唱片与窗外雨声混音台',
    cursor: 'music',
    polygons: ['950,422 1054,424 1054,530 950,528'],
    anchor: { x: 1002, y: 476 },
  },
  {
    id: 'awards',
    label: '隔板奖杯 · 荣誉',
    sublabel: '查看奖项荣誉与阶段里程碑',
    cursor: 'trophy',
    polygons: ['0,0 336,0 336,180 0,180'],
    anchor: { x: 168, y: 84 },
  },
  {
    id: 'uses',
    label: '原木洞洞板 · 装备与书影',
    sublabel: '查看技术栈、软硬件装备与书影音清单',
    cursor: 'tools',
    polygons: ['1042,0 1344,0 1344,298 1042,298'],
    anchor: { x: 1192, y: 150 },
  },
];
