import { ParticleGenerator, type StreamSetup } from './core/generator';
import { ParticleRenderer } from './core/renderer';
import {
  DEFAULT_CONFIG,
  computeStreamStats,
  type Config,
  type StreamStats,
} from './types';
import { commonPrefixLength, splitGraphemes } from './utils/grapheme';

export { ParticleGenerator, ParticleRenderer };
export type { Particle, Config, RenderMode, StreamStats, LayoutRegion } from './types';
export { DEFAULT_CONFIG, computeStreamStats };
export { splitGraphemes, commonPrefixLength };

export interface SyncOptions {
  /** 批量回放（配置变更后），从 0 起依次发射 */
  batch?: boolean;
}

export class ParticleTextEffect {
  private canvas: HTMLCanvasElement;
  private generator: ParticleGenerator;
  private renderer: ParticleRenderer;
  private config: Config;

  private streamSetup: StreamSetup | null = null;
  private poolCursor = 0;
  private offsetX = 0;
  private offsetY = 0;
  private charCount = 0;
  private nextReleaseOffset = 0;
  private liveReleaseCursor = 0;
  private liveText = '';
  private sourceImage: HTMLImageElement | null = null;

  constructor(canvas: HTMLCanvasElement, config: Partial<Config> = {}) {
    this.canvas = canvas;
    this.config = { ...DEFAULT_CONFIG, ...config };
    this.generator = new ParticleGenerator();
    this.renderer = new ParticleRenderer(canvas);
    this.renderer.setConfig(this.config);
  }

  start(text: string, image: HTMLImageElement | null = null): void {
    this.sourceImage = image;
    const { width, height } = this.canvas;

    if (this.config.renderMode === 'live-stream') {
      this.resetLiveStream(image);
      if (text) {
        this.syncToText(text, { batch: true });
      }
      return;
    }

    if (this.config.renderMode === 'stream-print') {
      const { particles, setup } = this.generator.createStreamPrintParticles(
        text,
        image,
        width,
        height,
        this.config
      );
      this.streamSetup = setup;
      this.renderer.setStreamContext({
        image,
        leftRegion: setup.leftRegion,
        splitX: setup.splitX,
        stats: setup.stats,
      });
      this.renderer.init(particles);
      this.renderer.start();
      return;
    }

    this.renderer.setStreamContext(null);
    const textPoints = this.generator.generateTextPoints(
      text,
      width,
      height,
      this.config
    );
    const particles = this.generator.createParticles(
      textPoints,
      image,
      width,
      height
    );
    this.renderer.init(particles);
    this.renderer.start();
  }

  update(text: string, image: HTMLImageElement | null = null): void {
    this.renderer.stop();

    if (this.config.renderMode === 'live-stream') {
      this.sourceImage = image;
      this.resetLiveStream(image);
      if (text) {
        this.syncToText(text, { batch: true });
      }
      return;
    }

    this.start(text, image);
  }

  resetLiveStream(image: HTMLImageElement | null = null): void {
    const { width, height } = this.canvas;
    this.sourceImage = image ?? this.sourceImage;
    this.streamSetup = this.generator.createStreamSetup(
      this.sourceImage,
      width,
      height,
      this.config
    );
    this.poolCursor = 0;
    this.offsetX = 0;
    this.offsetY = 0;
    this.charCount = 0;
    this.nextReleaseOffset = 0;
    this.liveReleaseCursor = 0;
    this.liveText = '';

    this.renderer.setStreamContext({
      image: this.sourceImage,
      leftRegion: this.streamSetup.leftRegion,
      splitX: this.streamSetup.splitX,
      stats: this.streamSetup.stats,
    });
    this.renderer.init([]);
    this.renderer.resetAnimationClock();
  }

  getLiveText(): string {
    return this.liveText;
  }

