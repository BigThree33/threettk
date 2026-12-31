import type { DayPhase, RecordId, Weather } from '../types';
import type { AmbientSnapshot, MixChannel, SfxName } from './ambientEngine';

export type { AmbientSnapshot, MixChannel, SfxName };

type AmbientEngineModule = typeof import('./ambientEngine');
type RealAmbient = AmbientEngineModule['ambient'];

const STORAGE_KEY = 'v3-mixer';
const DEFAULT_VOLUMES: Record<MixChannel, number> = {
  master: 0.8,
  music: 0.55,
  rain: 0.48,
  ambience: 0.36,
  sfx: 0.62,
};

function readStoredVolumes(): Record<MixChannel, number> {
  if (typeof window === 'undefined') return { ...DEFAULT_VOLUMES };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_VOLUMES };
    const parsed = JSON.parse(raw) as Partial<Record<MixChannel, number>>;
    return {
      master: typeof parsed.master === 'number' ? parsed.master : DEFAULT_VOLUMES.master,
      music: typeof parsed.music === 'number' ? parsed.music : DEFAULT_VOLUMES.music,
      rain: typeof parsed.rain === 'number' ? parsed.rain : DEFAULT_VOLUMES.rain,
      ambience: typeof parsed.ambience === 'number' ? parsed.ambience : DEFAULT_VOLUMES.ambience,
      sfx: typeof parsed.sfx === 'number' ? parsed.sfx : DEFAULT_VOLUMES.sfx,
    };
  } catch {
    return { ...DEFAULT_VOLUMES };
  }
}

/**
 * 音频引擎轻量代理：
 * - 首屏无需同步打包 107KB 的 Web Audio 合成引擎
 * - 首次用户交互或开场就绪后的浏览器空闲期自动动态加载真实引擎，体验零延迟
 */
class AmbientProxy {
  private real: RealAmbient | null = null;
  private loadingPromise: Promise<RealAmbient> | null = null;
  private listeners = new Set<() => void>();
  private realUnsub: (() => void) | null = null;

  private pendingWeather: Weather = 'rain';
  private pendingPhase: DayPhase = 'night';
  private pendingRain: number | null = null;
  private snapshot: AmbientSnapshot = {
    unlocked: false,
    music: null,
    volumes: readStoredVolumes(),
    rain: 0.55,
    weather: 'rain',
    phase: 'night',
  };

  private emit(): void {
    this.listeners.forEach((fn) => fn());
  }

  private ensureEngine(): Promise<RealAmbient> {
    if (this.real) return Promise.resolve(this.real);
    if (!this.loadingPromise) {
      this.loadingPromise = import('./ambientEngine').then((mod) => {
        const engine = mod.ambient;
        this.real = engine;
        engine.setWeather(this.pendingWeather);
        engine.setPhase(this.pendingPhase);
        if (this.pendingRain !== null) {
          engine.setRain(this.pendingRain);
        }
        this.realUnsub = engine.subscribe(() => {
          this.snapshot = engine.getSnapshot();
          this.emit();
        });
        this.snapshot = engine.getSnapshot();
        this.emit();
        return engine;
      });
    }
    return this.loadingPromise;
  }

  preload(): void {
    if (this.real || this.loadingPromise || typeof window === 'undefined') return;
    const run = () => {
      void this.ensureEngine();
    };
    const w = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    };
    if (typeof w.requestIdleCallback === 'function') {
      w.requestIdleCallback(run, { timeout: 2500 });
    } else {
      window.setTimeout(run, 600);
    }
  }

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  };

  getSnapshot = (): AmbientSnapshot => {
    return this.real ? this.real.getSnapshot() : this.snapshot;
  };

  getAnalyser(): AnalyserNode | null {
    return this.real ? this.real.getAnalyser() : null;
  }

  getMusic(): RecordId | null {
    return this.real ? this.real.getMusic() : this.snapshot.music;
  }

  unlock(): void {
    if (this.real) {
      this.real.unlock();
      return;
    }
    void this.ensureEngine().then((engine) => engine.unlock());
  }

  sfx(name: SfxName): void {
    if (this.real) {
      this.real.sfx(name);
      return;
    }
    void this.ensureEngine().then((engine) => {
      engine.unlock();
      engine.sfx(name);
    });
  }

  setMusic(record: RecordId | null): void {
    if (this.real) {
      this.real.setMusic(record);
      return;
    }
    if (record === null) return;
    void this.ensureEngine().then((engine) => {
      engine.unlock();
      engine.setMusic(record);
    });
  }

  setVolume(channel: MixChannel, val: number): void {
    if (this.real) {
      this.real.setVolume(channel, val);
      return;
    }
    this.snapshot = {
      ...this.snapshot,
      volumes: { ...this.snapshot.volumes, [channel]: val },
    };
    this.emit();
    void this.ensureEngine().then((engine) => engine.setVolume(channel, val));
  }

  setWeather(weather: Weather): void {
    this.pendingWeather = weather;
    if (this.real) {
      this.real.setWeather(weather);
    } else {
      this.snapshot = { ...this.snapshot, weather };
    }
  }

  setPhase(phase: DayPhase): void {
    this.pendingPhase = phase;
    if (this.real) {
      this.real.setPhase(phase);
    } else {
      this.snapshot = { ...this.snapshot, phase };
    }
  }

  setRain(level: number): void {
    this.pendingRain = level;
    if (this.real) {
      this.real.setRain(level);
    }
  }

  dispose(): void {
    this.realUnsub?.();
    this.realUnsub = null;
  }
}

export const ambient = new AmbientProxy();
