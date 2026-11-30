import type { Particle, Config, LayoutRegion, StreamStats } from '../types';
import { computeStreamStats } from '../types';
import { splitGraphemes } from '../utils/grapheme';

interface ColoredPoint {
  x: number;
  y: number;
  r: number;
  g: number;
  b: number;
  a: number;
}

export interface StreamSetup {
  sourcePool: ColoredPoint[];
  leftRegion: LayoutRegion;
  rightRegion: LayoutRegion;
  splitX: number;
  stats: StreamStats;
}

export interface CharParticleBatch {
  particles: Particle[];
  poolCursor: number;
  nextOffsetX: number;
  nextOffsetY: number;
  charWidth: number;
}

function sortPrintOrder<T extends { x: number; y: number }>(
  points: T[],
  gap: number
): T[] {
  return [...points].sort((a, b) => {
    const rowA = Math.floor(a.y / gap);
    const rowB = Math.floor(b.y / gap);
    if (rowA !== rowB) return rowA - rowB;
    return a.x - b.x;
  });
}

/** 生成区域内完整网格坐标（含每行/列最后一个采样点） */
function gridCoords(start: number, length: number, gap: number): number[] {
  if (length <= 0) return [];

  const coords: number[] = [];
  for (let pos = start; pos < start + length; pos += gap) {
    coords.push(pos);
  }

  const last = start + Math.floor((length - 1) / gap) * gap;
  if (coords[coords.length - 1] !== last) {
    coords.push(last);
  }

  return coords;
}

