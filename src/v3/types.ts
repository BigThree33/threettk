/**
 * V3 共享类型契约：舞台（房间 / 书桌特写）、面板路由、氛围状态与全局动作。
 * 舞台层、面板层、命令面板、终端都只依赖这里的类型，彼此解耦。
 */

/** 时段：清晨/白天、黄昏、深夜（auto 由访客本地时间决定） */
export type DayPhase = 'day' | 'dusk' | 'night';
export type DayPhaseSetting = DayPhase | 'auto';

/** 天气：只影响窗外与环境音 */
export type Weather = 'clear' | 'rain' | 'storm';

/** 三张可切换的「黑胶唱片」（全部为 Web Audio 实时合成） */
export type RecordId = 'lofi' | 'piano' | 'synth';

/** 房间里每一个可交互物品对应的内容面板 */
export type PanelKey =
  | 'projects' // 桌面显示器 → 迷你个人 OS（作品 / 终端 / GitHub 动态）
  | 'blog' // 皮质手账本 → 纸质博客阅读器
  | 'resume' // 螺旋便签本 → 一页纸简历
  | 'about' // 左墙装裱海报 → 关于我
  | 'uses' // 原木洞洞板 → 技术栈 / 装备 / 书影清单
  | 'awards' // 原木隔板奖杯 → 荣誉与里程碑
  | 'contact' // 桌面手机 → 聊天式名片 + Now
  | 'notes'; // 显示器便利贴 → 碎碎念 + 访客留言墙

export interface PanelRoute {
  panel: PanelKey;
  /** 二级定位：博客文章 slug / 项目 id / OS 中打开的 app 等 */
  slug?: string;
}

export type SceneKey = 'room' | 'desk';

export interface AppRoute {
  scene: SceneKey;
  panel: PanelRoute | null;
}

export interface LightState {
  /** 黄铜台灯 */
  lamp: boolean;
  /** 床头串灯：常亮 / 呼吸 / 关闭 */
  fairy: 'on' | 'breathe' | 'off';
  /** 右侧落地灯 */
  floor: boolean;
}

export interface AmbienceState {
  phaseSetting: DayPhaseSetting;
  /** 实际生效的时段（auto 已解析） */
  phase: DayPhase;
  weather: Weather;
  lights: LightState;
  music: RecordId | null;
}

/** 提供给面板 / 终端 / 命令面板调用的全局动作 */
export interface RoomActions {
  navigate: (route: AppRoute) => void;
  openPanel: (panel: PanelKey, slug?: string) => void;
  closePanel: () => void;
  goScene: (scene: SceneKey) => void;
  setPhase: (phase: DayPhaseSetting) => void;
  setWeather: (weather: Weather) => void;
  toggleLamp: () => void;
  cycleFairy: () => void;
  toggleFloorLamp: () => void;
  playRecord: (record: RecordId | null) => void;
  openCommandPalette: () => void;
}

export const PANEL_PATHS: Record<PanelKey, string> = {
  projects: '/projects',
  blog: '/blog',
  resume: '/resume',
  about: '/about',
  uses: '/uses',
  awards: '/awards',
  contact: '/contact',
  notes: '/notes',
};
