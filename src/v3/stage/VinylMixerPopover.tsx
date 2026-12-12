import { useEffect, useRef } from 'react';
import {
  CloudLightning,
  CloudRain,
  Disc3,
  Moon,
  Pause,
  Play,
  Sparkles,
  Sun,
  Sunset,
  Volume2,
  X,
} from 'lucide-react';
import type { DayPhaseSetting, RecordId, Weather } from '../types';

export type MixerChannel = 'master' | 'music' | 'rain' | 'ambience' | 'sfx';

export interface VinylMixerPopoverProps {
  open: boolean;
  onClose: () => void;
  music: RecordId | null;
  onSelectRecord: (id: RecordId | null) => void;
  volumes: Record<MixerChannel, number>;
  onVolumeChange: (ch: MixerChannel, value: number) => void;
  weather: Weather;
  onWeatherChange: (w: Weather) => void;
  phaseSetting: DayPhaseSetting;
  onPhaseChange: (p: DayPhaseSetting) => void;
}

const RECORDS: { id: RecordId; name: string; sub: string; tint: string; labelColor: string }[] = [
  { id: 'lofi', name: '雨夜 Lo-fi', sub: '72 BPM · 爵士电钢 & 黑胶底噪', tint: '#d99a4e', labelColor: '#d97a3a' },
  { id: 'piano', name: '毛毡钢琴', sub: '60 BPM · 慢速柔焦独奏混响', tint: '#e4d5be', labelColor: '#c9a678' },
  { id: 'synth', name: '微光合成器', sub: '氛围模拟 Pad · 深夜沉思', tint: '#6f9ac9', labelColor: '#4a7ab0' },
];

const SLIDERS: { ch: MixerChannel; label: string }[] = [
  { ch: 'music', label: '唱片音乐' },
  { ch: 'rain', label: '窗外雨声' },
  { ch: 'ambience', label: '自然环境' },
  { ch: 'sfx', label: '交互音效' },
];

export function VinylMixerPopover({
  open,
  onClose,
  music,
  onSelectRecord,
  volumes,
  onVolumeChange,
  weather,
  onWeatherChange,
  phaseSetting,
  onPhaseChange,
}: VinylMixerPopoverProps) {
  const ref = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const currentRecord = RECORDS.find((r) => r.id === music) ?? RECORDS[0];

  return (
    <div className="v3-mixer-backdrop" onClick={onClose}>
      <div
        ref={ref}
        className="v3-mixer-card"
        role="dialog"
        aria-label="黑胶唱机与环境调音台"
        onClick={(e) => e.stopPropagation()}
        data-lenis-prevent
      >
        <div className="v3-mixer-head">
          <div className="v3-mixer-title">
            <Disc3 size={16} className={music ? 'v3-spin-slow' : undefined} />
            <span>黑胶唱机 · 房间调音台</span>
          </div>
          <button type="button" className="v3-mixer-close" onClick={onClose} aria-label="关闭调音台">
            <X size={15} />
          </button>
        </div>

        {/* 迷你可视化黑胶唱盘 + 摆动唱臂 */}
        <div className="v3-mixer-turntable">
          <div className={`v3-mini-vinyl ${music ? 'is-spinning' : ''}`}>
            <svg viewBox="0 0 120 120" className="v3-mini-vinyl-svg" aria-hidden="true">
              <circle cx="60" cy="60" r="56" fill="#181513" stroke="rgba(255,220,170,0.22)" strokeWidth="1.5" />
              <circle cx="60" cy="60" r="46" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              <circle cx="60" cy="60" r="38" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
              <circle cx="60" cy="60" r="30" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="1" />
              <path d="M22,42 A42,42 0 0,1 66,18" fill="none" stroke="rgba(255,232,190,0.22)" strokeWidth="4" strokeLinecap="round" />
              <circle cx="60" cy="60" r="19" fill={currentRecord.labelColor} />
              <circle cx="60" cy="60" r="4" fill="#181513" />
            </svg>
          </div>
          <div className={`v3-mini-tonearm ${music ? 'is-engaged' : ''}`} aria-hidden="true">
            <span className="v3-mini-arm-pivot" />
            <span className="v3-mini-arm-rod" />
          </div>

          <div className="v3-mixer-now">
            <div className="v3-mixer-now-name">
              {music ? currentRecord.name : '唱针已抬起'}
            </div>
            <div className="v3-mixer-now-sub">
              {music ? currentRecord.sub : '挑一张唱片放上转盘'}
            </div>
            <button
              type="button"
              className={`v3-mixer-play-btn ${music ? 'is-playing' : ''}`}
              onClick={() => onSelectRecord(music ? null : 'lofi')}
            >
              {music ? <Pause size={13} /> : <Play size={13} />}
              <span>{music ? '抬起唱针' : '落针播放'}</span>
            </button>
          </div>
        </div>

        {/* 三张唱片切换 */}
        <div className="v3-mixer-records">
          {RECORDS.map((r) => {
            const active = music === r.id;
            return (
              <button
                key={r.id}
                type="button"
                className={`v3-record-chip ${active ? 'is-active' : ''}`}
                onClick={() => onSelectRecord(active ? null : r.id)}
              >
                <span className="v3-record-dot" style={{ background: r.tint }} />
                <span className="v3-record-name">{r.name}</span>
              </button>
            );
          })}
        </div>

        {/* 独立分轨混音推子 */}
        <div className="v3-mixer-sliders">
          <div className="v3-mixer-sec-label">
            <Volume2 size={13} />
            <span>分轨音量混音</span>
          </div>
          {SLIDERS.map(({ ch, label }) => {
            const val = Math.round((volumes[ch] ?? 0.5) * 100);
            return (
              <label key={ch} className="v3-slider-row">
                <span className="v3-slider-label">{label}</span>
                <input
                  type="range"
                  min={0}
                  max={100}
                  value={val}
                  onChange={(e) => onVolumeChange(ch, Number(e.target.value) / 100)}
                  className="v3-slider-input"
                />
                <span className="v3-slider-val">{val}%</span>
              </label>
            );
          })}
        </div>

        {/* 快捷时段 & 窗外天气 */}
        <div className="v3-mixer-env">
          <div className="v3-env-group">
            <span className="v3-env-label">时段</span>
            <div className="v3-env-pills">
              {(
                [
                  { id: 'auto', label: '自动', icon: Sparkles },
                  { id: 'day', label: '清晨', icon: Sun },
                  { id: 'dusk', label: '黄昏', icon: Sunset },
                  { id: 'night', label: '深夜', icon: Moon },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={`v3-env-pill ${phaseSetting === id ? 'is-active' : ''}`}
                  onClick={() => onPhaseChange(id)}
                >
                  <Icon size={12} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="v3-env-group">
            <span className="v3-env-label">窗外天气</span>
            <div className="v3-env-pills">
              {(
                [
                  { id: 'clear', label: '晴朗', icon: Sun },
                  { id: 'rain', label: '细雨', icon: CloudRain },
                  { id: 'storm', label: '雷雨', icon: CloudLightning },
                ] as const
              ).map(({ id, label, icon: Icon }) => (
                <button
                  key={id}
                  type="button"
                  className={`v3-env-pill ${weather === id ? 'is-active' : ''}`}
                  onClick={() => onWeatherChange(id)}
                >
                  <Icon size={12} />
                  <span>{label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