export class ParticleGenerator {
  private offscreenCanvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(canvas?: HTMLCanvasElement) {
    this.offscreenCanvas = canvas ?? document.createElement('canvas');
    const ctx = this.offscreenCanvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to get 2D context from offscreen canvas');
    }
    this.ctx = ctx;
  }

  getLayoutRegions(
    width: number,
    height: number,
    config: Config
  ): { leftRegion: LayoutRegion; rightRegion: LayoutRegion; splitX: number } {
    const splitX = Math.floor(width * config.splitRatio);
    const pad = Math.floor(config.gap * 2);

    return {
      splitX,
      leftRegion: { x: pad, y: pad, w: splitX - pad * 2, h: height - pad * 2 },
      rightRegion: {
        x: splitX + pad,
        y: pad,
        w: width - splitX - pad * 2,
        h: height - pad * 2,
      },
    };
  }

  measureCharWidth(char: string, config: Config): number {
    this.ctx.font = `${config.fontSize}px ${config.fontFamily}`;
    return this.ctx.measureText(char).width;
  }

  generateTextPoints(
    text: string,
    width: number,
    height: number,
    config: Config,
    region?: LayoutRegion
  ): { x: number; y: number }[] {
    this.offscreenCanvas.width = width;
    this.offscreenCanvas.height = height;

    this.ctx.clearRect(0, 0, width, height);
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = `${config.fontSize}px ${config.fontFamily}`;

    if (region) {
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(text, region.x + region.w / 2, region.y + region.h / 2);
    } else {
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'middle';
      this.ctx.fillText(text, width / 2, height / 2);
    }

    return this.samplePointsFromCanvas(width, height, config.gap, region);
  }

  generateCharTextPoints(
    char: string,
    offsetX: number,
    offsetY: number,
    width: number,
    height: number,
    config: Config,
    region: LayoutRegion
  ): { x: number; y: number }[] {
    this.offscreenCanvas.width = width;
    this.offscreenCanvas.height = height;
    this.ctx.clearRect(0, 0, width, height);
    this.ctx.fillStyle = '#ffffff';
    this.ctx.font = `${config.fontSize}px ${config.fontFamily}`;
    this.ctx.textAlign = 'left';
    this.ctx.textBaseline = 'middle';

    const lineHeight = config.fontSize * 1.15;
    const drawX = region.x + offsetX;
    const drawY = region.y + offsetY + lineHeight / 2;
    this.ctx.fillText(char, drawX, drawY);

    return this.samplePointsFromCanvas(width, height, config.gap, region);
  }

  private samplePointsFromCanvas(
    width: number,
    height: number,
    gap: number,
    region?: LayoutRegion
  ): { x: number; y: number }[] {
    const imageData = this.ctx.getImageData(0, 0, width, height);
    const points: { x: number; y: number }[] = [];

    const minX = region?.x ?? 0;
    const minY = region?.y ?? 0;
    const regionW = region?.w ?? width;
    const regionH = region?.h ?? height;

    for (const y of gridCoords(minY, regionH, gap)) {
      for (const x of gridCoords(minX, regionW, gap)) {
        const index = (y * width + x) * 4;
        if (imageData.data[index + 3] > 128) {
          points.push({ x, y });
        }
      }
    }

    return points;
  }

  buildSourcePool(
    image: HTMLImageElement | null,
    width: number,
    height: number,
    leftRegion: LayoutRegion,
    gap: number
  ): ColoredPoint[] {
    if (!image) {
      const points: ColoredPoint[] = [];
      for (const y of gridCoords(leftRegion.y, leftRegion.h, gap)) {
        for (const x of gridCoords(leftRegion.x, leftRegion.w, gap)) {
          points.push({
            x,
            y,
            r: 0,
            g: 255,
            b: 200,
            a: 255,
          });
        }
      }
      return points;
    }

    this.offscreenCanvas.width = width;
    this.offscreenCanvas.height = height;
    this.ctx.clearRect(0, 0, width, height);
    this.ctx.drawImage(
      image,
      0,
      0,
      image.width,
      image.height,
      leftRegion.x,
      leftRegion.y,
      leftRegion.w,
      leftRegion.h
    );

    const imageData = this.ctx.getImageData(0, 0, width, height);
    const points: ColoredPoint[] = [];

    for (const y of gridCoords(leftRegion.y, leftRegion.h, gap)) {
      for (const x of gridCoords(leftRegion.x, leftRegion.w, gap)) {
        const index = (y * width + x) * 4;
        const alpha = imageData.data[index + 3];
        if (alpha < 1) continue;

        points.push({
          x,
          y,
          r: imageData.data[index],
          g: imageData.data[index + 1],
          b: imageData.data[index + 2],
          a: alpha,
        });
      }
    }

    return sortPrintOrder(points, gap);
  }

  createStreamSetup(
    image: HTMLImageElement | null,
    width: number,
    height: number,
    config: Config
  ): StreamSetup {
    const { leftRegion, rightRegion, splitX } = this.getLayoutRegions(
      width,
      height,
      config
    );
    const sourcePool = this.buildSourcePool(
      image,
      width,
      height,
      leftRegion,
      config.gap
    );

    return {
      sourcePool,
      leftRegion,
      rightRegion,
      splitX,
      stats: computeStreamStats(sourcePool.length, 0, 0),
    };
  }

  createCharParticles(
    char: string,
    charIndex: number,
    offsetX: number,
    offsetY: number,
    sourcePool: ColoredPoint[],
    poolCursor: number,
    releaseAtBase: number,
    width: number,
    height: number,
    config: Config,
    rightRegion: LayoutRegion
  ): CharParticleBatch {
    const charPoints = sortPrintOrder(
      this.generateCharTextPoints(
        char,
        offsetX,
        offsetY,
        width,
        height,
        config,
        rightRegion
      ),
      config.gap
    );

    const charWidth =
      this.measureCharWidth(char, config) + config.letterSpacing;
    const particles: Particle[] = [];
    let cursor = poolCursor;

    for (let i = 0; i < charPoints.length; i++) {
      if (cursor >= sourcePool.length) break;

      const target = charPoints[i];
      const source = sourcePool[cursor];
      cursor++;

      particles.push({
        x: source.x,
        y: source.y,
        originX: source.x,
        originY: source.y,
        targetX: target.x,
        targetY: target.y,
        vx: 0,
        vy: 0,
        r: source.r,
        g: source.g,
        b: source.b,
        a: source.a,
        charIndex,
        releaseAt: releaseAtBase + i * config.streamInterval,
      });
    }

    return {
      particles,
      poolCursor: cursor,
      nextOffsetX: offsetX + charWidth,
      nextOffsetY: offsetY,
      charWidth,
    };
  }

  createStreamPrintParticles(
    text: string,
    image: HTMLImageElement | null,
    width: number,
    height: number,
    config: Config
  ): { particles: Particle[]; setup: StreamSetup } {
    const setup = this.createStreamSetup(image, width, height, config);
    const particles: Particle[] = [];
    let poolCursor = 0;
    let offsetX = 0;
    let offsetY = 0;
    let releaseOffset = 0;
    const chars = splitGraphemes(text);
    const lineHeight = config.fontSize * 1.15;

    for (let charIndex = 0; charIndex < chars.length; charIndex++) {
      if (poolCursor >= setup.sourcePool.length) break;

      const char = chars[charIndex];
      const charWidth =
        this.measureCharWidth(char, config) + config.letterSpacing;

      if (offsetX > 0 && offsetX + charWidth > setup.rightRegion.w) {
        offsetX = 0;
        offsetY += lineHeight;
      }

      const batch = this.createCharParticles(
        char,
        charIndex,
        offsetX,
        offsetY,
        setup.sourcePool,
        poolCursor,
        releaseOffset,
        width,
        height,
        config,
        setup.rightRegion
      );

      particles.push(...batch.particles);
      poolCursor = batch.poolCursor;
      offsetX = batch.nextOffsetX;
      releaseOffset += batch.particles.length * config.streamInterval + 120;
    }

    setup.stats = computeStreamStats(
      setup.sourcePool.length,
      particles.length,
      chars.length
    );

    return { particles, setup };
  }

  createParticles(
    textPoints: { x: number; y: number }[],
    image: HTMLImageElement | null,
    width: number,
    height: number
  ): Particle[] {
    this.offscreenCanvas.width = width;
    this.offscreenCanvas.height = height;

    let imageData: ImageData | null = null;

    if (image) {
      this.ctx.clearRect(0, 0, width, height);
      this.ctx.drawImage(image, 0, 0, width, height);
      imageData = this.ctx.getImageData(0, 0, width, height);
    }

    return textPoints.map((point) => {
      let r = 255;
      let g = 255;
      let b = 255;
      let a = 255;

      if (imageData) {
        const px = Math.min(Math.floor(point.x), width - 1);
        const py = Math.min(Math.floor(point.y), height - 1);
        const idx = (py * width + px) * 4;
        r = imageData.data[idx];
        g = imageData.data[idx + 1];
        b = imageData.data[idx + 2];
        a = imageData.data[idx + 3];
      } else {
        r = 200 + Math.floor(Math.random() * 55);
        g = 200 + Math.floor(Math.random() * 55);
        b = 200 + Math.floor(Math.random() * 55);
      }

      return {
        x: Math.random() * width,
        y: Math.random() * height,
        originX: Math.random() * width,
        originY: Math.random() * height,
        targetX: point.x,
        targetY: point.y,
        vx: 0,
        vy: 0,
        r,
        g,
        b,
        a,
      };
    });
  }
}
