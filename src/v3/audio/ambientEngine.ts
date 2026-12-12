import type { DayPhase, RecordId, Weather } from '../types';

export type MixChannel = 'master' | 'music' | 'rain' | 'ambience' | 'sfx';

export type SfxName =
  | 'lampClick'
  | 'switch'
  | 'curtain'
  | 'pageFlip'
  | 'keyboard'
  | 'coffeeGrind'
  | 'coffeeBrew'
  | 'needleDrop'
  | 'needleLift'
  | 'dogBark'
  | 'dogPant'
  | 'phoneBuzz'
  | 'paper'
  | 'pop'
  | 'whoosh'
  | 'thunder'
  | 'uiTick'
  | 'stickyNote';

export interface AmbientSnapshot {
  unlocked: boolean;
  music: RecordId | null;
  volumes: Record<MixChannel, number>;
  rain: number;
  weather: Weather;
  phase: DayPhase;
}

const STORAGE_KEY = 'v3-mixer';
const FADE_SEC = 0.55;
const SCHEDULER_INTERVAL_MS = 30;
const LOOKAHEAD_SEC = 0.12;

const DEFAULT_VOLUMES: Record<MixChannel, number> = {
  master: 0.8,
  music: 0.55,
  rain: 0.48,
  ambience: 0.36,
  sfx: 0.62,
};

const MIX_CHANNELS: readonly MixChannel[] = [
  'master',
  'music',
  'rain',
  'ambience',
  'sfx',
];

const WEATHER_RAIN_LEVEL: Record<Weather, number> = {
  clear: 0,
  rain: 0.55,
  storm: 1.0,
};

interface LofiBar {
  bass: number;
  passingBass: number;
  chord: readonly number[];
  pluckPool: readonly number[];
}

const LOFI_BARS: readonly LofiBar[] = [
  {
    bass: 87.31, // F2
    passingBass: 130.81, // C3
    chord: [174.61, 220.0, 261.63, 329.63, 392.0], // Fmaj9
    pluckPool: [523.25, 659.25, 783.99, 880.0],
  },
  {
    bass: 82.41, // E2
    passingBass: 123.47, // B2
    chord: [164.81, 196.0, 246.94, 293.66], // Em7
    pluckPool: [493.88, 587.33, 659.25, 783.99],
  },
  {
    bass: 73.42, // D2
    passingBass: 110.0, // A2
    chord: [146.83, 174.61, 220.0, 261.63, 329.63], // Dm9
    pluckPool: [523.25, 587.33, 659.25, 880.0],
  },
  {
    bass: 65.41, // C2
    passingBass: 98.0, // G2
    chord: [130.81, 164.81, 196.0, 246.94, 293.66], // Cmaj9
    pluckPool: [523.25, 587.33, 659.25, 783.99, 1046.5],
  },
  {
    bass: 87.31, // F2
    passingBass: 110.0, // A2
    chord: [174.61, 220.0, 261.63, 329.63], // Fmaj7
    pluckPool: [523.25, 659.25, 783.99, 880.0],
  },
  {
    bass: 82.41, // E2
    passingBass: 110.0, // A2
    chord: [164.81, 196.0, 246.94, 293.66, 392.0], // Em7(add11)
    pluckPool: [587.33, 659.25, 783.99, 987.77],
  },
  {
    bass: 110.0, // A2
    passingBass: 82.41, // E2
    chord: [164.81, 196.0, 220.0, 261.63, 329.63], // Am9/E
    pluckPool: [523.25, 659.25, 783.99, 880.0],
  },
  {
    bass: 98.0, // G2
    passingBass: 73.42, // D2
    chord: [146.83, 174.61, 196.0, 261.63, 293.66], // G9sus4
    pluckPool: [523.25, 587.33, 659.25, 783.99],
  },
];

interface PianoBar {
  bass: number;
  notes: readonly number[];
}

// Meditative felt-piano arpeggios in D minor / F major (~60 BPM)
const PIANO_BARS: readonly PianoBar[] = [
  {
    bass: 146.83, // D3
    notes: [220.0, 329.63, 349.23, 440.0, 523.25, 440.0, 329.63, 349.23],
  },
  {
    bass: 116.54, // Bb2
    notes: [174.61, 293.66, 349.23, 440.0, 523.25, 440.0, 349.23, 293.66],
  },
  {
    bass: 87.31, // F2
    notes: [261.63, 329.63, 392.0, 440.0, 523.25, 440.0, 392.0, 329.63],
  },
  {
    bass: 130.81, // C3
    notes: [196.0, 261.63, 349.23, 392.0, 329.63, 261.63, 392.0, 329.63],
  },
  {
    bass: 98.0, // G2
    notes: [146.83, 220.0, 233.08, 293.66, 349.23, 440.0, 349.23, 293.66],
  },
  {
    bass: 87.31, // F2
    notes: [220.0, 293.66, 329.63, 440.0, 349.23, 329.63, 293.66, 220.0],
  },
  {
    bass: 116.54, // Bb2
    notes: [174.61, 261.63, 293.66, 349.23, 440.0, 349.23, 293.66, 261.63],
  },
  {
    bass: 110.0, // A2
    notes: [164.81, 220.0, 293.66, 329.63, 261.63, 220.0, 329.63, 261.63],
  },
];

interface SynthChord {
  sub: number;
  pad: readonly number[];
  chimes: readonly number[];
}

// Warm analog chillwave progression in Eb major
const SYNTH_CHORDS: readonly SynthChord[] = [
  {
    sub: 77.78, // Eb2
    pad: [155.56, 196.0, 233.08, 293.66, 349.23], // EbMaj9
    chimes: [622.25, 698.46, 783.99, 932.33, 1046.5],
  },
  {
    sub: 65.41, // C2
    pad: [130.81, 196.0, 233.08, 293.66, 311.13], // Cm9
    chimes: [587.33, 622.25, 783.99, 932.33, 1046.5],
  },
  {
    sub: 103.83, // Ab2
    pad: [155.56, 196.0, 233.08, 261.63, 311.13], // AbMaj9
    chimes: [622.25, 698.46, 783.99, 1046.5],
  },
  {
    sub: 116.54, // Bb2
    pad: [155.56, 174.61, 196.0, 233.08, 261.63], // Bb6sus4
    chimes: [587.33, 698.46, 783.99, 932.33],
  },
];

interface RecordSession {
  id: RecordId;
  gain: GainNode;
  reverbSend: GainNode | null;
  timerId: number | null;
  stopped: boolean;
  stopables: Array<{ stop: (when?: number) => void }>;
  nodes: AudioNode[];
}

interface SharedBuffers {
  white: AudioBuffer;
  pink: AudioBuffer;
  brown: AudioBuffer;
  vinyl: AudioBuffer;
  reverbIR: AudioBuffer;
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function perceptualGain(value: number): number {
  const c = clamp01(value);
  return c <= 0 ? 0 : Math.pow(c, 1.5);
}

function rampParam(
  param: AudioParam,
  target: number,
  now: number,
  durationSec: number,
): void {
  const safeDuration = Math.max(0.005, durationSec);
  param.cancelScheduledValues(now);
  param.setValueAtTime(param.value, now);
  param.linearRampToValueAtTime(target, now + safeDuration);
}

function safeDisconnect(node: AudioNode | null | undefined): void {
  if (!node) return;
  try {
    node.disconnect();
  } catch {
    // ignore already disconnected nodes
  }
}

function safeStop(source: { stop: (when?: number) => void } | null | undefined): void {
  if (!source) return;
  try {
    source.stop();
  } catch {
    // ignore already stopped sources
  }
}

function randRange(min: number, max: number): number {
  return min + Math.random() * (max - min);
}

function loadStoredVolumes(): Record<MixChannel, number> {
  const result: Record<MixChannel, number> = { ...DEFAULT_VOLUMES };
  if (typeof window === 'undefined') return result;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return result;
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return result;
    const record = parsed as Record<string, unknown>;
    for (const ch of MIX_CHANNELS) {
      const val = record[ch];
      if (typeof val === 'number' && Number.isFinite(val)) {
        result[ch] = clamp01(val);
      }
    }
  } catch {
    // ignore unavailable or malformed storage
  }
  return result;
}

function saveStoredVolumes(volumes: Record<MixChannel, number>): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(volumes));
  } catch {
    // ignore storage quota or privacy-mode errors
  }
}

function crossfadeLoop(samples: Float32Array, fadeSamples: number): void {
  const len = samples.length - fadeSamples;
  for (let i = 0; i < fadeSamples; i++) {
    const t = i / fadeSamples;
    const fadeIn = Math.sin(t * Math.PI * 0.5);
    const fadeOut = Math.cos(t * Math.PI * 0.5);
    samples[i] = samples[i] * fadeIn + samples[len + i] * fadeOut;
  }
}

function createSharedBuffers(ctx: AudioContext): SharedBuffers {
  const sr = ctx.sampleRate;

  // White noise (3s)
  const whiteLen = Math.floor(sr * 3);
  const white = ctx.createBuffer(1, whiteLen, sr);
  const whiteData = white.getChannelData(0);
  for (let i = 0; i < whiteLen; i++) {
    whiteData[i] = Math.random() * 2 - 1;
  }

  // Seamless pink noise (4s, Paul Kellet filter)
  const pinkFade = Math.floor(sr * 0.25);
  const pinkLen = Math.floor(sr * 4);
  const pinkRaw = new Float32Array(pinkLen + pinkFade);
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;
  let b4 = 0;
  let b5 = 0;
  let b6 = 0;
  for (let i = 0; i < pinkRaw.length; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99886 * b0 + w * 0.0555179;
    b1 = 0.99332 * b1 + w * 0.0750759;
    b2 = 0.969 * b2 + w * 0.153852;
    b3 = 0.8665 * b3 + w * 0.3104856;
    b4 = 0.55 * b4 + w * 0.5329522;
    b5 = -0.7616 * b5 - w * 0.016898;
    const p = b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362;
    b6 = w * 0.115926;
    pinkRaw[i] = p * 0.12;
  }
  crossfadeLoop(pinkRaw, pinkFade);
  const pink = ctx.createBuffer(1, pinkLen, sr);
  pink.getChannelData(0).set(pinkRaw.subarray(0, pinkLen));

  // Seamless warm brown noise (5s)
  const brownFade = Math.floor(sr * 0.3);
  const brownLen = Math.floor(sr * 5);
  const brownRaw = new Float32Array(brownLen + brownFade);
  let lastBrown = 0;
  for (let i = 0; i < brownRaw.length; i++) {
    const w = Math.random() * 2 - 1;
    lastBrown = (lastBrown + 0.025 * w) / 1.025;
    brownRaw[i] = Math.max(-1, Math.min(1, lastBrown * 3.1));
  }
  crossfadeLoop(brownRaw, brownFade);
  const brown = ctx.createBuffer(1, brownLen, sr);
  brown.getChannelData(0).set(brownRaw.subarray(0, brownLen));

  // Seamless cozy vinyl crackle buffer (4s)
  const vinylFade = Math.floor(sr * 0.2);
  const vinylLen = Math.floor(sr * 4);
  const vinylRaw = new Float32Array(vinylLen + vinylFade);
  let vinylFloor = 0;
  for (let i = 0; i < vinylRaw.length; i++) {
    const w = Math.random() * 2 - 1;
    vinylFloor = (vinylFloor + 0.035 * w) / 1.035;
    let sample = vinylFloor * 0.38;
    const r = Math.random();
    if (r > 0.99955) {
      sample += (Math.random() * 2 - 1) * 0.52;
    } else if (r > 0.9984) {
      sample += (Math.random() * 2 - 1) * 0.14;
    }
    vinylRaw[i] = Math.max(-1, Math.min(1, sample));
  }
  crossfadeLoop(vinylRaw, vinylFade);
  const vinyl = ctx.createBuffer(1, vinylLen, sr);
  vinyl.getChannelData(0).set(vinylRaw.subarray(0, vinylLen));

  // Warm stereo room/hall convolution reverb impulse response (2.4s)
  const irLen = Math.floor(sr * 2.4);
  const reverbIR = ctx.createBuffer(2, irLen, sr);
  for (let ch = 0; ch < 2; ch++) {
    const data = reverbIR.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < irLen; i++) {
      const progress = i / irLen;
      const env = Math.pow(1 - progress, 2.75);
      // Gentle pre-delay + smooth onset so transients stay clear
      const onset = i < sr * 0.015 ? i / (sr * 0.015) : 1;
      const raw = (Math.random() * 2 - 1) * env * onset;
      // Progressive HF damping for warm wooden room character
      const damp = 0.28 - progress * 0.2;
      lp += damp * (raw - lp);
      data[i] = lp * 0.85;
    }
  }

  return { white, pink, brown, vinyl, reverbIR };
}

export class AmbientEngine {
  private ctx: AudioContext | null = null;
  private buffers: SharedBuffers | null = null;
  private unlocked = false;

  // Logical state
  private music: RecordId | null = null;
  private volumes: Record<MixChannel, number>;
  private rain = 0;
  private weather: Weather = 'clear';
  private phase: DayPhase = 'night';
  private snapshot: AmbientSnapshot;
  private readonly listeners = new Set<(s: AmbientSnapshot) => void>();

