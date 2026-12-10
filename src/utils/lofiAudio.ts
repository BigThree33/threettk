/**
 * 轻量级 Web Audio API 温暖 Lo-fi 黑胶氛围音效引擎
 * 零外部音频文件依赖：实时合成柔和的黑胶暖底噪 + 缓慢温暖的 Lo-fi 电钢和弦进行。
 */
class CozyLofiAudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private noiseNode: AudioBufferSourceNode | null = null;
  private chordTimer: number | null = null;
  private chordIndex = 0;
  private playing = false;

  // 温暖治愈的 Lo-fi Jazz 和弦频率（Fmaj7 -> Em7 -> Dm7 -> Cmaj9）
  private readonly chords: number[][] = [
    [174.61, 220.0, 261.63, 329.63], // Fmaj7
    [164.81, 196.0, 246.94, 293.66], // Em7
    [146.83, 174.61, 220.0, 261.63], // Dm7
    [130.81, 196.0, 246.94, 293.66], // Cmaj9
  ];

  public isPlaying(): boolean {
    return this.playing;
  }

  public toggle(): boolean {
    if (this.playing) {
      this.stop();
      return false;
    }
    this.start();
    return true;
  }

  public start(): void {
    if (this.playing) return;

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }

    const now = this.ctx.currentTime;
    const master = this.ctx.createGain();
    master.gain.setValueAtTime(0.0001, now);
    master.gain.exponentialRampToValueAtTime(0.32, now + 1.2);
    master.connect(this.ctx.destination);
    this.masterGain = master;

    this.startVinylCrackle(master);
    this.playing = true;

    this.playWarmChord();
    this.chordTimer = window.setInterval(() => {
      if (this.playing) {
        this.playWarmChord();
      }
    }, 4200);
  }

  public stop(): void {
    if (!this.playing) return;
    this.playing = false;

    if (this.chordTimer !== null) {
      window.clearInterval(this.chordTimer);
      this.chordTimer = null;
    }

    if (this.ctx && this.masterGain) {
      const now = this.ctx.currentTime;
      const gain = this.masterGain;
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(Math.max(gain.gain.value, 0.0001), now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.55);

      const noise = this.noiseNode;
      this.noiseNode = null;
      this.masterGain = null;

      window.setTimeout(() => {
        try {
          noise?.stop();
          noise?.disconnect();
          gain.disconnect();
        } catch {
          // ignore already stopped audio nodes
        }
      }, 620);
    }
  }

  private startVinylCrackle(target: GainNode): void {
    if (!this.ctx) return;

    const sampleRate = this.ctx.sampleRate;
    const length = sampleRate * 3;
    const buffer = this.ctx.createBuffer(1, length, sampleRate);
    const data = buffer.getChannelData(0);

    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      // 粉红/棕噪基底模拟温暖模拟设备底噪
      const white = Math.random() * 2 - 1;
      lastOut = (lastOut + 0.03 * white) / 1.03;
      let sample = lastOut * 0.45;
      // 偶尔轻微黑胶爆豆声
      if (Math.random() > 0.99945) {
        sample += (Math.random() * 2 - 1) * 0.45;
      }
      data[i] = sample;
    }

    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;

    const bandpass = this.ctx.createBiquadFilter();
    bandpass.type = 'bandpass';
    bandpass.frequency.value = 1400;
    bandpass.Q.value = 0.7;

    const noiseGain = this.ctx.createGain();
    noiseGain.gain.value = 0.14;

    noise.connect(bandpass);
    bandpass.connect(noiseGain);
    noiseGain.connect(target);
    noise.start();

    this.noiseNode = noise;
  }

  private playWarmChord(): void {
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    const notes = this.chords[this.chordIndex % this.chords.length];
    this.chordIndex += 1;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(920, now);
    filter.frequency.exponentialRampToValueAtTime(480, now + 3.8);
    filter.connect(this.masterGain);

    notes.forEach((freq, idx) => {
      if (!this.ctx) return;
      const osc = this.ctx.createOscillator();
      const noteGain = this.ctx.createGain();

      osc.type = idx === 0 ? 'triangle' : 'sine';
      // 极微小的 Lo-fi 磁带音高漂移
      const detune = (Math.random() - 0.5) * 6;
      osc.frequency.setValueAtTime(freq, now + idx * 0.045);
      osc.detune.setValueAtTime(detune, now);

      const startAt = now + idx * 0.045;
      noteGain.gain.setValueAtTime(0.0001, startAt);
      noteGain.gain.linearRampToValueAtTime(idx === 0 ? 0.16 : 0.11, startAt + 0.35);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, startAt + 4.0);

      osc.connect(noteGain);
      noteGain.connect(filter);
      osc.start(startAt);
      osc.stop(startAt + 4.1);
    });
  }
}

export const lofiAudio = new CozyLofiAudioEngine();
