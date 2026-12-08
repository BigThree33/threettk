export interface Particle {
  x: number;
  y: number;
  originX: number;
  originY: number;
  targetX: number;
  targetY: number;
  vx: number;
  vy: number;
  r: number;
  g: number;
  b: number;
  a: number;
  /** 流式模式：粒子开始飞行的延迟（ms，相对动画起点） */
  releaseAt?: number;
  /** 所属字符索引（实时流,字模式） */
  charIndex?: number;
}

export type RenderMode = 'interactive' | 'stream-print' | 'live-stream';

export interface LayoutRegion {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface StreamStats {
  totalParticles: number;
  usedParticles: number;
  remainingParticles: number;
  renderedCharacters: number;
  estimatedRemainingChars: number;
}

export interface Config {
  gap: number;
  fontSize: number;
  fontFamily: string;
  mouseRadius: number;
  easing: number;
  renderMode: RenderMode;
  splitRatio: number;
  streamInterval: number;
  streamDuration: number;
  letterSpacing: number;
}

export const DEFAULT_CONFIG: Config = {
  gap: 4,
  fontSize: 120,
  fontFamily: 'sans-serif',
  mouseRadius: 100,
  easing: 0.1,
  renderMode: 'live-stream',
  splitRatio: 0.5,
  streamInterval: 10,
  streamDuration: 700,
  letterSpacing: 8,
};

export function computeStreamStats(
  total: number,
  used: number,
  charCount: number
): StreamStats {
  const remaining = Math.max(0, total - used);
  const avgPerChar = charCount > 0 ? used / charCount : 0;
  const estimatedRemainingChars =
    avgPerChar > 0 ? Math.floor(remaining / avgPerChar) : 0;

  return {
    totalParticles: total,
    usedParticles: used,
    remainingParticles: remaining,
    renderedCharacters: charCount,
    estimatedRemainingChars,
  };
}