  // Master & channel buses
  private masterGain: GainNode | null = null;
  private musicBus: GainNode | null = null;
  private musicGain: GainNode | null = null;
  private musicReverbInput: GainNode | null = null;
  private musicReverbOut: GainNode | null = null;
  private musicAnalyser: AnalyserNode | null = null;
  private vinylGain: GainNode | null = null;

  private rainBus: GainNode | null = null;
  private rainGain: GainNode | null = null;
  private rainBedLowGain: GainNode | null = null;
  private rainBedLowFilter: BiquadFilterNode | null = null;
  private rainBedHighGain: GainNode | null = null;

  private ambienceBus: GainNode | null = null;
  private ambienceGain: GainNode | null = null;
  private roomToneGain: GainNode | null = null;
  private breezeGain: GainNode | null = null;

  private sfxBus: GainNode | null = null;
  private sfxGain: GainNode | null = null;
  private worldReverbInput: GainNode | null = null;

  // Active music & periodic timers
  private activeSession: RecordSession | null = null;
  private dropletTimer: number | null = null;
  private thunderTimer: number | null = null;
  private cricketTimer: number | null = null;
  private birdTimer: number | null = null;

  constructor() {
    this.volumes = loadStoredVolumes();
    this.snapshot = this.buildSnapshot();
    // Bind for safe direct passing to React useSyncExternalStore
    this.getSnapshot = this.getSnapshot.bind(this);
    this.subscribe = this.subscribe.bind(this);
  }

  public unlock(): void {
    if (typeof window === 'undefined') return;

    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
      if (!this.unlocked) {
        this.unlocked = true;
        this.emit();
      }
      return;
    }

    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;

    const ctx = new AudioCtx();
    this.ctx = ctx;
    this.buffers = createSharedBuffers(ctx);

    if (ctx.state === 'suspended') {
      void ctx.resume();
    }

    this.setupAudioGraph(ctx, this.buffers);
    this.unlocked = true;

    // Synchronize any state configured before unlock()
    this.applyRainAudio(0.4);
    this.applyPhaseAudio(0.6);
    this.syncThunderScheduler();
    if (this.music !== null) {
      this.startRecordSession(this.music);
      this.setMusicSupportGains(true, FADE_SEC);
    }

