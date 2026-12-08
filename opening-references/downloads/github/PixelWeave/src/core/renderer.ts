import type { Particle, LayoutRegion, StreamStats } from '../types';
import { DEFAULT_CONFIG, type Config } from '../types';
import { updateParticles, updateStreamParticles } from '../physics/behaviors';

export interface StreamRenderContext {
  image: HTMLImageElement | null;
  leftRegion: LayoutRegion;
  splitX: number;
  stats: StreamStats | null;
}

export class ParticleRenderer {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private particles: Particle[] = [];
  private mouse: { x: number | null; y: number | null } = { x: null, y: null };
  private config: Config = DEFAULT_CONFIG;
  private animationId: number | null = null;
  private startTime: number = 0;
  private streamContext: StreamRenderContext | null = null;
  private boundMouseMove: (e: MouseEvent) => void;
  private boundMouseLeave: () => void;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Failed to get 2D context from canvas');
    }
    this.ctx = ctx;

    this.boundMouseMove = (e: MouseEvent) => {
      const rect = this.canvas.getBoundingClientRect();
      const scaleX = this.canvas.width / rect.width;
      const scaleY = this.canvas.height / rect.height;
      this.mouse.x = (e.clientX - rect.left) * scaleX;
      this.mouse.y = (e.clientY - rect.top) * scaleY;
    };

    this.boundMouseLeave = () => {
      this.mouse.x = null;
      this.mouse.y = null;
    };

    this.canvas.addEventListener('mousemove', this.boundMouseMove);
    this.canvas.addEventListener('mouseleave', this.boundMouseLeave);
  }

  setConfig(config: Partial<Config>): void {
    this.config = { ...this.config, ...config };
  }

  setStreamContext(context: StreamRenderContext | null): void {
    this.streamContext = context;
  }

  updateStreamStats(stats: StreamStats): void {
    if (this.streamContext) {
      this.streamContext.stats = stats;
    }
  }

  init(particles: Particle[]): void {
    this.particles = particles;
    this.startTime = performance.now();
  }

  appendParticles(particles: Particle[]): void {
    this.particles.push(...particles);
  }

  setParticles(particles: Particle[]): void {
    this.particles = particles;
  }

  getParticles(): Particle[] {
    return this.particles;
  }

  resetAnimationClock(): void {
    this.startTime = performance.now();
  }

  getElapsed(): number {
    return performance.now() - this.startTime;
  }

  ensureRunning(): void {
    if (this.animationId === null) {
      this.start();
    }
  }

  start(): void {
    if (this.animationId !== null) return;
    this.startTime = performance.now();
    const loop = () => {
      const isStreamMode =
        this.config.renderMode === 'stream-print' ||
        this.config.renderMode === 'live-stream';

      if (isStreamMode) {
        const elapsed = performance.now() - this.startTime;
        updateStreamParticles(this.particles, elapsed, this.config);
      } else {
        updateParticles(this.particles, this.mouse, this.config);
      }
      this.render();
      this.animationId = requestAnimationFrame(loop);
    };
    this.animationId = requestAnimationFrame(loop);
  }

  stop(): void {
    if (this.animationId !== null) {
      cancelAnimationFrame(this.animationId);
      this.animationId = null;
    }
  }

  destroy(): void {
    this.stop();
    this.canvas.removeEventListener('mousemove', this.boundMouseMove);
    this.canvas.removeEventListener('mouseleave', this.boundMouseLeave);
  }

  private isStreamMode(): boolean {
    return (
      this.config.renderMode === 'stream-print' ||
      this.config.renderMode === 'live-stream'
    );
  }

  private render(): void {
    const { width, height } = this.canvas;
    this.ctx.clearRect(0, 0, width, height);

    if (this.isStreamMode() && this.streamContext) {
      this.renderStreamLayout(width, height);
      this.drawSourceImage();
    }

    const elapsed = performance.now() - this.startTime;

    if (this.isStreamMode()) {
      this.drawSourceHoles(elapsed);
    }

    for (const p of this.particles) {
      if (this.isStreamMode()) {
        const releaseAt = p.releaseAt ?? 0;
        if (elapsed < releaseAt) continue;
      }

      this.ctx.fillStyle = `rgba(${p.r}, ${p.g}, ${p.b}, ${p.a / 255})`;
      this.ctx.fillRect(p.x, p.y, 2, 2);
    }

    if (this.isStreamMode() && this.streamContext?.stats) {
      this.drawStatsHud(width, height, this.streamContext.stats);
    }
  }

  private drawSourceImage(): void {
    const ctx = this.streamContext;
    if (!ctx) return;

    const { leftRegion, image } = ctx;

    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
    this.ctx.fillRect(leftRegion.x, leftRegion.y, leftRegion.w, leftRegion.h);

    if (image) {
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
    } else {
      this.ctx.fillStyle = 'rgba(0, 255, 200, 0.08)';
      this.ctx.fillRect(leftRegion.x, leftRegion.y, leftRegion.w, leftRegion.h);
    }
  }

  private drawSourceHoles(elapsed: number): void {
    const ctx = this.streamContext;
    if (!ctx) return;

    const { leftRegion } = ctx;
    const holeSize = Math.max(2, this.config.gap);

    for (const p of this.particles) {
      const releaseAt = p.releaseAt ?? 0;
      if (elapsed < releaseAt) continue;
      if (p.originX > leftRegion.x + leftRegion.w) continue;

      this.ctx.fillStyle = 'rgba(8, 8, 10, 0.92)';
      this.ctx.fillRect(
        p.originX - 1,
        p.originY - 1,
        holeSize,
        holeSize
      );
    }
  }

  private renderStreamLayout(width: number, height: number): void {
    const splitX = this.streamContext?.splitX ?? Math.floor(width * this.config.splitRatio);

    this.ctx.fillStyle = 'rgba(255, 255, 255, 0.02)';
    this.ctx.fillRect(splitX, 0, width - splitX, height);

    this.ctx.strokeStyle = 'rgba(0, 255, 200, 0.25)';
    this.ctx.lineWidth = 1;
    this.ctx.setLineDash([6, 6]);
    this.ctx.beginPath();
    this.ctx.moveTo(splitX, 0);
    this.ctx.lineTo(splitX, height);
    this.ctx.stroke();
    this.ctx.setLineDash([]);

    this.ctx.font = '11px sans-serif';
    this.ctx.fillStyle = 'rgba(0, 255, 200, 0.45)';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'top';
    this.ctx.fillText('SOURCE · 完整照片', splitX / 2, 10);
    this.ctx.fillText('TEXT · 粒子汇聚', splitX + (width - splitX) / 2, 10);
  }

  private drawStatsHud(width: number, height: number, stats: StreamStats): void {
    const text = `粒子 ${stats.usedParticles} / ${stats.totalParticles}  ·  还可约 ${stats.estimatedRemainingChars} 字`;
    this.ctx.font = '12px sans-serif';
    this.ctx.textAlign = 'center';
    this.ctx.textBaseline = 'bottom';

    const y = height - 12;
    const metrics = this.ctx.measureText(text);
    const padX = 14;
    const padY = 6;
    const boxW = metrics.width + padX * 2;
    const boxH = 22;
    const boxX = (width - boxW) / 2;

    this.ctx.fillStyle = 'rgba(0, 0, 0, 0.65)';
    this.ctx.fillRect(boxX, y - boxH + padY, boxW, boxH);
    this.ctx.strokeStyle = 'rgba(0, 255, 200, 0.3)';
    this.ctx.strokeRect(boxX, y - boxH + padY, boxW, boxH);

    this.ctx.fillStyle = 'rgba(0, 255, 200, 0.85)';
    this.ctx.fillText(text, width / 2, y);
  }
}