  /**
   * 将内部状态同步到目标文本（字素级 diff）。
   * 返回实际同步后的文本（可能因粒子耗尽而短于 target）。
   */
  syncToText(targetText: string, options: SyncOptions = {}): string {
    if (!this.streamSetup || this.config.renderMode !== 'live-stream') {
      return this.liveText;
    }

    const prefixLen = commonPrefixLength(this.liveText, targetText);

    if (this.charCount > prefixLen) {
      this.truncateToLength(prefixLen);
    }

    const targetChars = splitGraphemes(targetText);
    for (let i = prefixLen; i < targetChars.length; i++) {
      if (!this.appendCharacter(targetChars[i], options)) {
        break;
      }
    }

    return this.liveText;
  }

  appendCharacter(char: string, options: SyncOptions = {}): boolean {
    if (!this.streamSetup || this.config.renderMode !== 'live-stream') return false;
    if (this.poolCursor >= this.streamSetup.sourcePool.length) return false;

    const { width, height } = this.canvas;
    const { rightRegion } = this.streamSetup;
    const lineHeight = this.config.fontSize * 1.15;
    const charWidth =
      this.generator.measureCharWidth(char, this.config) +
      this.config.letterSpacing;

    if (this.offsetX > 0 && this.offsetX + charWidth > rightRegion.w) {
      this.offsetX = 0;
      this.offsetY += lineHeight;
    }

    if (this.offsetY + lineHeight > rightRegion.h) {
      return false;
    }

    const charIndex = this.charCount;
    const releaseAtBase = options.batch
      ? this.nextReleaseOffset
      : Math.max(this.renderer.getElapsed(), this.liveReleaseCursor);

    const batch = this.generator.createCharParticles(
      char,
      charIndex,
      this.offsetX,
      this.offsetY,
      this.streamSetup.sourcePool,
      this.poolCursor,
      releaseAtBase,
      width,
      height,
      this.config,
      rightRegion
    );

    if (batch.particles.length === 0) return false;

    this.poolCursor = batch.poolCursor;
    this.offsetX = batch.nextOffsetX;
    this.offsetY = batch.nextOffsetY;
    this.charCount++;
    this.liveText += char;

    if (options.batch) {
      this.nextReleaseOffset +=
        batch.particles.length * this.config.streamInterval + 80;
    } else {
      this.liveReleaseCursor =
        releaseAtBase + batch.particles.length * this.config.streamInterval + 80;
    }

    this.renderer.appendParticles(batch.particles);
    this.syncStats();
    this.renderer.ensureRunning();

    return true;
  }

  truncateToLength(length: number): void {
    if (!this.streamSetup || this.config.renderMode !== 'live-stream') return;

    const remaining = this.renderer
      .getParticles()
      .filter((p) => (p.charIndex ?? 0) < length);

    const removedCount = this.renderer.getParticles().length - remaining.length;
    this.poolCursor = Math.max(0, this.poolCursor - removedCount);
    this.liveText = splitGraphemes(this.liveText).slice(0, length).join('');
    this.charCount = length;

    this.recalculateLayout();
    this.renderer.setParticles(remaining);
    this.syncStats();
  }

  getStats(): StreamStats | null {
    if (!this.streamSetup) return null;
    return this.streamSetup.stats;
  }

  stop(): void {
    this.renderer.stop();
  }

  destroy(): void {
    this.renderer.destroy();
  }

  setConfig(config: Partial<Config>): void {
    this.config = { ...this.config, ...config };
    this.renderer.setConfig(this.config);
  }

  private recalculateLayout(): void {
    if (!this.streamSetup) return;

    const { rightRegion } = this.streamSetup;
    const lineHeight = this.config.fontSize * 1.15;
    this.offsetX = 0;
    this.offsetY = 0;

    for (const char of splitGraphemes(this.liveText)) {
      const charWidth =
        this.generator.measureCharWidth(char, this.config) +
        this.config.letterSpacing;

      if (this.offsetX > 0 && this.offsetX + charWidth > rightRegion.w) {
        this.offsetX = 0;
        this.offsetY += lineHeight;
      }
      this.offsetX += charWidth;
    }
  }

  private syncStats(): void {
    if (!this.streamSetup) return;

    const stats = computeStreamStats(
      this.streamSetup.sourcePool.length,
      this.poolCursor,
      this.charCount
    );
    this.streamSetup.stats = stats;
    this.renderer.updateStreamStats(stats);
  }
}