    this.emit();
  }

  public isUnlocked(): boolean {
    return this.unlocked;
  }

  public setMusic(record: RecordId | null): void {
    if (this.music === record) return;
    this.music = record;

    if (this.unlocked && this.ctx) {
      if (this.activeSession) {
        this.fadeOutSession(this.activeSession, FADE_SEC);
        this.activeSession = null;
      }

      if (record !== null) {
        this.startRecordSession(record);
        this.setMusicSupportGains(true, FADE_SEC);
      } else {
        this.setMusicSupportGains(false, FADE_SEC);
      }
    }

    this.emit();
  }

  public getMusic(): RecordId | null {
    return this.music;
  }

  public setRain(level: number): void {
    const next = clamp01(level);
    if (Math.abs(next - this.rain) < 1e-4) return;
    this.rain = next;
    this.applyRainAudio(0.75);
    this.emit();
  }

  public setWeather(w: Weather): void {
    const targetRain = WEATHER_RAIN_LEVEL[w];
    const changed = this.weather !== w || Math.abs(this.rain - targetRain) >= 1e-4;
    if (!changed) return;

    this.weather = w;
    this.rain = targetRain;
    this.applyRainAudio(0.9);
    this.syncThunderScheduler();
    this.emit();
  }

  public setPhase(p: DayPhase): void {
    if (this.phase === p) return;
    this.phase = p;
    this.applyPhaseAudio(1.2);
    this.emit();
  }

  public setVolume(ch: MixChannel, v: number): void {
    const next = clamp01(v);
    if (Math.abs(this.volumes[ch] - next) < 1e-4) return;

    this.volumes = { ...this.volumes, [ch]: next };
    saveStoredVolumes(this.volumes);

    if (this.unlocked && this.ctx) {
      const now = this.ctx.currentTime;
      const gainNode = this.getChannelGainNode(ch);
      if (gainNode) {
        rampParam(gainNode.gain, perceptualGain(next), now, 0.045);
      }
    }

    this.emit();
  }

  public getVolumes(): Record<MixChannel, number> {
    return { ...this.volumes };
  }

  public getAnalyser(): AnalyserNode | null {
    return this.musicAnalyser;
  }

  public getSnapshot(): AmbientSnapshot {
    return this.snapshot;
  }

  public subscribe(fn: (s: AmbientSnapshot) => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  public sfx(name: SfxName): void {
    if (!this.unlocked || !this.ctx || !this.buffers || !this.sfxBus) return;
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    switch (name) {
      case 'lampClick':
        this.playLampClick();
        break;
      case 'switch':
        this.playSwitch();
        break;
      case 'curtain':
        this.playCurtain();
        break;
      case 'pageFlip':
        this.playPageFlip();
        break;
      case 'keyboard':
        this.playKeyboard();
        break;
      case 'coffeeGrind':
        this.playCoffeeGrind();
        break;
      case 'coffeeBrew':
        this.playCoffeeBrew();
        break;
      case 'needleDrop':
        this.playNeedleDrop();
        break;
      case 'needleLift':
        this.playNeedleLift();
        break;
      case 'dogBark':
        this.playDogBark();
        break;
      case 'dogPant':
        this.playDogPant();
        break;
      case 'phoneBuzz':
        this.playPhoneBuzz();
        break;
      case 'paper':
        this.playPaper();
        break;
      case 'pop':
        this.playPop();
        break;
      case 'whoosh':
        this.playWhoosh();
        break;
      case 'thunder':
        this.playThunder(this.sfxBus, 1.0);
        break;
      case 'uiTick':
        this.playUiTick();
        break;
      case 'stickyNote':
        this.playStickyNote();
        break;
    }
  }

  // ---------------------------------------------------------------------------
  // Snapshot & State Helpers
  // ---------------------------------------------------------------------------

  private buildSnapshot(): AmbientSnapshot {
    return {
      unlocked: this.unlocked,
      music: this.music,
      volumes: { ...this.volumes },
      rain: this.rain,
      weather: this.weather,
      phase: this.phase,
    };
  }

  private emit(): void {
    this.snapshot = this.buildSnapshot();
    for (const listener of this.listeners) {
      try {
        listener(this.snapshot);
      } catch {
        // isolate subscriber errors
      }
    }
  }

  private getChannelGainNode(ch: MixChannel): GainNode | null {
    switch (ch) {
      case 'master':
        return this.masterGain;
      case 'music':
        return this.musicGain;
      case 'rain':
        return this.rainGain;
      case 'ambience':
        return this.ambienceGain;
      case 'sfx':
        return this.sfxGain;
    }
  }

  // ---------------------------------------------------------------------------
  // Core Audio Graph Setup
  // ---------------------------------------------------------------------------

  private setupAudioGraph(ctx: AudioContext, buffers: SharedBuffers): void {
    const now = ctx.currentTime;

    // Gentle safety limiter + master volume -> destination
    const limiter = ctx.createDynamicsCompressor();
    limiter.threshold.setValueAtTime(-10, now);
    limiter.knee.setValueAtTime(18, now);
    limiter.ratio.setValueAtTime(3.2, now);
    limiter.attack.setValueAtTime(0.01, now);
    limiter.release.setValueAtTime(0.18, now);

    const masterGain = ctx.createGain();
    masterGain.gain.setValueAtTime(perceptualGain(this.volumes.master), now);
    limiter.connect(masterGain);
    masterGain.connect(ctx.destination);
    this.masterGain = masterGain;

    // 1. Music bus -> musicGain -> analyser -> limiter
    const musicBus = ctx.createGain();
    musicBus.gain.setValueAtTime(1, now);

    const musicGain = ctx.createGain();
    musicGain.gain.setValueAtTime(perceptualGain(this.volumes.music), now);

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.82;
    analyser.minDecibels = -84;
    analyser.maxDecibels = -18;

    musicBus.connect(musicGain);
    musicGain.connect(analyser);
    analyser.connect(limiter);

    this.musicBus = musicBus;
    this.musicGain = musicGain;
    this.musicAnalyser = analyser;

    // Dedicated music reverb send (warm convolution tail)
    const musicReverbInput = ctx.createGain();
    musicReverbInput.gain.setValueAtTime(1, now);
    const musicReverbFilter = ctx.createBiquadFilter();
    musicReverbFilter.type = 'lowpass';
    musicReverbFilter.frequency.setValueAtTime(2600, now);
    const musicConvolver = ctx.createConvolver();
    musicConvolver.buffer = buffers.reverbIR;
    const musicReverbOut = ctx.createGain();
    musicReverbOut.gain.setValueAtTime(0, now);

    musicReverbInput.connect(musicReverbFilter);
    musicReverbFilter.connect(musicConvolver);
    musicConvolver.connect(musicReverbOut);
    musicReverbOut.connect(musicBus);

    this.musicReverbInput = musicReverbInput;
    this.musicReverbOut = musicReverbOut;

    // Shared vinyl crackle bed (fades in whenever any record plays)
    const vinylSrc = ctx.createBufferSource();
    vinylSrc.buffer = buffers.vinyl;
    vinylSrc.loop = true;

    const vinylBp = ctx.createBiquadFilter();
    vinylBp.type = 'bandpass';
    vinylBp.frequency.setValueAtTime(1550, now);
    vinylBp.Q.setValueAtTime(0.65, now);

    const vinylGain = ctx.createGain();
    vinylGain.gain.setValueAtTime(0, now);

    vinylSrc.connect(vinylBp);
    vinylBp.connect(vinylGain);
    vinylGain.connect(musicBus);
    vinylSrc.start(now);
    this.vinylGain = vinylGain;

    // 2. Rain bus -> rainGain -> limiter
    const rainBus = ctx.createGain();
    rainBus.gain.setValueAtTime(1, now);
    const rainGain = ctx.createGain();
    rainGain.gain.setValueAtTime(perceptualGain(this.volumes.rain), now);
    rainBus.connect(rainGain);
    rainGain.connect(limiter);
    this.rainBus = rainBus;
    this.rainGain = rainGain;

    this.setupRainBed(ctx, buffers, rainBus);

    // 3. Ambience bus -> ambienceGain -> limiter
    const ambienceBus = ctx.createGain();
    ambienceBus.gain.setValueAtTime(1, now);
    const ambienceGain = ctx.createGain();
    ambienceGain.gain.setValueAtTime(perceptualGain(this.volumes.ambience), now);
    ambienceBus.connect(ambienceGain);
    ambienceGain.connect(limiter);
    this.ambienceBus = ambienceBus;
    this.ambienceGain = ambienceGain;

    this.setupAmbienceBeds(ctx, buffers, ambienceBus);

    // 4. SFX bus -> sfxGain -> limiter
    const sfxBus = ctx.createGain();
    sfxBus.gain.setValueAtTime(1, now);
    const sfxGain = ctx.createGain();
    sfxGain.gain.setValueAtTime(perceptualGain(this.volumes.sfx), now);
    sfxBus.connect(sfxGain);
    sfxGain.connect(limiter);
    this.sfxBus = sfxBus;
    this.sfxGain = sfxGain;

    // Subtle shared world reverb for outdoor ambience / spatial SFX
    const worldReverbInput = ctx.createGain();
    worldReverbInput.gain.setValueAtTime(1, now);
    const worldConvolver = ctx.createConvolver();
    worldConvolver.buffer = buffers.reverbIR;
    const worldReverbLp = ctx.createBiquadFilter();
    worldReverbLp.type = 'lowpass';
    worldReverbLp.frequency.setValueAtTime(2800, now);
    const worldReverbOut = ctx.createGain();
    worldReverbOut.gain.setValueAtTime(0.45, now);

    worldReverbInput.connect(worldConvolver);
    worldConvolver.connect(worldReverbLp);
    worldReverbLp.connect(worldReverbOut);
    worldReverbOut.connect(limiter);
    this.worldReverbInput = worldReverbInput;
  }

  private setupRainBed(
    ctx: AudioContext,
    buffers: SharedBuffers,
    rainBus: GainNode,
  ): void {
    const now = ctx.currentTime;

    // Layer A: warm steady rain-on-window low-mid wash with slow organic breathing
    const lowNoise = ctx.createBufferSource();
    lowNoise.buffer = buffers.pink;
    lowNoise.loop = true;

    const lowFilter = ctx.createBiquadFilter();
    lowFilter.type = 'lowpass';
    lowFilter.frequency.setValueAtTime(820, now);
    lowFilter.Q.setValueAtTime(0.55, now);

    const lowLfo = ctx.createOscillator();
    lowLfo.type = 'sine';
    lowLfo.frequency.setValueAtTime(0.11, now);
    const lowLfoDepth = ctx.createGain();
    lowLfoDepth.gain.setValueAtTime(130, now);
    lowLfo.connect(lowLfoDepth);
    lowLfoDepth.connect(lowFilter.frequency);

    const lowGain = ctx.createGain();
    lowGain.gain.setValueAtTime(0, now);

    lowNoise.connect(lowFilter);
    lowFilter.connect(lowGain);
    lowGain.connect(rainBus);
    lowNoise.start(now);
    lowLfo.start(now);

    this.rainBedLowFilter = lowFilter;
    this.rainBedLowGain = lowGain;

    // Layer B: soft glass patter sheen (more noticeable in heavier rain/storm)
    const highNoise = ctx.createBufferSource();
    highNoise.buffer = buffers.white;
    highNoise.loop = true;

    const highFilter = ctx.createBiquadFilter();
    highFilter.type = 'bandpass';
    highFilter.frequency.setValueAtTime(2600, now);
    highFilter.Q.setValueAtTime(0.75, now);

    const highGain = ctx.createGain();
    highGain.gain.setValueAtTime(0, now);

    highNoise.connect(highFilter);
    highFilter.connect(highGain);
    highGain.connect(rainBus);
    highNoise.start(now);

    this.rainBedHighGain = highGain;
  }

  private setupAmbienceBeds(
    ctx: AudioContext,
    buffers: SharedBuffers,
    ambienceBus: GainNode,
  ): void {
    const now = ctx.currentTime;

    // Cozy warm room tone (gentle sub-warmth indoors)
    const roomSrc = ctx.createBufferSource();
    roomSrc.buffer = buffers.brown;
    roomSrc.loop = true;

    const roomLp = ctx.createBiquadFilter();
    roomLp.type = 'lowpass';
    roomLp.frequency.setValueAtTime(175, now);
    roomLp.Q.setValueAtTime(0.6, now);

    const roomGain = ctx.createGain();
    roomGain.gain.setValueAtTime(0, now);

    roomSrc.connect(roomLp);
    roomLp.connect(roomGain);
    roomGain.connect(ambienceBus);
    roomSrc.start(now);
    this.roomToneGain = roomGain;

    // Soft outdoor breeze / rustling leaves with slow LFO sway
    const breezeSrc = ctx.createBufferSource();
    breezeSrc.buffer = buffers.pink;
    breezeSrc.loop = true;

    const breezeBp = ctx.createBiquadFilter();
    breezeBp.type = 'bandpass';
    breezeBp.frequency.setValueAtTime(520, now);
    breezeBp.Q.setValueAtTime(0.85, now);

    const breezeLfo = ctx.createOscillator();
    breezeLfo.type = 'sine';
    breezeLfo.frequency.setValueAtTime(0.085, now);
    const breezeLfoGain = ctx.createGain();
    breezeLfoGain.gain.setValueAtTime(190, now);
    breezeLfo.connect(breezeLfoGain);
    breezeLfoGain.connect(breezeBp.frequency);

    const breezeGain = ctx.createGain();
    breezeGain.gain.setValueAtTime(0, now);

    breezeSrc.connect(breezeBp);
    breezeBp.connect(breezeGain);
    breezeGain.connect(ambienceBus);
    breezeSrc.start(now);
    breezeLfo.start(now);
    this.breezeGain = breezeGain;
  }

  private connectWithPan(
    source: AudioNode,
    destination: AudioNode,
    pan: number,
  ): AudioNode {
    if (!this.ctx || typeof this.ctx.createStereoPanner !== 'function') {
      source.connect(destination);
      return source;
    }
    const panner = this.ctx.createStereoPanner();
    panner.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), this.ctx.currentTime);
    source.connect(panner);
    panner.connect(destination);
    return panner;
  }

  // ---------------------------------------------------------------------------
  // Rain, Weather & Day-Phase Ambience Controllers
  // ---------------------------------------------------------------------------

  private applyRainAudio(rampSec: number): void {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;
    const r = this.rain;

    if (this.rainBedLowGain) {
      rampParam(this.rainBedLowGain.gain, r > 0.005 ? 0.44 * Math.pow(r, 0.9) : 0, now, rampSec);
    }
    if (this.rainBedLowFilter) {
      rampParam(this.rainBedLowFilter.frequency, 640 + r * 680, now, rampSec);
    }
    if (this.rainBedHighGain) {
      rampParam(this.rainBedHighGain.gain, r > 0.05 ? 0.14 * Math.pow(r, 1.45) : 0, now, rampSec);
    }

    if (r > 0.02) {
      if (this.dropletTimer === null) {
        this.scheduleNextDroplet();
      }
    } else if (this.dropletTimer !== null) {
      window.clearTimeout(this.dropletTimer);
      this.dropletTimer = null;
    }
  }

  private scheduleNextDroplet(): void {
    if (!this.unlocked || this.rain <= 0.02) {
      this.dropletTimer = null;
      return;
    }
    // More frequent droplets as rain intensifies
    const minDelay = 120 + (1 - this.rain) * 520;
    const maxDelay = 420 + (1 - this.rain) * 1450;
    const delayMs = randRange(minDelay, maxDelay);

    this.dropletTimer = window.setTimeout(() => {
      this.dropletTimer = null;
      if (!this.unlocked || this.rain <= 0.02) return;
      this.triggerRainDroplet();
      this.scheduleNextDroplet();
    }, delayMs);
  }

  private triggerRainDroplet(): void {
    if (!this.ctx || !this.rainBus) return;
    const now = this.ctx.currentTime;
    const freq = randRange(1250, 3400);
    const amp = randRange(0.018, 0.065) * (0.45 + 0.55 * this.rain);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    osc.frequency.exponentialRampToValueAtTime(freq * randRange(1.18, 1.38), now + 0.028);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(amp, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.042);

    osc.connect(gain);
    const terminal = this.connectWithPan(gain, this.rainBus, randRange(-0.75, 0.75));

    osc.onended = () => {
      safeDisconnect(osc);
      safeDisconnect(gain);
      if (terminal !== gain) safeDisconnect(terminal);
    };
    osc.start(now);
    osc.stop(now + 0.05);
  }

  private syncThunderScheduler(): void {
    if (this.thunderTimer !== null) {
      window.clearTimeout(this.thunderTimer);
      this.thunderTimer = null;
    }
    if (!this.unlocked || this.weather !== 'storm') return;

    const scheduleNext = (): void => {
      const delayMs = randRange(12000, 28000);
      this.thunderTimer = window.setTimeout(() => {
        this.thunderTimer = null;
        if (!this.unlocked || this.weather !== 'storm' || !this.rainBus) return;
        this.playThunder(this.rainBus, randRange(0.45, 0.78));
        scheduleNext();
      }, delayMs);
    };

    scheduleNext();
  }

  private applyPhaseAudio(rampSec: number): void {
    if (!this.unlocked || !this.ctx) return;
    const now = this.ctx.currentTime;

    let roomTarget = 0.16;
    let breezeTarget = 0.04;
    let wantCrickets = false;
    let wantBirds = false;

    switch (this.phase) {
      case 'night':
        roomTarget = 0.17;
        breezeTarget = 0.03;
        wantCrickets = true;
        wantBirds = false;
        break;
      case 'day':
        roomTarget = 0.045;
        breezeTarget = 0.24;
        wantCrickets = false;
        wantBirds = true;
        break;
      case 'dusk':
        roomTarget = 0.11;
        breezeTarget = 0.14;
        wantCrickets = true;
        wantBirds = true;
        break;
    }

    if (this.roomToneGain) {
      rampParam(this.roomToneGain.gain, roomTarget, now, rampSec);
    }
    if (this.breezeGain) {
      rampParam(this.breezeGain.gain, breezeTarget, now, rampSec);
    }

    if (wantCrickets) {
      if (this.cricketTimer === null) this.scheduleNextCricket();
    } else if (this.cricketTimer !== null) {
      window.clearTimeout(this.cricketTimer);
      this.cricketTimer = null;
    }

    if (wantBirds) {
      if (this.birdTimer === null) this.scheduleNextBird();
    } else if (this.birdTimer !== null) {
      window.clearTimeout(this.birdTimer);
      this.birdTimer = null;
    }
  }

  private scheduleNextCricket(): void {
    if (!this.unlocked || (this.phase !== 'night' && this.phase !== 'dusk')) {
      this.cricketTimer = null;
      return;
    }
    const baseMin = this.phase === 'night' ? 1600 : 3200;
    const baseMax = this.phase === 'night' ? 4200 : 6800;

    this.cricketTimer = window.setTimeout(() => {
      this.cricketTimer = null;
      if (!this.unlocked || (this.phase !== 'night' && this.phase !== 'dusk')) return;
      this.triggerCricketChirp(this.phase === 'night' ? 1.0 : 0.55);
      this.scheduleNextCricket();
    }, randRange(baseMin, baseMax));
  }

  private triggerCricketChirp(scale: number): void {
    if (!this.ctx || !this.ambienceBus) return;
    const now = this.ctx.currentTime;
    const baseFreq = randRange(3750, 4250);
    const pulses = Math.random() > 0.4 ? 4 : 3;
    const pan = randRange(-0.7, 0.7);
    const amp = 0.026 * scale * randRange(0.7, 1.15);

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(baseFreq, now);
    filter.Q.setValueAtTime(3.2, now);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);

    for (let i = 0; i < pulses; i++) {
      const start = now + i * 0.056;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(amp, start + 0.008);
      gain.gain.linearRampToValueAtTime(0.0001, start + 0.036);
    }

    const totalDur = pulses * 0.056 + 0.05;
    osc.connect(filter);
    filter.connect(gain);
    const terminal = this.connectWithPan(gain, this.ambienceBus, pan);

    osc.onended = () => {
      safeDisconnect(osc);
      safeDisconnect(filter);
      safeDisconnect(gain);
      if (terminal !== gain) safeDisconnect(terminal);
    };
    osc.start(now);
    osc.stop(now + totalDur);
  }

  private scheduleNextBird(): void {
    if (!this.unlocked || (this.phase !== 'day' && this.phase !== 'dusk')) {
      this.birdTimer = null;
      return;
    }
    const minMs = this.phase === 'day' ? 4200 : 7500;
    const maxMs = this.phase === 'day' ? 10500 : 15000;

    this.birdTimer = window.setTimeout(() => {
      this.birdTimer = null;
      if (!this.unlocked || (this.phase !== 'day' && this.phase !== 'dusk')) return;
      this.triggerDistantBird(this.phase === 'day' ? 1.0 : 0.55);
      this.scheduleNextBird();
    }, randRange(minMs, maxMs));
  }

  private triggerDistantBird(scale: number): void {
    if (!this.ctx || !this.ambienceBus) return;
    const now = this.ctx.currentTime;
    const notes = Math.random() > 0.45 ? 3 : 2;
    const rootFreq = randRange(2150, 3150);
    const pan = randRange(-0.75, 0.75);
    const peak = 0.045 * scale * randRange(0.75, 1.15);

    const bus = this.ctx.createGain();
    bus.gain.setValueAtTime(1, now);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(3400, now);

    bus.connect(lp);
    const dryTerminal = this.connectWithPan(lp, this.ambienceBus, pan);

    let wetSend: GainNode | null = null;
    if (this.worldReverbInput) {
      wetSend = this.ctx.createGain();
      wetSend.gain.setValueAtTime(0.45 * perceptualGain(this.volumes.ambience), now);
      lp.connect(wetSend);
      wetSend.connect(this.worldReverbInput);
    }

    let cursor = now;
    let lastOsc: OscillatorNode | null = null;
    for (let i = 0; i < notes; i++) {
      const osc = this.ctx.createOscillator();
      osc.type = 'sine';
      const dur = randRange(0.085, 0.14);
      const startF = rootFreq * randRange(0.92, 1.12);
      const midF = startF * randRange(1.12, 1.32);
      const endF = startF * randRange(0.95, 1.08);

      osc.frequency.setValueAtTime(startF, cursor);
      osc.frequency.exponentialRampToValueAtTime(midF, cursor + dur * 0.45);
      osc.frequency.exponentialRampToValueAtTime(endF, cursor + dur);

      const env = this.ctx.createGain();
      env.gain.setValueAtTime(0.0001, cursor);
      env.gain.linearRampToValueAtTime(peak, cursor + dur * 0.28);
      env.gain.exponentialRampToValueAtTime(0.0001, cursor + dur);

      osc.connect(env);
      env.connect(bus);
      osc.start(cursor);
      osc.stop(cursor + dur + 0.02);
      osc.onended = () => {
        safeDisconnect(osc);
        safeDisconnect(env);
      };

      lastOsc = osc;
      cursor += dur + randRange(0.06, 0.12);
    }

    if (lastOsc) {
      const prevOnEnded = lastOsc.onended;
      lastOsc.onended = (ev) => {
        if (prevOnEnded && lastOsc) prevOnEnded.call(lastOsc, ev);
        safeDisconnect(bus);
        safeDisconnect(lp);
        if (dryTerminal !== lp) safeDisconnect(dryTerminal);
        safeDisconnect(wetSend);
      };
    }
  }

  // ---------------------------------------------------------------------------
  // Music Engine: Vinyl Support, Crossfade & 3 Synthesized Records
  // ---------------------------------------------------------------------------

  private setMusicSupportGains(playing: boolean, fadeSec: number): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    if (this.vinylGain) {
      rampParam(this.vinylGain.gain, playing ? 0.052 : 0, now, fadeSec);
    }
    if (this.musicReverbOut) {
      rampParam(this.musicReverbOut.gain, playing ? 0.72 : 0, now, fadeSec);
    }
  }

  private fadeOutSession(session: RecordSession, fadeSec: number): void {
    session.stopped = true;
    if (session.timerId !== null) {
      window.clearInterval(session.timerId);
      session.timerId = null;
    }

    if (this.ctx) {
      const now = this.ctx.currentTime;
      rampParam(session.gain.gain, 0, now, fadeSec);
      if (session.reverbSend) {
        rampParam(session.reverbSend.gain, 0, now, fadeSec);
      }
    }

    window.setTimeout(() => {
      for (const s of session.stopables) {
        safeStop(s);
      }
      for (const node of session.nodes) {
        safeDisconnect(node);
      }
      safeDisconnect(session.reverbSend);
      safeDisconnect(session.gain);
    }, Math.ceil((fadeSec + 0.14) * 1000));
  }

  private startRecordSession(record: RecordId): void {
    if (!this.ctx || !this.musicBus) return;
    const now = this.ctx.currentTime;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(1, now + FADE_SEC);
    gain.connect(this.musicBus);

    const session: RecordSession = {
      id: record,
      gain,
      reverbSend: null,
      timerId: null,
      stopped: false,
      stopables: [],
      nodes: [],
    };
    this.activeSession = session;

    switch (record) {
      case 'lofi':
        this.runLofiRecord(session);
        break;
      case 'piano':
        this.runPianoRecord(session);
        break;
      case 'synth':
        this.runSynthRecord(session);
        break;
    }
  }

  // --- Record 1: Warm Jazzy Lo-Fi (~72 BPM with swing) ---
  private runLofiRecord(session: RecordSession): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;

    // Warm vintage tape tone filter for the whole lo-fi session
    const tapeLp = ctx.createBiquadFilter();
    tapeLp.type = 'lowpass';
    tapeLp.frequency.setValueAtTime(4800, now);
    tapeLp.Q.setValueAtTime(0.5, now);
    tapeLp.connect(session.gain);
    session.nodes.push(tapeLp);

    const reverbSend = ctx.createGain();
    reverbSend.gain.setValueAtTime(0, now);
    reverbSend.gain.linearRampToValueAtTime(0.28, now + FADE_SEC);
    if (this.musicReverbInput) {
      reverbSend.connect(this.musicReverbInput);
    }
    session.reverbSend = reverbSend;

    const bpm = 72;
    const sixteenth = 60 / bpm / 4; // ~0.2083s
    let stepIndex = 0;
    let nextStepTime = now + 0.06;

    const scheduleStep = (step: number, time: number): void => {
      const barStep = step % 16;
      const barIdx = Math.floor(step / 16) % LOFI_BARS.length;
      const bar = LOFI_BARS[barIdx];

      // Laid-back jazz/lo-fi swing on off-beat 8ths and 16ths
      const swingOffset =
        barStep % 4 === 2
          ? sixteenth * 0.16
          : barStep % 2 === 1
            ? sixteenth * 0.12
            : 0;
      const t = time + swingOffset;

      // Electric-piano chord on beat 1, plus soft syncopated ghost voicing on step 10
      if (barStep === 0) {
        this.playLofiChord(bar.chord, t, sixteenth * 15, 1.0, tapeLp, reverbSend);
      } else if (barStep === 10 && Math.random() < 0.52) {
        this.playLofiChord(bar.chord.slice(1), t, sixteenth * 5.2, 0.52, tapeLp, reverbSend);
      }

      // Subtle warm bass
      if (barStep === 0) {
        this.playLofiBass(bar.bass, t, sixteenth * 9.5, 1.0, tapeLp);
      } else if (barStep === 10) {
        this.playLofiBass(bar.bass, t, sixteenth * 3.8, 0.78, tapeLp);
      } else if (barStep === 14 && Math.random() < 0.65) {
        this.playLofiBass(bar.passingBass, t, sixteenth * 2.1, 0.65, tapeLp);
      }

      // Soft muted kick
      if (barStep === 0 || barStep === 10) {
        this.playLofiKick(t, barStep === 0 ? 0.95 : 0.72, tapeLp);
      } else if (barStep === 7 && Math.random() < 0.35) {
        this.playLofiKick(t, 0.48, tapeLp);
      }

      // Soft brush snare on beats 2 & 4
      if (barStep === 4 || barStep === 12) {
        this.playLofiSnare(t + randRange(-0.005, 0.006), 0.85, tapeLp, reverbSend);
      } else if (barStep === 15 && Math.random() < 0.25) {
        this.playLofiSnare(t, 0.28, tapeLp, reverbSend);
      }

      // Gentle hi-hat on 8ths with human velocity and occasional space
      if (barStep % 2 === 0) {
        if (barStep === 0 || Math.random() > 0.14) {
          const vel = barStep % 4 === 0 ? 0.8 : 0.45;
          this.playLofiHat(t + randRange(-0.004, 0.005), vel, tapeLp);
        }
      }

      // Occasional sparse pentatonic pluck
      if ((barStep === 6 || barStep === 9 || barStep === 14) && Math.random() < 0.26) {
        const note = bar.pluckPool[Math.floor(Math.random() * bar.pluckPool.length)];
        this.playLofiPluck(note, t + 0.006, tapeLp, reverbSend);
      }
    };

    const tick = (): void => {
      if (session.stopped || !this.ctx) return;
      const current = this.ctx.currentTime;
      if (nextStepTime < current - 0.25) {
        nextStepTime = current + 0.05;
      }
      while (nextStepTime < current + LOOKAHEAD_SEC) {
        scheduleStep(stepIndex, nextStepTime);
        stepIndex += 1;
        nextStepTime += sixteenth;
      }
    };

    tick();
    session.timerId = window.setInterval(tick, SCHEDULER_INTERVAL_MS);
  }

  private playLofiChord(
    freqs: readonly number[],
    startTime: number,
    duration: number,
    velocity: number,
    dest: AudioNode,
    reverbSend: AudioNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1180, startTime);
    filter.frequency.exponentialRampToValueAtTime(480, startTime + duration);
    filter.Q.setValueAtTime(0.7, startTime);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(1, startTime);
    filter.connect(chordGain);
    chordGain.connect(dest);
    chordGain.connect(reverbSend);

    const voiceScale = (0.095 / Math.sqrt(freqs.length)) * velocity;
    let lastOsc: OscillatorNode | null = null;

    for (let idx = 0; idx < freqs.length; idx++) {
      const freq = freqs[idx];
      const t = startTime + idx * 0.026 + randRange(0, 0.008);
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'triangle';
      oscB.type = 'sine';
      oscA.frequency.setValueAtTime(freq, t);
      oscB.frequency.setValueAtTime(freq, t);
      const drift = randRange(-4, 4);
      oscA.detune.setValueAtTime(drift - 5, t);
      oscB.detune.setValueAtTime(drift + 5, t);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(voiceScale, t + 0.045);
      env.gain.exponentialRampToValueAtTime(voiceScale * 0.42, t + duration * 0.55);
      env.gain.exponentialRampToValueAtTime(0.0001, t + duration);

      oscA.connect(env);
      oscB.connect(env);
      env.connect(filter);

      const endAt = t + duration + 0.06;
      oscA.start(t);
      oscB.start(t);
      oscA.stop(endAt);
      oscB.stop(endAt);
      oscA.onended = () => {
        safeDisconnect(oscA);
        safeDisconnect(oscB);
        safeDisconnect(env);
      };
      lastOsc = oscB;
    }

    if (lastOsc) {
      lastOsc.onended = () => {
        safeDisconnect(filter);
        safeDisconnect(chordGain);
      };
    }
  }

  private playLofiBass(
    freq: number,
    startTime: number,
    duration: number,
    velocity: number,
    dest: AudioNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, startTime);

    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(freq * 2, startTime);

    const bodyGain = ctx.createGain();
    bodyGain.gain.setValueAtTime(0.24, startTime);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(280, startTime);

    const env = ctx.createGain();
    const peak = 0.21 * velocity;
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.025);
    env.gain.exponentialRampToValueAtTime(peak * 0.65, startTime + duration * 0.65);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    sub.connect(lp);
    body.connect(bodyGain);
    bodyGain.connect(lp);
    lp.connect(env);
    env.connect(dest);

    const endAt = startTime + duration + 0.05;
    sub.start(startTime);
    body.start(startTime);
    sub.stop(endAt);
    body.stop(endAt);
    sub.onended = () => {
      safeDisconnect(sub);
      safeDisconnect(body);
      safeDisconnect(bodyGain);
      safeDisconnect(lp);
      safeDisconnect(env);
    };
  }

  private playLofiKick(startTime: number, velocity: number, dest: AudioNode): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(112, startTime);
    osc.frequency.exponentialRampToValueAtTime(46, startTime + 0.085);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(170, startTime);

    const env = ctx.createGain();
    const peak = 0.26 * velocity;
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.21);

    osc.connect(lp);
    lp.connect(env);
    env.connect(dest);

    osc.start(startTime);
    osc.stop(startTime + 0.23);
    osc.onended = () => {
      safeDisconnect(osc);
      safeDisconnect(lp);
      safeDisconnect(env);
    };
  }

  private playLofiSnare(
    startTime: number,
    velocity: number,
    dest: AudioNode,
    reverbSend: AudioNode,
  ): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    if (!ctx || !buffers) return;

    // Brush noise
    const noise = ctx.createBufferSource();
    noise.buffer = buffers.pink;
    const offset = randRange(0, 2.5);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1550, startTime);
    bp.Q.setValueAtTime(0.85, startTime);

    const noiseEnv = ctx.createGain();
    noiseEnv.gain.setValueAtTime(0.0001, startTime);
    noiseEnv.gain.linearRampToValueAtTime(0.11 * velocity, startTime + 0.008);
    noiseEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.145);

    noise.connect(bp);
    bp.connect(noiseEnv);
    noiseEnv.connect(dest);
    noiseEnv.connect(reverbSend);

    // Muted woody drum body
    const body = ctx.createOscillator();
    body.type = 'triangle';
    body.frequency.setValueAtTime(185, startTime);
    body.frequency.exponentialRampToValueAtTime(125, startTime + 0.055);

    const bodyEnv = ctx.createGain();
    bodyEnv.gain.setValueAtTime(0.0001, startTime);
    bodyEnv.gain.linearRampToValueAtTime(0.065 * velocity, startTime + 0.004);
    bodyEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.075);

    body.connect(bodyEnv);
    bodyEnv.connect(dest);

    noise.start(startTime, offset, 0.17);
    body.start(startTime);
    body.stop(startTime + 0.09);

    noise.onended = () => {
      safeDisconnect(noise);
      safeDisconnect(bp);
      safeDisconnect(noiseEnv);
    };
    body.onended = () => {
      safeDisconnect(body);
      safeDisconnect(bodyEnv);
    };
  }

  private playLofiHat(startTime: number, velocity: number, dest: AudioNode): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    if (!ctx || !buffers) return;

    const noise = ctx.createBufferSource();
    noise.buffer = buffers.white;
    const offset = randRange(0, 2.2);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(5800, startTime);
    bp.Q.setValueAtTime(1.4, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(0.036 * velocity, startTime + 0.003);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.038);

    noise.connect(bp);
    bp.connect(env);
    env.connect(dest);

    noise.start(startTime, offset, 0.05);
    noise.onended = () => {
      safeDisconnect(noise);
      safeDisconnect(bp);
      safeDisconnect(env);
    };
  }

  private playLofiPluck(
    freq: number,
    startTime: number,
    dest: AudioNode,
    reverbSend: AudioNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq, startTime);
    osc.detune.setValueAtTime(randRange(-5, 5), startTime);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(1850, startTime);
    lp.frequency.exponentialRampToValueAtTime(620, startTime + 0.65);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(0.068, startTime + 0.012);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.85);

    osc.connect(lp);
    lp.connect(env);
    env.connect(dest);
    env.connect(reverbSend);

    osc.start(startTime);
    osc.stop(startTime + 0.9);
    osc.onended = () => {
      safeDisconnect(osc);
      safeDisconnect(lp);
      safeDisconnect(env);
    };
  }

  // --- Record 2: Slow Ambient Felt-Piano Arpeggios (~60 BPM) ---
  private runPianoRecord(session: RecordSession): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;

    const dryBus = ctx.createGain();
    dryBus.gain.setValueAtTime(0.76, now);
    dryBus.connect(session.gain);
    session.nodes.push(dryBus);

    const reverbSend = ctx.createGain();
    reverbSend.gain.setValueAtTime(0, now);
    reverbSend.gain.linearRampToValueAtTime(0.82, now + FADE_SEC);
    if (this.musicReverbInput) {
      reverbSend.connect(this.musicReverbInput);
    }
    session.reverbSend = reverbSend;

    const bpm = 60;
    const eighth = 60 / bpm / 2; // 0.5s
    let stepIndex = 0;
    let nextStepTime = now + 0.08;

    const scheduleStep = (step: number, time: number): void => {
      const barStep = step % 8;
      const barIdx = Math.floor(step / 8) % PIANO_BARS.length;
      const bar = PIANO_BARS[barIdx];

      const humanTime = time + randRange(-0.012, 0.016);

      // Deep warm bass note on beat 1 of each bar
      if (barStep === 0) {
        this.playFeltPianoNote(bar.bass, humanTime, 3.8, 0.82, -0.22, dryBus, reverbSend);
      }

      // Occasional meditative breath (skip a non-downbeat note ~10% of the time)
      if (barStep > 0 && Math.random() < 0.1) return;

      const freq = bar.notes[barStep];
      // Gentle expressive phrasing arc across the bar
      const phrasing = 0.62 + 0.28 * Math.sin((barStep / 7) * Math.PI);
      const pan = ((freq - 240) / 420) * 0.45; // bass slightly left, treble slightly right
      this.playFeltPianoNote(
        freq,
        humanTime + (barStep === 0 ? 0.032 : 0),
        2.7,
        phrasing * randRange(0.88, 1.08),
        pan,
        dryBus,
        reverbSend,
      );
    };

    const tick = (): void => {
      if (session.stopped || !this.ctx) return;
      const current = this.ctx.currentTime;
      if (nextStepTime < current - 0.25) {
        nextStepTime = current + 0.06;
      }
      while (nextStepTime < current + LOOKAHEAD_SEC) {
        scheduleStep(stepIndex, nextStepTime);
        stepIndex += 1;
        nextStepTime += eighth;
      }
    };

    tick();
    session.timerId = window.setInterval(tick, SCHEDULER_INTERVAL_MS);
  }

  private playFeltPianoNote(
    freq: number,
    startTime: number,
    decaySec: number,
    velocity: number,
    pan: number,
    dryBus: AudioNode,
    reverbSend: AudioNode,
  ): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    if (!ctx || !buffers) return;

    const noteOut = ctx.createGain();
    noteOut.gain.setValueAtTime(1, startTime);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    const startCut = Math.min(2100, Math.max(620, freq * 4.2));
    const endCut = Math.min(950, Math.max(320, freq * 1.65));
    lp.frequency.setValueAtTime(startCut, startTime);
    lp.frequency.exponentialRampToValueAtTime(endCut, startTime + decaySec * 0.72);
    lp.Q.setValueAtTime(0.6, startTime);

    // Fundamental + soft detuned unison + warm 2nd harmonic
    const fund = ctx.createOscillator();
    fund.type = 'sine';
    fund.frequency.setValueAtTime(freq, startTime);

    const warmTri = ctx.createOscillator();
    warmTri.type = 'triangle';
    warmTri.frequency.setValueAtTime(freq, startTime);
    warmTri.detune.setValueAtTime(randRange(-3.5, 3.5), startTime);

    const harmonic = ctx.createOscillator();
    harmonic.type = 'sine';
    harmonic.frequency.setValueAtTime(freq * 2, startTime);

    const triMix = ctx.createGain();
    triMix.gain.setValueAtTime(0.32, startTime);

    const harmEnv = ctx.createGain();
    harmEnv.gain.setValueAtTime(0.0001, startTime);
    harmEnv.gain.linearRampToValueAtTime(0.11 * velocity, startTime + 0.012);
    harmEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + decaySec * 0.45);

    const mainEnv = ctx.createGain();
    const peak = 0.145 * velocity;
    mainEnv.gain.setValueAtTime(0.0001, startTime);
    mainEnv.gain.linearRampToValueAtTime(peak, startTime + 0.015);
    mainEnv.gain.exponentialRampToValueAtTime(peak * 0.36, startTime + decaySec * 0.42);
    mainEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + decaySec);

    fund.connect(mainEnv);
    warmTri.connect(triMix);
    triMix.connect(mainEnv);
    harmonic.connect(harmEnv);

    mainEnv.connect(lp);
    harmEnv.connect(lp);

    // Soft felt hammer thump transient
    const hammer = ctx.createBufferSource();
    hammer.buffer = buffers.pink;
    const hammerBp = ctx.createBiquadFilter();
    hammerBp.type = 'bandpass';
    hammerBp.frequency.setValueAtTime(Math.min(1350, Math.max(420, freq * 2.2)), startTime);
    hammerBp.Q.setValueAtTime(1.1, startTime);
    const hammerEnv = ctx.createGain();
    hammerEnv.gain.setValueAtTime(0.0001, startTime);
    hammerEnv.gain.linearRampToValueAtTime(0.032 * velocity, startTime + 0.004);
    hammerEnv.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.024);

    hammer.connect(hammerBp);
    hammerBp.connect(hammerEnv);
    hammerEnv.connect(noteOut);

    lp.connect(noteOut);

    const dryTerminal = this.connectWithPan(noteOut, dryBus, pan);
    noteOut.connect(reverbSend);

    const endAt = startTime + decaySec + 0.08;
    fund.start(startTime);
    warmTri.start(startTime);
    harmonic.start(startTime);
    hammer.start(startTime, randRange(0, 2.5), 0.035);

    fund.stop(endAt);
    warmTri.stop(endAt);
    harmonic.stop(startTime + decaySec * 0.5 + 0.05);

    hammer.onended = () => {
      safeDisconnect(hammer);
      safeDisconnect(hammerBp);
      safeDisconnect(hammerEnv);
    };

    fund.onended = () => {
      safeDisconnect(fund);
      safeDisconnect(warmTri);
      safeDisconnect(harmonic);
      safeDisconnect(triMix);
      safeDisconnect(harmEnv);
      safeDisconnect(mainEnv);
      safeDisconnect(lp);
      safeDisconnect(noteOut);
      if (dryTerminal !== noteOut) safeDisconnect(dryTerminal);
    };
  }

  // --- Record 3: Warm Analog Chillwave Pad + Deep Sub + Shimmer Chime ---
  private runSynthRecord(session: RecordSession): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const now = ctx.currentTime;

    // Shared slowly LFO-swept lowpass for lush detuned analog pad
    const padFilter = ctx.createBiquadFilter();
    padFilter.type = 'lowpass';
    padFilter.frequency.setValueAtTime(680, now);
    padFilter.Q.setValueAtTime(1.45, now);

    const padCeiling = ctx.createBiquadFilter();
    padCeiling.type = 'lowpass';
    padCeiling.frequency.setValueAtTime(1850, now);

    const lfo = ctx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.085, now);
    const lfoDepth = ctx.createGain();
    lfoDepth.gain.setValueAtTime(280, now);
    lfo.connect(lfoDepth);
    lfoDepth.connect(padFilter.frequency);
    lfo.start(now);

    const padReverbSend = ctx.createGain();
    padReverbSend.gain.setValueAtTime(0, now);
    padReverbSend.gain.linearRampToValueAtTime(0.75, now + FADE_SEC);
    if (this.musicReverbInput) {
      padReverbSend.connect(this.musicReverbInput);
    }
    session.reverbSend = padReverbSend;

    padFilter.connect(padCeiling);
    padCeiling.connect(session.gain);
    padCeiling.connect(padReverbSend);

    session.stopables.push(lfo);
    session.nodes.push(padFilter, padCeiling, lfo, lfoDepth);

    const beatSec = 60 / 64; // ~0.9375s per beat, 8 beats per chord (~7.5s)
    let stepIndex = 0;
    let nextStepTime = now + 0.08;

    const scheduleStep = (step: number, time: number): void => {
      const chordStep = step % 8;
      const chordIdx = Math.floor(step / 8) % SYNTH_CHORDS.length;
      const chord = SYNTH_CHORDS[chordIdx];

      if (chordStep === 0) {
        this.playSynthPadChord(chord.pad, time, beatSec * 9.2, padFilter);
        this.playSynthSub(chord.sub, time, beatSec * 8.2, session.gain);
      } else if (chordStep === 4) {
        // Gentle mid-bar sub warmth breath
        this.playSynthSub(chord.sub, time, beatSec * 4.2, session.gain, 0.55);
      }

      // Soft shimmer chime sparsely floating above the pad
      if (
        (chordStep === 2 || chordStep === 5 || chordStep === 7) &&
        Math.random() < 0.62
      ) {
        const freq = chord.chimes[Math.floor(Math.random() * chord.chimes.length)];
        this.playSynthShimmer(freq, time + randRange(0, 0.14), session.gain, padReverbSend);
      }
    };

    const tick = (): void => {
      if (session.stopped || !this.ctx) return;
      const current = this.ctx.currentTime;
      if (nextStepTime < current - 0.3) {
        nextStepTime = current + 0.06;
      }
      while (nextStepTime < current + LOOKAHEAD_SEC) {
        scheduleStep(stepIndex, nextStepTime);
        stepIndex += 1;
        nextStepTime += beatSec;
      }
    };

    tick();
    session.timerId = window.setInterval(tick, SCHEDULER_INTERVAL_MS);
  }

  private playSynthPadChord(
    freqs: readonly number[],
    startTime: number,
    duration: number,
    padFilter: BiquadFilterNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const perOscPeak = 0.058 / Math.sqrt(freqs.length);

    freqs.forEach((freq, idx) => {
      const oscA = ctx.createOscillator();
      const oscB = ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscB.type = 'sawtooth';
      oscA.frequency.setValueAtTime(freq, startTime);
      oscB.frequency.setValueAtTime(freq, startTime);
      oscA.detune.setValueAtTime(-8.5 - idx * 0.5, startTime);
      oscB.detune.setValueAtTime(8.5 + idx * 0.5, startTime);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, startTime);
      env.gain.linearRampToValueAtTime(perOscPeak, startTime + 1.55);
      env.gain.linearRampToValueAtTime(perOscPeak * 0.85, startTime + duration - 2.3);
      env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

      oscA.connect(env);
      oscB.connect(env);
      env.connect(padFilter);

      const endAt = startTime + duration + 0.08;
      oscA.start(startTime);
      oscB.start(startTime);
      oscA.stop(endAt);
      oscB.stop(endAt);
      oscA.onended = () => {
        safeDisconnect(oscA);
        safeDisconnect(oscB);
        safeDisconnect(env);
      };
    });
  }

  private playSynthSub(
    freq: number,
    startTime: number,
    duration: number,
    dest: AudioNode,
    scale = 1.0,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(freq, startTime);

    const overtone = ctx.createOscillator();
    overtone.type = 'triangle';
    overtone.frequency.setValueAtTime(freq * 2, startTime);

    const overGain = ctx.createGain();
    overGain.gain.setValueAtTime(0.16, startTime);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(210, startTime);

    const env = ctx.createGain();
    const peak = 0.19 * scale;
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(peak, startTime + 0.85);
    env.gain.linearRampToValueAtTime(peak * 0.72, startTime + duration * 0.72);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    sub.connect(lp);
    overtone.connect(overGain);
    overGain.connect(lp);
    lp.connect(env);
    env.connect(dest);

    const endAt = startTime + duration + 0.06;
    sub.start(startTime);
    overtone.start(startTime);
    sub.stop(endAt);
    overtone.stop(endAt);
    sub.onended = () => {
      safeDisconnect(sub);
      safeDisconnect(overtone);
      safeDisconnect(overGain);
      safeDisconnect(lp);
      safeDisconnect(env);
    };
  }

  private playSynthShimmer(
    freq: number,
    startTime: number,
    dest: AudioNode,
    reverbSend: AudioNode,
  ): void {
    const ctx = this.ctx;
    if (!ctx) return;

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, startTime);

    const fifth = ctx.createOscillator();
    fifth.type = 'sine';
    fifth.frequency.setValueAtTime(freq * 1.5, startTime);
    const fifthGain = ctx.createGain();
    fifthGain.gain.setValueAtTime(0.22, startTime);

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, startTime);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, startTime);
    env.gain.linearRampToValueAtTime(0.044, startTime + 0.04);
    env.gain.exponentialRampToValueAtTime(0.0001, startTime + 2.4);

    osc.connect(lp);
    fifth.connect(fifthGain);
    fifthGain.connect(lp);
    lp.connect(env);

    const dryTerminal = this.connectWithPan(env, dest, randRange(-0.55, 0.55));
    env.connect(reverbSend);

    const endAt = startTime + 2.5;
    osc.start(startTime);
    fifth.start(startTime);
    osc.stop(endAt);
    fifth.stop(endAt);
    osc.onended = () => {
      safeDisconnect(osc);
      safeDisconnect(fifth);
      safeDisconnect(fifthGain);
      safeDisconnect(lp);
      safeDisconnect(env);
      if (dryTerminal !== env) safeDisconnect(dryTerminal);
    };
  }

  // ---------------------------------------------------------------------------
  // 18 Synthesized Foley SFX
  // ---------------------------------------------------------------------------

  // 1. lampClick — crisp brass pull-chain / toggle click
  private playLampClick(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;

    // Two tiny metallic brass impulses (pull + latch snap)
    const offsets = [0, 0.02];
    offsets.forEach((offset, idx) => {
      const t = now + offset;
      const scale = idx === 0 ? 0.65 : 1.0;

      const ping = ctx.createOscillator();
      ping.type = 'triangle';
      ping.frequency.setValueAtTime(idx === 0 ? 3150 : 4200, t);
      ping.frequency.exponentialRampToValueAtTime(1650, t + 0.016);

      const pingEnv = ctx.createGain();
      pingEnv.gain.setValueAtTime(0.0001, t);
      pingEnv.gain.linearRampToValueAtTime(0.16 * scale, t + 0.0015);
      pingEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.019);

      ping.connect(pingEnv);
      pingEnv.connect(dest);
      ping.start(t);
      ping.stop(t + 0.024);
      ping.onended = () => {
        safeDisconnect(ping);
        safeDisconnect(pingEnv);
      };

      const snap = ctx.createBufferSource();
      snap.buffer = buffers.white;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(idx === 0 ? 2500 : 3400, t);
      bp.Q.setValueAtTime(2.4, t);

      const snapEnv = ctx.createGain();
      snapEnv.gain.setValueAtTime(0.0001, t);
      snapEnv.gain.linearRampToValueAtTime(0.24 * scale, t + 0.001);
      snapEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.013);

      snap.connect(bp);
      bp.connect(snapEnv);
      snapEnv.connect(dest);
      snap.start(t, randRange(0, 2), 0.02);
      snap.onended = () => {
        safeDisconnect(snap);
        safeDisconnect(bp);
        safeDisconnect(snapEnv);
      };
    });

    // Subtle brass housing body thud
    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(440, now + 0.018);
    body.frequency.exponentialRampToValueAtTime(210, now + 0.044);
    const bodyEnv = ctx.createGain();
    bodyEnv.gain.setValueAtTime(0.0001, now + 0.018);
    bodyEnv.gain.linearRampToValueAtTime(0.12, now + 0.02);
    bodyEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.046);
    body.connect(bodyEnv);
    bodyEnv.connect(dest);
    body.start(now + 0.018);
    body.stop(now + 0.052);
    body.onended = () => {
      safeDisconnect(body);
      safeDisconnect(bodyEnv);
    };
  }

  // 2. switch — soft tactile click
  private playSwitch(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;

    const body = ctx.createOscillator();
    body.type = 'sine';
    body.frequency.setValueAtTime(640, now);
    body.frequency.exponentialRampToValueAtTime(240, now + 0.02);

    const bodyEnv = ctx.createGain();
    bodyEnv.gain.setValueAtTime(0.0001, now);
    bodyEnv.gain.linearRampToValueAtTime(0.18, now + 0.002);
    bodyEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.024);

    body.connect(bodyEnv);
    bodyEnv.connect(dest);
    body.start(now);
    body.stop(now + 0.03);
    body.onended = () => {
      safeDisconnect(body);
      safeDisconnect(bodyEnv);
    };

    const tick = ctx.createBufferSource();
    tick.buffer = buffers.white;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1750, now);
    bp.Q.setValueAtTime(1.6, now);

    const tickEnv = ctx.createGain();
    tickEnv.gain.setValueAtTime(0.0001, now);
    tickEnv.gain.linearRampToValueAtTime(0.16, now + 0.0015);
    tickEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.015);

    tick.connect(bp);
    bp.connect(tickEnv);
    tickEnv.connect(dest);
    tick.start(now, randRange(0, 2), 0.022);
    tick.onended = () => {
      safeDisconnect(tick);
      safeDisconnect(bp);
      safeDisconnect(tickEnv);
    };
  }

  // 3. curtain — 0.65s soft fabric swoosh
  private playCurtain(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;
    const dur = 0.65;

    const fabric = ctx.createBufferSource();
    fabric.buffer = buffers.pink;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(520, now);
    bp.frequency.exponentialRampToValueAtTime(1480, now + 0.28);
    bp.frequency.exponentialRampToValueAtTime(460, now + dur);
    bp.Q.setValueAtTime(1.05, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.32, now + 0.16);
    env.gain.linearRampToValueAtTime(0.24, now + 0.38);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    fabric.connect(bp);
    bp.connect(env);
    env.connect(dest);
    fabric.start(now, randRange(0, 2.5), dur + 0.05);
    fabric.onended = () => {
      safeDisconnect(fabric);
      safeDisconnect(bp);
      safeDisconnect(env);
    };

    // Delicate curtain ring glide
    const rings = ctx.createBufferSource();
    rings.buffer = buffers.white;
    const ringBp = ctx.createBiquadFilter();
    ringBp.type = 'bandpass';
    ringBp.frequency.setValueAtTime(3200, now);
    ringBp.Q.setValueAtTime(5.5, now);
    const ringEnv = ctx.createGain();
    ringEnv.gain.setValueAtTime(0.0001, now);
    ringEnv.gain.linearRampToValueAtTime(0.035, now + 0.08);
    ringEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.34);

    rings.connect(ringBp);
    ringBp.connect(ringEnv);
    ringEnv.connect(dest);
    rings.start(now, randRange(0, 2), 0.38);
    rings.onended = () => {
      safeDisconnect(rings);
      safeDisconnect(ringBp);
      safeDisconnect(ringEnv);
    };
  }

  // 4. pageFlip — paper rustle sweep
  private playPageFlip(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;

    // Initial edge flick
    const flick = ctx.createBufferSource();
    flick.buffer = buffers.white;
    const flickBp = ctx.createBiquadFilter();
    flickBp.type = 'bandpass';
    flickBp.frequency.setValueAtTime(2700, now);
    flickBp.Q.setValueAtTime(1.8, now);
    const flickEnv = ctx.createGain();
    flickEnv.gain.setValueAtTime(0.0001, now);
    flickEnv.gain.linearRampToValueAtTime(0.14, now + 0.006);
    flickEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);

    flick.connect(flickBp);
    flickBp.connect(flickEnv);
    flickEnv.connect(dest);
    flick.start(now, randRange(0, 2), 0.06);
    flick.onended = () => {
      safeDisconnect(flick);
      safeDisconnect(flickBp);
      safeDisconnect(flickEnv);
    };

    // Airy page turn rustle sweep
    const sweep = ctx.createBufferSource();
    sweep.buffer = buffers.pink;
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(820, now + 0.02);

    const sweepBp = ctx.createBiquadFilter();
    sweepBp.type = 'bandpass';
    sweepBp.frequency.setValueAtTime(1150, now + 0.02);
    sweepBp.frequency.exponentialRampToValueAtTime(3100, now + 0.13);
    sweepBp.frequency.exponentialRampToValueAtTime(1400, now + 0.25);
    sweepBp.Q.setValueAtTime(1.1, now + 0.02);

    const sweepEnv = ctx.createGain();
    sweepEnv.gain.setValueAtTime(0.0001, now + 0.02);
    sweepEnv.gain.linearRampToValueAtTime(0.28, now + 0.085);
    sweepEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.26);

    sweep.connect(hp);
    hp.connect(sweepBp);
    sweepBp.connect(sweepEnv);
    sweepEnv.connect(dest);
    sweep.start(now + 0.02, randRange(0, 2.5), 0.27);
    sweep.onended = () => {
      safeDisconnect(sweep);
      safeDisconnect(hp);
      safeDisconnect(sweepBp);
      safeDisconnect(sweepEnv);
    };

    // Soft page settle
    const settle = ctx.createBufferSource();
    settle.buffer = buffers.pink;
    const settleLp = ctx.createBiquadFilter();
    settleLp.type = 'lowpass';
    settleLp.frequency.setValueAtTime(850, now + 0.2);
    const settleEnv = ctx.createGain();
    settleEnv.gain.setValueAtTime(0.0001, now + 0.2);
    settleEnv.gain.linearRampToValueAtTime(0.11, now + 0.215);
    settleEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);

    settle.connect(settleLp);
    settleLp.connect(settleEnv);
    settleEnv.connect(dest);
    settle.start(now + 0.2, randRange(0, 2.5), 0.1);
    settle.onended = () => {
      safeDisconnect(settle);
      safeDisconnect(settleLp);
      safeDisconnect(settleEnv);
    };
  }

  // 5. keyboard — 1–2 crisp mechanical thock clacks per call
  private playKeyboard(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;

    const hits = Math.random() < 0.34 ? 2 : 1;
    for (let i = 0; i < hits; i++) {
      const t = now + (i === 0 ? 0 : randRange(0.052, 0.088));
      const pitchVar = randRange(0.88, 1.14);

      // Deep creamy "thock" bottom-out
      const thock = ctx.createOscillator();
      thock.type = 'triangle';
      thock.frequency.setValueAtTime(280 * pitchVar, t);
      thock.frequency.exponentialRampToValueAtTime(102 * pitchVar, t + 0.026);

      const thockLp = ctx.createBiquadFilter();
      thockLp.type = 'lowpass';
      thockLp.frequency.setValueAtTime(750, t);

      const thockEnv = ctx.createGain();
      thockEnv.gain.setValueAtTime(0.0001, t);
      thockEnv.gain.linearRampToValueAtTime(0.24, t + 0.002);
      thockEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.032);

      thock.connect(thockLp);
      thockLp.connect(thockEnv);
      thockEnv.connect(dest);
      thock.start(t);
      thock.stop(t + 0.038);
      thock.onended = () => {
        safeDisconnect(thock);
        safeDisconnect(thockLp);
        safeDisconnect(thockEnv);
      };

      // Crisp keycap clack
      const clack = ctx.createBufferSource();
      clack.buffer = buffers.white;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(2600 * pitchVar, t);
      bp.Q.setValueAtTime(1.9, t);

      const clackEnv = ctx.createGain();
      clackEnv.gain.setValueAtTime(0.0001, t);
      clackEnv.gain.linearRampToValueAtTime(0.18, t + 0.0015);
      clackEnv.gain.exponentialRampToValueAtTime(0.0001, t + 0.014);

      clack.connect(bp);
      bp.connect(clackEnv);
      clackEnv.connect(dest);
      clack.start(t, randRange(0, 2.2), 0.02);
      clack.onended = () => {
        safeDisconnect(clack);
        safeDisconnect(bp);
        safeDisconnect(clackEnv);
      };

      // Subtle key return upstroke tick
      const upT = t + randRange(0.034, 0.048);
      const up = ctx.createBufferSource();
      up.buffer = buffers.white;
      const upBp = ctx.createBiquadFilter();
      upBp.type = 'bandpass';
      upBp.frequency.setValueAtTime(3400 * pitchVar, upT);
      upBp.Q.setValueAtTime(2.5, upT);
      const upEnv = ctx.createGain();
      upEnv.gain.setValueAtTime(0.0001, upT);
      upEnv.gain.linearRampToValueAtTime(0.055, upT + 0.001);
      upEnv.gain.exponentialRampToValueAtTime(0.0001, upT + 0.009);

      up.connect(upBp);
      upBp.connect(upEnv);
      upEnv.connect(dest);
      up.start(upT, randRange(0, 2.2), 0.015);
      up.onended = () => {
        safeDisconnect(up);
        safeDisconnect(upBp);
        safeDisconnect(upEnv);
      };
    }
  }

  // 6. coffeeGrind — 1.3s burr grinder motor + noise AM
  private playCoffeeGrind(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;
    const dur = 1.3;

    const bus = ctx.createGain();
    bus.gain.setValueAtTime(0.0001, now);
    bus.gain.linearRampToValueAtTime(1.0, now + 0.12);
    bus.gain.setValueAtTime(1.0, now + dur - 0.24);
    bus.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    bus.connect(dest);

    // Warm burr motor hum with spin-up and spin-down
    const motorA = ctx.createOscillator();
    motorA.type = 'sawtooth';
    motorA.frequency.setValueAtTime(84, now);
    motorA.frequency.exponentialRampToValueAtTime(116, now + 0.14);
    motorA.frequency.setValueAtTime(116, now + dur - 0.24);
    motorA.frequency.exponentialRampToValueAtTime(68, now + dur);

    const motorB = ctx.createOscillator();
    motorB.type = 'triangle';
    motorB.frequency.setValueAtTime(126, now);
    motorB.frequency.exponentialRampToValueAtTime(174, now + 0.14);
    motorB.frequency.setValueAtTime(174, now + dur - 0.24);
    motorB.frequency.exponentialRampToValueAtTime(102, now + dur);

    const motorLp = ctx.createBiquadFilter();
    motorLp.type = 'lowpass';
    motorLp.frequency.setValueAtTime(380, now);

    const motorGain = ctx.createGain();
    motorGain.gain.setValueAtTime(0.14, now);

    motorA.connect(motorLp);
    motorB.connect(motorLp);
    motorLp.connect(motorGain);
    motorGain.connect(bus);

    // AM-modulated bean grinding crunch noise
    const crunch = ctx.createBufferSource();
    crunch.buffer = buffers.pink;
    crunch.loop = true;

    const crunchBp = ctx.createBiquadFilter();
    crunchBp.type = 'bandpass';
    crunchBp.frequency.setValueAtTime(1350, now);
    crunchBp.frequency.linearRampToValueAtTime(1850, now + 0.65);
    crunchBp.frequency.linearRampToValueAtTime(1100, now + dur);
    crunchBp.Q.setValueAtTime(0.95, now);

    const amGain = ctx.createGain();
    amGain.gain.setValueAtTime(0.24, now);

    const amLfo = ctx.createOscillator();
    amLfo.type = 'sine';
    amLfo.frequency.setValueAtTime(25, now);
    amLfo.frequency.linearRampToValueAtTime(30, now + 0.5);
    amLfo.frequency.linearRampToValueAtTime(16, now + dur);

    const amDepth = ctx.createGain();
    amDepth.gain.setValueAtTime(0.13, now);
    amLfo.connect(amDepth);
    amDepth.connect(amGain.gain);

    crunch.connect(crunchBp);
    crunchBp.connect(amGain);
    amGain.connect(bus);

    // Sparse roasted bean crackles
    for (let i = 0; i < 9; i++) {
      const popT = now + randRange(0.12, dur - 0.25);
      const popSrc = ctx.createBufferSource();
      popSrc.buffer = buffers.white;
      const popBp = ctx.createBiquadFilter();
      popBp.type = 'bandpass';
      popBp.frequency.setValueAtTime(randRange(2100, 3600), popT);
      popBp.Q.setValueAtTime(2.2, popT);
      const popEnv = ctx.createGain();
      popEnv.gain.setValueAtTime(0.0001, popT);
      popEnv.gain.linearRampToValueAtTime(randRange(0.08, 0.15), popT + 0.003);
      popEnv.gain.exponentialRampToValueAtTime(0.0001, popT + 0.022);

      popSrc.connect(popBp);
      popBp.connect(popEnv);
      popEnv.connect(bus);
      popSrc.start(popT, randRange(0, 2), 0.028);
      popSrc.onended = () => {
        safeDisconnect(popSrc);
        safeDisconnect(popBp);
        safeDisconnect(popEnv);
      };
    }

    const endAt = now + dur + 0.04;
    motorA.start(now);
    motorB.start(now);
    crunch.start(now, randRange(0, 2));
    amLfo.start(now);

    motorA.stop(endAt);
    motorB.stop(endAt);
    crunch.stop(endAt);
    amLfo.stop(endAt);

    motorA.onended = () => {
      safeDisconnect(motorA);
      safeDisconnect(motorB);
      safeDisconnect(motorLp);
      safeDisconnect(motorGain);
      safeDisconnect(crunch);
      safeDisconnect(crunchBp);
      safeDisconnect(amGain);
      safeDisconnect(amLfo);
      safeDisconnect(amDepth);
      safeDisconnect(bus);
    };
  }

  // 7. coffeeBrew — 2.2s espresso steam hiss + soft drip gurgle
  private playCoffeeBrew(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;
    const dur = 2.2;

    // Espresso steam hiss
    const steam = ctx.createBufferSource();
    steam.buffer = buffers.pink;
    steam.loop = true;

    const steamHp = ctx.createBiquadFilter();
    steamHp.type = 'highpass';
    steamHp.frequency.setValueAtTime(1250, now);

    const steamLp = ctx.createBiquadFilter();
    steamLp.type = 'lowpass';
    steamLp.frequency.setValueAtTime(4600, now);
    steamLp.frequency.linearRampToValueAtTime(3400, now + dur);

    const steamEnv = ctx.createGain();
    steamEnv.gain.setValueAtTime(0.0001, now);
    steamEnv.gain.linearRampToValueAtTime(0.24, now + 0.26);
    steamEnv.gain.linearRampToValueAtTime(0.2, now + 1.35);
    steamEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    steam.connect(steamHp);
    steamHp.connect(steamLp);
    steamLp.connect(steamEnv);
    steamEnv.connect(dest);

    // Subtle warm machine pump purr
    const pump = ctx.createOscillator();
    pump.type = 'sine';
    pump.frequency.setValueAtTime(64, now);
    const pumpEnv = ctx.createGain();
    pumpEnv.gain.setValueAtTime(0.0001, now);
    pumpEnv.gain.linearRampToValueAtTime(0.075, now + 0.15);
    pumpEnv.gain.setValueAtTime(0.075, now + 1.3);
    pumpEnv.gain.exponentialRampToValueAtTime(0.0001, now + 1.75);
    pump.connect(pumpEnv);
    pumpEnv.connect(dest);

    // Soft espresso drips & cup gurgles
    const dripTimes = [0.42, 0.68, 0.92, 1.18, 1.42, 1.65, 1.88, 2.04];
    dripTimes.forEach((offset, idx) => {
      const t = now + offset + randRange(-0.04, 0.04);
      const baseF = randRange(460, 740) + idx * 24;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseF, t);
      osc.frequency.exponentialRampToValueAtTime(baseF * randRange(1.55, 1.95), t + 0.036);

      const env = ctx.createGain();
      const peak = randRange(0.055, 0.105);
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(peak, t + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.048);

      osc.connect(env);
      env.connect(dest);
      osc.start(t);
      osc.stop(t + 0.055);
      osc.onended = () => {
        safeDisconnect(osc);
        safeDisconnect(env);
      };
    });

    steam.start(now, randRange(0, 1.5));
    pump.start(now);
    steam.stop(now + dur + 0.05);
    pump.stop(now + 1.8);

    steam.onended = () => {
      safeDisconnect(steam);
      safeDisconnect(steamHp);
      safeDisconnect(steamLp);
      safeDisconnect(steamEnv);
    };
    pump.onended = () => {
      safeDisconnect(pump);
      safeDisconnect(pumpEnv);
    };
  }

  // 8. needleDrop — soft vinyl thump + crackle
  private playNeedleDrop(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;

    // Warm low turntable cartridge thump
    const thump = ctx.createOscillator();
    thump.type = 'sine';
    thump.frequency.setValueAtTime(118, now);
    thump.frequency.exponentialRampToValueAtTime(42, now + 0.085);

    const thumpLp = ctx.createBiquadFilter();
    thumpLp.type = 'lowpass';
    thumpLp.frequency.setValueAtTime(220, now);

    const thumpEnv = ctx.createGain();
    thumpEnv.gain.setValueAtTime(0.0001, now);
    thumpEnv.gain.linearRampToValueAtTime(0.32, now + 0.006);
    thumpEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);

    thump.connect(thumpLp);
    thumpLp.connect(thumpEnv);
    thumpEnv.connect(dest);
    thump.start(now);
    thump.stop(now + 0.16);
    thump.onended = () => {
      safeDisconnect(thump);
      safeDisconnect(thumpLp);
      safeDisconnect(thumpEnv);
    };

    // Stylus contact touch + 4 tiny lead-in vinyl crackles
    const touch = ctx.createBufferSource();
    touch.buffer = buffers.pink;
    const touchBp = ctx.createBiquadFilter();
    touchBp.type = 'bandpass';
    touchBp.frequency.setValueAtTime(1750, now);
    touchBp.Q.setValueAtTime(1.2, now);
    const touchEnv = ctx.createGain();
    touchEnv.gain.setValueAtTime(0.0001, now);
    touchEnv.gain.linearRampToValueAtTime(0.14, now + 0.008);
    touchEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    touch.connect(touchBp);
    touchBp.connect(touchEnv);
    touchEnv.connect(dest);
    touch.start(now, randRange(0, 2), 0.08);
    touch.onended = () => {
      safeDisconnect(touch);
      safeDisconnect(touchBp);
      safeDisconnect(touchEnv);
    };

    const crackleOffsets = [0.055, 0.115, 0.19, 0.27];
    crackleOffsets.forEach((off) => {
      const t = now + off + randRange(-0.015, 0.015);
      const pop = ctx.createBufferSource();
      pop.buffer = buffers.white;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(randRange(2400, 4400), t);
      bp.Q.setValueAtTime(2.6, t);
      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(randRange(0.06, 0.13), t + 0.001);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.008);

      pop.connect(bp);
      bp.connect(env);
      env.connect(dest);
      pop.start(t, randRange(0, 2.2), 0.014);
      pop.onended = () => {
        safeDisconnect(pop);
        safeDisconnect(bp);
        safeDisconnect(env);
      };
    });
  }

  // 9. needleLift — subtle stylus lift
  private playNeedleLift(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;

    // Gentle upward brush off vinyl
    const brush = ctx.createBufferSource();
    brush.buffer = buffers.white;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1900, now);
    bp.frequency.exponentialRampToValueAtTime(3200, now + 0.05);
    bp.Q.setValueAtTime(1.8, now);

    const brushEnv = ctx.createGain();
    brushEnv.gain.setValueAtTime(0.0001, now);
    brushEnv.gain.linearRampToValueAtTime(0.11, now + 0.008);
    brushEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);

    brush.connect(bp);
    bp.connect(brushEnv);
    brushEnv.connect(dest);
    brush.start(now, randRange(0, 2), 0.07);
    brush.onended = () => {
      safeDisconnect(brush);
      safeDisconnect(bp);
      safeDisconnect(brushEnv);
    };

    // Subtle lift tone + tonearm rest detent
    const lift = ctx.createOscillator();
    lift.type = 'sine';
    lift.frequency.setValueAtTime(240, now);
    lift.frequency.exponentialRampToValueAtTime(430, now + 0.045);
    const liftEnv = ctx.createGain();
    liftEnv.gain.setValueAtTime(0.0001, now);
    liftEnv.gain.linearRampToValueAtTime(0.065, now + 0.008);
    liftEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.055);
    lift.connect(liftEnv);
    liftEnv.connect(dest);
    lift.start(now);
    lift.stop(now + 0.065);
    lift.onended = () => {
      safeDisconnect(lift);
      safeDisconnect(liftEnv);
    };

    const rest = ctx.createOscillator();
    rest.type = 'triangle';
    rest.frequency.setValueAtTime(1280, now + 0.085);
    rest.frequency.exponentialRampToValueAtTime(620, now + 0.105);
    const restEnv = ctx.createGain();
    restEnv.gain.setValueAtTime(0.0001, now + 0.085);
    restEnv.gain.linearRampToValueAtTime(0.06, now + 0.087);
    restEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
    rest.connect(restEnv);
    restEnv.connect(dest);
    rest.start(now + 0.085);
    rest.stop(now + 0.12);
    rest.onended = () => {
      safeDisconnect(rest);
      safeDisconnect(restEnv);
    };
  }

  // 10. dogBark — one friendly soft happy woof
  private playDogBark(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;

    // Warm vocal chord oscillator with cheerful woof contour
    const vocal = ctx.createOscillator();
    vocal.type = 'sawtooth';
    vocal.frequency.setValueAtTime(245, now);
    vocal.frequency.exponentialRampToValueAtTime(365, now + 0.055);
    vocal.frequency.exponentialRampToValueAtTime(195, now + 0.21);

    // Parallel "oo / woof" formant resonators
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.setValueAtTime(520, now);
    f1.frequency.linearRampToValueAtTime(680, now + 0.06);
    f1.frequency.linearRampToValueAtTime(440, now + 0.21);
    f1.Q.setValueAtTime(3.0, now);

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.setValueAtTime(1080, now);
    f2.frequency.linearRampToValueAtTime(1260, now + 0.06);
    f2.frequency.linearRampToValueAtTime(860, now + 0.21);
    f2.Q.setValueAtTime(3.6, now);

    const softLp = ctx.createBiquadFilter();
    softLp.type = 'lowpass';
    softLp.frequency.setValueAtTime(1750, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.36, now + 0.024);
    env.gain.exponentialRampToValueAtTime(0.18, now + 0.12);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.23);

    vocal.connect(f1);
    vocal.connect(f2);
    f1.connect(softLp);
    f2.connect(softLp);
    softLp.connect(env);
    env.connect(dest);

    let wetSend: GainNode | null = null;
    if (this.worldReverbInput) {
      wetSend = ctx.createGain();
      wetSend.gain.setValueAtTime(0.22 * perceptualGain(this.volumes.sfx), now);
      env.connect(wetSend);
      wetSend.connect(this.worldReverbInput);
    }

    // Soft breathy "w-" onset puff
    const puff = ctx.createBufferSource();
    puff.buffer = buffers.pink;
    const puffBp = ctx.createBiquadFilter();
    puffBp.type = 'bandpass';
    puffBp.frequency.setValueAtTime(820, now);
    puffBp.Q.setValueAtTime(1.4, now);
    const puffEnv = ctx.createGain();
    puffEnv.gain.setValueAtTime(0.0001, now);
    puffEnv.gain.linearRampToValueAtTime(0.12, now + 0.015);
    puffEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    puff.connect(puffBp);
    puffBp.connect(puffEnv);
    puffEnv.connect(dest);

    vocal.start(now);
    vocal.stop(now + 0.25);
    puff.start(now, randRange(0, 2), 0.08);

    puff.onended = () => {
      safeDisconnect(puff);
      safeDisconnect(puffBp);
      safeDisconnect(puffEnv);
    };
    vocal.onended = () => {
      safeDisconnect(vocal);
      safeDisconnect(f1);
      safeDisconnect(f2);
      safeDisconnect(softLp);
      safeDisconnect(env);
      safeDisconnect(wetSend);
    };
  }

  // 11. dogPant — 2 soft happy breaths
  private playDogPant(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;

    const offsets = [0, 0.25];
    offsets.forEach((off, idx) => {
      const t = now + off;
      const breath = ctx.createBufferSource();
      breath.buffer = buffers.pink;

      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(idx === 0 ? 960 : 1060, t);
      bp.frequency.linearRampToValueAtTime(1320, t + 0.09);
      bp.frequency.linearRampToValueAtTime(920, t + 0.16);
      bp.Q.setValueAtTime(2.1, t);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.16, t + 0.045);
      env.gain.exponentialRampToValueAtTime(0.0001, t + 0.165);

      breath.connect(bp);
      bp.connect(env);
      env.connect(dest);
      breath.start(t, randRange(0, 2.5), 0.19);
      breath.onended = () => {
        safeDisconnect(breath);
        safeDisconnect(bp);
        safeDisconnect(env);
      };
    });
  }

  // 12. phoneBuzz — double vibration hum
  private playPhoneBuzz(): void {
    const ctx = this.ctx;
    const dest = this.sfxBus;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;

    const pulses = [0, 0.24];
    pulses.forEach((off) => {
      const t = now + off;
      const dur = 0.155;

      const oscA = ctx.createOscillator();
      oscA.type = 'triangle';
      oscA.frequency.setValueAtTime(148, t);

      const oscB = ctx.createOscillator();
      oscB.type = 'sawtooth';
      oscB.frequency.setValueAtTime(296, t);

      const mixB = ctx.createGain();
      mixB.gain.setValueAtTime(0.32, t);

      // Woody desk resonance
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(290, t);
      bp.Q.setValueAtTime(1.3, t);

      const lp = ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(680, t);

      const amGain = ctx.createGain();
      amGain.gain.setValueAtTime(0.74, t);

      const am = ctx.createOscillator();
      am.type = 'sine';
      am.frequency.setValueAtTime(31, t);
      const amDepth = ctx.createGain();
      amDepth.gain.setValueAtTime(0.24, t);

      const env = ctx.createGain();
      env.gain.setValueAtTime(0.0001, t);
      env.gain.linearRampToValueAtTime(0.28, t + 0.015);
      env.gain.setValueAtTime(0.26, t + dur - 0.02);
      env.gain.exponentialRampToValueAtTime(0.0001, t + dur);

      am.connect(amDepth);
      amDepth.connect(amGain.gain);

      oscA.connect(bp);
      oscB.connect(mixB);
      mixB.connect(bp);
      bp.connect(lp);
      lp.connect(amGain);
      amGain.connect(env);
      env.connect(dest);

      oscA.start(t);
      oscB.start(t);
      am.start(t);
      oscA.stop(t + dur + 0.02);
      oscB.stop(t + dur + 0.02);
      am.stop(t + dur + 0.02);

      oscA.onended = () => {
        safeDisconnect(oscA);
        safeDisconnect(oscB);
        safeDisconnect(mixB);
        safeDisconnect(bp);
        safeDisconnect(lp);
        safeDisconnect(amGain);
        safeDisconnect(am);
        safeDisconnect(amDepth);
        safeDisconnect(env);
      };
    });
  }

  // 13. paper — short paper tap
  private playPaper(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;

    const rustle = ctx.createBufferSource();
    rustle.buffer = buffers.pink;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1950, now);
    bp.Q.setValueAtTime(1.15, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.22, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);

    rustle.connect(bp);
    bp.connect(env);
    env.connect(dest);
    rustle.start(now, randRange(0, 2.5), 0.09);
    rustle.onended = () => {
      safeDisconnect(rustle);
      safeDisconnect(bp);
      safeDisconnect(env);
    };

    const tap = ctx.createOscillator();
    tap.type = 'sine';
    tap.frequency.setValueAtTime(340, now);
    tap.frequency.exponentialRampToValueAtTime(175, now + 0.032);
    const tapEnv = ctx.createGain();
    tapEnv.gain.setValueAtTime(0.0001, now);
    tapEnv.gain.linearRampToValueAtTime(0.11, now + 0.003);
    tapEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.038);
    tap.connect(tapEnv);
    tapEnv.connect(dest);
    tap.start(now);
    tap.stop(now + 0.044);
    tap.onended = () => {
      safeDisconnect(tap);
      safeDisconnect(tapEnv);
    };
  }

  // 14. pop — warm bubble pop
  private playPop(): void {
    const ctx = this.ctx;
    const dest = this.sfxBus;
    if (!ctx || !dest) return;
    const now = ctx.currentTime;
    const base = randRange(255, 305);

    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 2.35, now + 0.055);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.26, now + 0.006);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.072);

    osc.connect(env);
    env.connect(dest);
    osc.start(now);
    osc.stop(now + 0.082);
    osc.onended = () => {
      safeDisconnect(osc);
      safeDisconnect(env);
    };
  }

  // 15. whoosh — airy camera zoom swoosh
  private playWhoosh(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;
    const dur = 0.36;

    const air = ctx.createBufferSource();
    air.buffer = buffers.pink;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(280, now);
    bp.frequency.exponentialRampToValueAtTime(1650, now + 0.14);
    bp.frequency.exponentialRampToValueAtTime(340, now + dur);
    bp.Q.setValueAtTime(1.35, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.32, now + 0.11);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    air.connect(bp);
    bp.connect(env);
    env.connect(dest);
    air.start(now, randRange(0, 2.5), dur + 0.04);
    air.onended = () => {
      safeDisconnect(air);
      safeDisconnect(bp);
      safeDisconnect(env);
    };

    // Soft tonal air movement
    const tone = ctx.createOscillator();
    tone.type = 'sine';
    tone.frequency.setValueAtTime(135, now);
    tone.frequency.exponentialRampToValueAtTime(220, now + 0.14);
    tone.frequency.exponentialRampToValueAtTime(105, now + dur);
    const toneEnv = ctx.createGain();
    toneEnv.gain.setValueAtTime(0.0001, now);
    toneEnv.gain.linearRampToValueAtTime(0.065, now + 0.1);
    toneEnv.gain.exponentialRampToValueAtTime(0.0001, now + dur);
    tone.connect(toneEnv);
    toneEnv.connect(dest);
    tone.start(now);
    tone.stop(now + dur + 0.03);
    tone.onended = () => {
      safeDisconnect(tone);
      safeDisconnect(toneEnv);
    };
  }

  // 16. thunder — deep distant rolling rumble (shared by SFX & storm weather)
  private playThunder(targetBus: AudioNode, intensity: number): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    if (!ctx || !buffers) return;
    const now = ctx.currentTime;
    const dur = 3.3;

    const rumble = ctx.createBufferSource();
    rumble.buffer = buffers.brown;
    rumble.loop = true;

    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, now);
    lp.frequency.exponentialRampToValueAtTime(115, now + 0.7);
    lp.frequency.exponentialRampToValueAtTime(215, now + 1.15);
    lp.frequency.exponentialRampToValueAtTime(68, now + dur);
    lp.Q.setValueAtTime(0.85, now);

    // Multi-peak rolling thunder envelope
    const env = ctx.createGain();
    const peak = 0.56 * intensity;
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(peak, now + 0.22);
    env.gain.exponentialRampToValueAtTime(peak * 0.44, now + 0.85);
    env.gain.linearRampToValueAtTime(peak * 0.72, now + 1.25);
    env.gain.exponentialRampToValueAtTime(peak * 0.22, now + 2.2);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    rumble.connect(lp);
    lp.connect(env);
    const terminal = this.connectWithPan(env, targetBus, randRange(-0.45, 0.45));

    // Sub-bass distant pressure wave
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(58, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 1.9);
    const subEnv = ctx.createGain();
    subEnv.gain.setValueAtTime(0.0001, now);
    subEnv.gain.linearRampToValueAtTime(0.18 * intensity, now + 0.25);
    subEnv.gain.exponentialRampToValueAtTime(0.0001, now + 2.2);
    sub.connect(subEnv);
    subEnv.connect(targetBus);

    let wetSend: GainNode | null = null;
    if (this.worldReverbInput) {
      const busVol =
        targetBus === this.sfxBus ? this.volumes.sfx : this.volumes.rain;
      wetSend = ctx.createGain();
      wetSend.gain.setValueAtTime(0.32 * perceptualGain(busVol), now);
      env.connect(wetSend);
      wetSend.connect(this.worldReverbInput);
    }

    rumble.start(now, randRange(0, 2));
    sub.start(now);
    rumble.stop(now + dur + 0.06);
    sub.stop(now + 2.3);

    sub.onended = () => {
      safeDisconnect(sub);
      safeDisconnect(subEnv);
    };
    rumble.onended = () => {
      safeDisconnect(rumble);
      safeDisconnect(lp);
      safeDisconnect(env);
      if (terminal !== env) safeDisconnect(terminal);
      safeDisconnect(wetSend);
    };
  }

  // 17. uiTick — subtle micro click
  private playUiTick(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;

    const ping = ctx.createOscillator();
    ping.type = 'sine';
    ping.frequency.setValueAtTime(1580, now);
    ping.frequency.exponentialRampToValueAtTime(980, now + 0.014);

    const pingEnv = ctx.createGain();
    pingEnv.gain.setValueAtTime(0.0001, now);
    pingEnv.gain.linearRampToValueAtTime(0.11, now + 0.0015);
    pingEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.017);

    ping.connect(pingEnv);
    pingEnv.connect(dest);
    ping.start(now);
    ping.stop(now + 0.022);
    ping.onended = () => {
      safeDisconnect(ping);
      safeDisconnect(pingEnv);
    };

    const micro = ctx.createBufferSource();
    micro.buffer = buffers.white;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(3800, now);
    bp.Q.setValueAtTime(3.0, now);
    const microEnv = ctx.createGain();
    microEnv.gain.setValueAtTime(0.0001, now);
    microEnv.gain.linearRampToValueAtTime(0.065, now + 0.001);
    microEnv.gain.exponentialRampToValueAtTime(0.0001, now + 0.007);

    micro.connect(bp);
    bp.connect(microEnv);
    microEnv.connect(dest);
    micro.start(now, randRange(0, 2), 0.012);
    micro.onended = () => {
      safeDisconnect(micro);
      safeDisconnect(bp);
      safeDisconnect(microEnv);
    };
  }

  // 18. stickyNote — soft adhesive peel / stick
  private playStickyNote(): void {
    const ctx = this.ctx;
    const buffers = this.buffers;
    const dest = this.sfxBus;
    if (!ctx || !buffers || !dest) return;
    const now = ctx.currentTime;
    const dur = 0.17;

    // Tacky fiber peel sweep with fast subtle AM flutter
    const peel = ctx.createBufferSource();
    peel.buffer = buffers.white;

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.frequency.exponentialRampToValueAtTime(3450, now + dur);
    bp.Q.setValueAtTime(1.6, now);

    const amGain = ctx.createGain();
    amGain.gain.setValueAtTime(0.7, now);

    const am = ctx.createOscillator();
    am.type = 'sine';
    am.frequency.setValueAtTime(46, now);
    const amDepth = ctx.createGain();
    amDepth.gain.setValueAtTime(0.28, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.18, now + 0.025);
    env.gain.linearRampToValueAtTime(0.16, now + dur - 0.035);
    env.gain.exponentialRampToValueAtTime(0.0001, now + dur);

    am.connect(amDepth);
    amDepth.connect(amGain.gain);

    peel.connect(bp);
    bp.connect(amGain);
    amGain.connect(env);
    env.connect(dest);

    peel.start(now, randRange(0, 2.2), dur + 0.02);
    am.start(now);
    am.stop(now + dur + 0.02);

    peel.onended = () => {
      safeDisconnect(peel);
      safeDisconnect(bp);
      safeDisconnect(amGain);
      safeDisconnect(am);
      safeDisconnect(amDepth);
      safeDisconnect(env);
    };

    // Tiny paper snap release at the end
    const snapT = now + dur - 0.025;
    const snap = ctx.createBufferSource();
    snap.buffer = buffers.pink;
    const snapBp = ctx.createBiquadFilter();
    snapBp.type = 'bandpass';
    snapBp.frequency.setValueAtTime(2350, snapT);
    snapBp.Q.setValueAtTime(1.4, snapT);
    const snapEnv = ctx.createGain();
    snapEnv.gain.setValueAtTime(0.0001, snapT);
    snapEnv.gain.linearRampToValueAtTime(0.14, snapT + 0.004);
    snapEnv.gain.exponentialRampToValueAtTime(0.0001, snapT + 0.03);

    snap.connect(snapBp);
    snapBp.connect(snapEnv);
    snapEnv.connect(dest);
    snap.start(snapT, randRange(0, 2), 0.04);
    snap.onended = () => {
      safeDisconnect(snap);
      safeDisconnect(snapBp);
      safeDisconnect(snapEnv);
    };
  }
}

export const ambient = new AmbientEngine();
