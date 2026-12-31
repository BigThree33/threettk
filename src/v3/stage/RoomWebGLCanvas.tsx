import { useEffect, useRef, useState } from 'react';
import {
  createV3ImgFallbackHandler,
  getV3AssetUrl,
  getV3Fallback1kUrl,
  useAssetTier,
  type AssetTier,
} from '../../utils/hdMedia';
import type { DayPhase, LightState, Weather } from '../types';

export interface RoomWebGLProps {
  phase: DayPhase;
  weather: Weather;
  lights: LightState;
  /** 萨摩耶清醒度目标：0 睡觉，1 抬头微笑 */
  samoyedAwake: boolean;
  /** 实时鼠标归一化坐标（-1..1，中心为 0） */
  pointerRef: React.MutableRefObject<{ x: number; y: number; ux: number; uy: number }>;
  /** 实时音频能量（0..1），驱动显示器微光反照 */
  audioEnergyRef: React.MutableRefObject<number>;
  /** 是否触发一次雷电闪光（递增计数） */
  lightningTrigger: number;
  /** 是否在房间内激活视差与动态 */
  active: boolean;
  /** 开场墙壁/窗帘未就绪前，延后非首屏纹理加载避免抢占带宽 */
  deferSecondary?: boolean;
}

const VERT_SRC = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  vUv.y = 1.0 - vUv.y;
  gl_Position = vec4(aPos, 0.0, 1.0);
}
`;

const FRAG_SRC = `
precision highp float;

varying vec2 vUv;

uniform sampler2D uNight;
uniform sampler2D uDay;
uniform sampler2D uNightAwake;
uniform sampler2D uDayAwake;
uniform sampler2D uDepth;
uniform sampler2D uWinMask;

uniform float uTime;
uniform vec2 uMouse;        // 平滑后的鼠标偏移 (-1..1)
uniform vec2 uCursorUv;     // 鼠标在画面中的归一化 UV (0..1)
uniform float uPhase;       // 0 = night, 0.5 = dusk, 1 = day
uniform float uRain;        // 0..1 窗玻璃雨势
uniform float uAwake;       // 0..1 萨摩耶抬头过渡
uniform float uLamp;        // 0..1 书桌黄铜台灯
uniform float uFairy;       // 0..1 床头串灯亮度
uniform float uFairyPulse;  // 0..1 串灯是否处于呼吸模式
uniform float uFloor;       // 0..1 右侧落地灯
uniform float uLightning;   // 0..1 窗外雷电瞬时闪光
uniform float uAudio;       // 0..1 音乐实时能量
uniform float uParallaxAmt; // 视差强度（降低动画模式或未入室时衰减）
uniform float uNightReady;  // 0/1 夜间底图是否已就绪
uniform float uDayReady;    // 0/1 白天底图是否已就绪
uniform float uAwakeReady;  // 0/1 萨摩耶清醒局部贴图是否已就绪

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * noise(p);
    p *= 2.03;
    a *= 0.5;
  }
  return v;
}

// 窗玻璃雨滴滑落 + 静态附着水珠（返回折射偏移与高光遮罩）
vec3 rainGlassLayer(vec2 uv, float t, float scale) {
  vec2 st = uv * vec2(scale, scale * 0.42);
  vec2 id = floor(st);
  float rnd = hash12(id);
  st.y += t * (0.28 + rnd * 0.34) + rnd * 6.2831;
  vec2 id2 = floor(st);
  vec2 gv = fract(st) - 0.5;
  float n = hash12(id2);
  float x = (n - 0.5) * 0.62;
  x += sin(st.y * 3.1 + n * 6.28) * 0.14 * (0.4 - abs(x));
  float y = -sin(t * 0.8 + n * 6.28) * 0.25;
  vec2 d = (gv - vec2(x, y)) * vec2(1.0, 2.3);
  float drop = smoothstep(0.18, 0.05, length(d));

  // 滑落后留下的纤细水痕小水珠
  vec2 trailPos = gv - vec2(x, gv.y);
  float trailMask = smoothstep(-0.08, 0.42, gv.y - y) * smoothstep(0.5, 0.0, gv.y - y);
  float micro = smoothstep(0.075, 0.015, length(vec2(trailPos.x, fract(gv.y * 7.0) - 0.5) * vec2(1.0, 0.5))) * trailMask;
  float mask = clamp(drop + micro * 0.55, 0.0, 1.0);
  vec2 refractOff = d * drop * 0.08 + vec2(trailPos.x, 0.0) * micro * 0.025;
  return vec3(refractOff, mask);
}

void main() {
  // 1. 轻微边缘安全放大，防止视差偏移露出纹理边界
  vec2 baseUv = (vUv - 0.5) / 1.038 + 0.5;

  // 2. 两步式深度图视差（白=近前景，黑=远后墙与窗外）
  float d0 = texture2D(uDepth, baseUv).r;
  vec2 shift = uMouse * vec2(0.0165, 0.0105) * uParallaxAmt;
  vec2 uv1 = baseUv - shift * (d0 - 0.45);
  float d1 = texture2D(uDepth, clamp(uv1, 0.002, 0.998)).r;
  float depth = mix(d0, d1, 0.58);
  vec2 uv = clamp(baseUv - shift * (depth - 0.45), 0.001, 0.999);

  // 3. 萨摩耶睡眠时的极柔和胸口呼吸微起伏
  vec2 dogRel = (uv - vec2(0.242, 0.858)) / vec2(0.088, 0.055);
  float dogBreathMask = smoothstep(1.0, 0.18, length(dogRel)) * (1.0 - uAwake);
  float breath = sin(uTime * 1.65) * 0.0018 * dogBreathMask;
  vec2 sampledUv = uv + vec2(0.0, breath);

  // 4. 采样昼/夜底图与萨摩耶局部清醒补丁（UV 对应 [168..476, 528..744] / [1344, 756]）
  vec3 nightSleep = texture2D(uNight, sampledUv).rgb;
  vec3 daySleep = texture2D(uDay, sampledUv).rgb;

  vec3 nightCol = nightSleep;
  vec3 dayCol = daySleep;
  if (uAwake * uAwakeReady > 0.001) {
    vec2 pMin = vec2(0.125, 0.6984127);
    vec2 pMax = vec2(0.35416667, 0.98412698);
    if (sampledUv.x > pMin.x && sampledUv.x < pMax.x && sampledUv.y > pMin.y && sampledUv.y < pMax.y) {
      vec2 pUv = (sampledUv - pMin) / (pMax - pMin);
      vec2 edge = smoothstep(vec2(0.0), vec2(0.015), pUv) * smoothstep(vec2(1.0), vec2(0.985), pUv);
      float pMask = edge.x * edge.y * uAwake * uAwakeReady;
      nightCol = mix(nightSleep, texture2D(uNightAwake, pUv).rgb, pMask);
      dayCol = mix(daySleep, texture2D(uDayAwake, pUv).rgb, pMask);
    }
  }

  // 5. 昼 / 黄昏 / 深夜连续过渡（任一底图尚未上传时自动回落到已就绪底图，避免首帧闪暗）
  float dayMix = smoothstep(0.18, 0.88, uPhase);
  if (uDayReady < 0.5 && uNightReady > 0.5) {
    dayMix = 0.0;
  } else if (uNightReady < 0.5 && uDayReady > 0.5) {
    dayMix = 1.0;
  }
  float duskFactor = 1.0 - abs(uPhase - 0.5) * 2.0;
  duskFactor = smoothstep(0.0, 1.0, clamp(duskFactor, 0.0, 1.0));
  float nightness = clamp(1.0 - uPhase * 1.15, 0.0, 1.0);

  vec3 col = mix(nightCol, dayCol, dayMix);

  // 黄昏：来自右侧大窗的琥珀斜阳与微紫暗部
  if (duskFactor > 0.01) {
    float windowSide = smoothstep(0.12, 0.96, uv.x) * (1.0 - smoothstep(0.55, 1.05, uv.y) * 0.35);
    vec3 duskTint = mix(vec3(0.92, 0.78, 0.86), vec3(1.18, 0.84, 0.56), windowSide);
    col = mix(col, col * duskTint + vec3(0.07, 0.028, 0.004) * windowSide, duskFactor * 0.78);
  }

  // 6. 窗玻璃遮罩（严格落在右侧四格玻璃内，不溢出到室内木框或墙面）
  float winMask = texture2D(uWinMask, uv).r;

  // 7. 独立多光源系统（主要在深夜与黄昏显效）
  float indoorMask = 1.0 - winMask;
  float artificialWeight = clamp(nightness + duskFactor * 0.55, 0.0, 1.0) * indoorMask;

  // 7a. 黄铜书桌台灯（关闭时压暗桌面暖光池，开启时有柔和呼吸光晕）
  vec2 lampPos = vec2(0.453, 0.462);
  float lampZone = exp(-dot((uv - vec2(0.47, 0.50)) * vec2(2.6, 3.0), (uv - vec2(0.47, 0.50)) * vec2(2.6, 3.0)));
  float lampShade = exp(-dot((uv - lampPos) * vec2(15.0, 20.0), (uv - lampPos) * vec2(15.0, 20.0)));
  if (uLamp < 0.99 && artificialWeight > 0.01) {
    float offAmt = (1.0 - uLamp) * artificialWeight;
    vec3 dimCool = vec3(dot(col, vec3(0.32, 0.55, 0.13))) * vec3(0.56, 0.64, 0.78);
    col = mix(col, mix(col * vec3(0.50, 0.54, 0.65), dimCool, 0.38), lampZone * offAmt * 0.85);
    col = mix(col, col * vec3(0.38, 0.38, 0.44), lampShade * offAmt * 0.72);
  }
  if (uLamp > 0.01 && artificialWeight > 0.01) {
    float lampBreath = 0.92 + 0.08 * sin(uTime * 1.4);
    col += vec3(0.16, 0.095, 0.03) * lampShade * uLamp * artificialWeight * lampBreath;
    col += vec3(0.042, 0.025, 0.008) * lampZone * uLamp * artificialWeight * lampBreath;
  }

  // 7b. 床头暖光串灯（支持常亮 / 呼吸微闪 / 关闭）
  float fairyZone = exp(-dot((uv - vec2(0.17, 0.46)) * vec2(3.6, 4.2), (uv - vec2(0.17, 0.46)) * vec2(3.6, 4.2)));
  float twinkle = mix(1.0, 0.55 + 0.45 * sin(uTime * 2.2 + uv.x * 26.0), uFairyPulse);
  float fairyEff = uFairy * twinkle;
  if (fairyEff < 0.99 && artificialWeight > 0.01) {
    float offFairy = (1.0 - fairyEff) * artificialWeight;
    col = mix(col, col * vec3(0.56, 0.60, 0.72), fairyZone * offFairy * 0.72);
  }
  if (fairyEff > 0.01 && artificialWeight > 0.01) {
    // 沿串灯曲线叠加暖金呼吸辉光
    float curveY = 0.475 - 0.085 * exp(-pow((uv.x - 0.20) * 10.0, 2.0)) - 0.045 * exp(-pow((uv.x - 0.33) * 11.0, 2.0));
    float stringBand = exp(-pow((uv.y - curveY) * 28.0, 2.0)) * smoothstep(0.36, 0.31, uv.x);
    col += vec3(0.11, 0.068, 0.022) * stringBand * fairyEff * artificialWeight;
  }

  // 7c. 右侧落地灯
  float floorZone = exp(-dot((uv - vec2(0.96, 0.56)) * vec2(4.5, 2.6), (uv - vec2(0.96, 0.56)) * vec2(4.5, 2.6)));
  if (uFloor < 0.99 && artificialWeight > 0.01) {
    col = mix(col, col * vec3(0.48, 0.52, 0.66), floorZone * (1.0 - uFloor) * artificialWeight * 0.78);
  }
  if (uFloor > 0.01 && artificialWeight > 0.01) {
    col += vec3(0.08, 0.048, 0.015) * floorZone * uFloor * artificialWeight;
  }

  // 7d. 显示器屏幕反照到桌面与键盘（随音乐能量微弱脉动）
  float screenGlow = exp(-dot((uv - vec2(0.57, 0.58)) * vec2(5.2, 6.2), (uv - vec2(0.57, 0.58)) * vec2(5.2, 6.2)));
  col += vec3(0.032, 0.038, 0.048) * screenGlow * (0.45 + uAudio * 0.75) * artificialWeight;

  // 7e. 极克制的暗夜鼠标暖光追随（让浏览房间时更有触感）
  float cursorSpot = exp(-dot((uv - uCursorUv) * vec2(5.2, 4.2), (uv - uCursorUv) * vec2(5.2, 4.2)));
  col += vec3(0.036, 0.026, 0.014) * cursorSpot * artificialWeight * uParallaxAmt;

  // 8. 窗外动态世界（天空渐变 + 慢速飘云 + 星空 + 城市灯光闪烁 + 窗玻璃折射雨滴）
  if (winMask > 0.01) {
    vec2 winLocal = vec2((uv.x - 0.785) / 0.145, (uv.y - 0.14) / 0.45);
    // 折射雨滴（只在雨天 / 雷雨天出现）
    vec2 refractOff = vec2(0.0);
    float dropSpec = 0.0;
    if (uRain > 0.01) {
      vec3 r1 = rainGlassLayer(winLocal, uTime * (0.85 + uRain * 0.45), 11.0);
      vec3 r2 = rainGlassLayer(winLocal + vec2(0.37, 0.19), uTime * (0.55 + uRain * 0.35), 19.0);
      refractOff = (r1.xy + r2.xy * 0.55) * uRain;
      dropSpec = clamp(r1.z + r2.z * 0.65, 0.0, 1.0) * uRain;
    }

    vec2 winUv = clamp(uv + refractOff * 0.25, 0.001, 0.999);
    vec3 winArtNight = texture2D(uNight, winUv).rgb;
    vec3 winArtDay = texture2D(uDay, winUv).rgb;
    vec3 winBase = mix(winArtNight, winArtDay, dayMix);

    // 动态天空云层
    float cloud = fbm(vec2(winLocal.x * 2.2 - uTime * 0.025, winLocal.y * 2.4 + 0.3));
    float upperSky = 1.0 - smoothstep(0.15, 0.85, winLocal.y);
    vec3 nightSky = mix(vec3(0.06, 0.10, 0.20), vec3(0.14, 0.22, 0.36), cloud);
    vec3 duskSky = mix(vec3(0.28, 0.18, 0.34), vec3(0.95, 0.48, 0.24), smoothstep(0.0, 0.9, winLocal.y + cloud * 0.28));
    vec3 daySky = mix(vec3(0.55, 0.76, 0.94), vec3(0.98, 0.95, 0.88), smoothstep(0.35, 0.85, cloud));
    vec3 dynSky = mix(nightSky, daySky, dayMix);
    dynSky = mix(dynSky, duskSky, duskFactor * 0.85);

    // 阴雨天压低窗外明度
    dynSky = mix(dynSky, dynSky * vec3(0.62, 0.68, 0.78), uRain * 0.55);

    // 将动态云层与原画城市剪影自然融合（上半窗偏天空，下半窗保留城市灯火）
    vec3 winFinal = mix(winBase, mix(winBase, dynSky, 0.55), upperSky * 0.82);

    // 晴朗夜空：细微闪烁星星
    float clearNight = nightness * (1.0 - uRain);
    if (clearNight > 0.05 && upperSky > 0.25) {
      vec2 starGrid = floor(winLocal * vec2(32.0, 48.0));
      float sRnd = hash12(starGrid);
      if (sRnd > 0.965) {
        float tw = 0.55 + 0.45 * sin(uTime * (1.8 + sRnd * 3.0) + sRnd * 40.0);
        vec2 sf = fract(winLocal * vec2(32.0, 48.0)) - 0.5;
        float star = smoothstep(0.24, 0.02, length(sf)) * tw * clearNight * upperSky;
        winFinal += vec3(0.95, 0.94, 0.85) * star * 0.95;
      }
    }

    // 窗外城市微闪灯火（夜间与黄昏）
    if (nightness + duskFactor * 0.5 > 0.1) {
      float bokehPulse = 0.92 + 0.08 * sin(uTime * 1.1 + winLocal.x * 12.0);
      winFinal += vec3(0.06, 0.04, 0.015) * (1.0 - upperSky) * bokehPulse * (nightness + duskFactor * 0.4);
    }

    // 玻璃水珠高光与细斜雨丝
    if (uRain > 0.01) {
      vec3 specColor = mix(vec3(0.55, 0.72, 0.95), vec3(0.95, 0.95, 1.0), dayMix);
      winFinal += specColor * dropSpec * 0.26;
      // 细微斜雨丝（仅限窗内）
      vec2 streakUv = vec2(winLocal.x * 36.0 + winLocal.y * 6.5, winLocal.y * 6.0 - uTime * (4.2 + uRain * 3.2));
      float streakId = hash12(floor(streakUv));
      vec2 sf = fract(streakUv);
      float streak = smoothstep(0.09, 0.0, abs(sf.x - 0.5)) * smoothstep(0.15, 0.75, sf.y) * smoothstep(1.0, 0.75, sf.y);
      winFinal += specColor * streak * step(0.84 - uRain * 0.22, streakId) * uRain * 0.22;
    }

    // 雷雨闪电照亮天空
    winFinal += vec3(0.72, 0.84, 1.0) * uLightning * 0.9;

    col = mix(col, winFinal, winMask);
  }

  // 9. 晴朗白天/黄昏：从右侧大窗斜射入室的柔和丁达尔体积光束
  float sunBeamStrength = (dayMix * 0.85 + duskFactor * 0.72) * (1.0 - uRain * 0.82);
  if (sunBeamStrength > 0.02) {
    float beamAxis = (uv.x * 0.72 + uv.y * 0.55);
    float sway = sin(uTime * 0.45) * 0.022;
    float beam1 = smoothstep(0.54, 0.76, beamAxis + sway) * (1.0 - smoothstep(0.95, 1.18, beamAxis + sway));
    float beam2 = smoothstep(0.68, 0.84, beamAxis - sway * 0.7) * (1.0 - smoothstep(0.94, 1.06, beamAxis - sway * 0.7));
    float rayMask = (beam1 * 0.6 + beam2 * 0.4) * smoothstep(0.12, 0.75, uv.x) * (1.0 - winMask * 0.6);
    vec3 rayCol = mix(vec3(1.0, 0.72, 0.42), vec3(1.0, 0.95, 0.82), dayMix);
    col += rayCol * rayMask * sunBeamStrength * 0.14;
  }

  // 10. 雷电反射到室内墙面的一丝冷光
  if (uLightning > 0.005) {
    float wallHit = smoothstep(0.25, 0.95, uv.x) * indoorMask;
    col += vec3(0.14, 0.20, 0.34) * uLightning * wallHit * 0.75;
  }

  // 11. 轻微电影暗角收边，增加厚涂画作聚焦感
  vec2 vig = (vUv - 0.5) * vec2(1.15, 1.05);
  float vignette = 1.0 - dot(vig, vig) * mix(0.28, 0.12, dayMix);
  col *= clamp(vignette, 0.68, 1.0);

  gl_FragColor = vec4(clamp(col, 0.0, 1.0), 1.0);
}
`;

const ASSET_FILES = [
  'room-night.webp',
  'room-day.webp',
  'samoyed-night-awake.webp',
  'samoyed-day-awake.webp',
  'room-depth.webp',
  'window-mask.webp',
] as const;

type DecodedTexSource = ImageBitmap | HTMLImageElement;

interface PendingUpload {
  unit: number;
  source: DecodedTexSource;
  close?: () => void;
}

interface WebGLSession {
  gl: WebGLRenderingContext;
  textures: WebGLTexture[];
  loadedUnits: Set<number>;
  requestedUnits: Set<number>;
  uploadQueue: PendingUpload[];
  maxTexSize: number;
  resize: () => void;
  enqueueUpload: (item: PendingUpload) => void;
  destroyed: boolean;
}

async function decodeTextureBitmap(url: string): Promise<{ source: DecodedTexSource; close?: () => void }> {
  if (typeof createImageBitmap === 'function' && typeof fetch === 'function') {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const blob = await res.blob();
    const bitmap = await createImageBitmap(blob);
    return {
      source: bitmap,
      close: () => bitmap.close(),
    };
  }
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve({ source: img });
    img.onerror = () => reject(new Error(`Failed to load ${url}`));
    img.src = url;
  });
}

function phaseToNumber(p: DayPhase): number {
  if (p === 'night') return 0;
  if (p === 'dusk') return 0.5;
  return 1;
}

function weatherToRain(w: Weather): number {
  if (w === 'clear') return 0;
  if (w === 'rain') return 0.58;
  return 1.0;
}

function compileShader(gl: WebGLRenderingContext, type: number, src: string): WebGLShader | null {
  const s = gl.createShader(type);
  if (!s) return null;
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.warn('[V3 WebGL] shader error:', gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

export function RoomWebGLCanvas({
  phase,
  weather,
  lights,
  samoyedAwake,
  pointerRef,
  audioEnergyRef,
  lightningTrigger,
  active,
  deferSecondary = false,
}: RoomWebGLProps) {
  const assetTier = useAssetTier();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sessionRef = useRef<WebGLSession | null>(null);
  const loadedTierRef = useRef<AssetTier | null>(null);
  const loadGenRef = useRef(0);
  const [fallback, setFallback] = useState(false);
  const [ready, setReady] = useState(false);
  const [effectiveTier, setEffectiveTier] = useState<AssetTier>(assetTier);

  // 最新目标参数存进 ref，避免重启 WebGL 上下文
  const targetsRef = useRef({
    phase: phaseToNumber(phase),
    rain: weatherToRain(weather),
    awake: samoyedAwake ? 1 : 0,
    lamp: lights.lamp ? 1 : 0,
    fairy: lights.fairy === 'off' ? 0 : 1,
    fairyPulse: lights.fairy === 'breathe' ? 1 : 0,
    floor: lights.floor ? 1 : 0,
    active: active ? 1 : 0,
  });

  targetsRef.current = {
    phase: phaseToNumber(phase),
    rain: weatherToRain(weather),
    awake: samoyedAwake ? 1 : 0,
    lamp: lights.lamp ? 1 : 0,
    fairy: lights.fairy === 'off' ? 0 : 1,
    fairyPulse: lights.fairy === 'breathe' ? 1 : 0,
    floor: lights.floor ? 1 : 0,
    active: active ? 1 : 0,
  };

  const lightningValRef = useRef(0);
  useEffect(() => {
    if (lightningTrigger > 0) {
      lightningValRef.current = 1.0;
    }
  }, [lightningTrigger]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const gl = canvas.getContext('webgl', {
      alpha: false,
      antialias: true,
      premultipliedAlpha: false,
      powerPreference: 'high-performance',
    });

    if (!gl) {
      setFallback(true);
      return;
    }

    const vs = compileShader(gl, gl.VERTEX_SHADER, VERT_SRC);
    const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAG_SRC);
    if (!vs || !fs) {
      setFallback(true);
      return;
    }

    const prog = gl.createProgram();
    if (!prog) {
      setFallback(true);
      return;
    }
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.warn('[V3 WebGL] link error:', gl.getProgramInfoLog(prog));
      setFallback(true);
      return;
    }
    gl.useProgram(prog);

    // 全屏四边形
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const locPos = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(locPos);
    gl.vertexAttribPointer(locPos, 2, gl.FLOAT, false, 0, 0);

    // 预分配 6 张纹理（1x1 占位像素，图片加载完即刻热上传）
    const texUniformNames = ['uNight', 'uDay', 'uNightAwake', 'uDayAwake', 'uDepth', 'uWinMask'];
    const textures: WebGLTexture[] = [];
    const loadedUnits = new Set<number>();
    const requestedUnits = new Set<number>();
    const uploadQueue: PendingUpload[] = [];

    ASSET_FILES.forEach((_file, unit) => {
      const tex = gl.createTexture()!;
      textures.push(tex);
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      const placeholder =
        unit === 4
          ? new Uint8Array([128, 128, 128, 255])
          : unit === 5
            ? new Uint8Array([0, 0, 0, 255])
            : new Uint8Array([22, 18, 16, 255]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, placeholder);
      gl.uniform1i(gl.getUniformLocation(prog, texUniformNames[unit]), unit);
    });

    const enqueueUpload = (item: PendingUpload) => {
      // 如果同一纹理单元已有旧的待上传项，释放旧 bitmap 并保留最新
      const idx = uploadQueue.findIndex((q) => q.unit === item.unit);
      if (idx >= 0) {
        uploadQueue[idx].close?.();
        uploadQueue[idx] = item;
      } else {
        uploadQueue.push(item);
      }
    };

    const maxTexSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 2048;

    const u = {
      time: gl.getUniformLocation(prog, 'uTime'),
      mouse: gl.getUniformLocation(prog, 'uMouse'),
      cursorUv: gl.getUniformLocation(prog, 'uCursorUv'),
      phase: gl.getUniformLocation(prog, 'uPhase'),
      rain: gl.getUniformLocation(prog, 'uRain'),
      awake: gl.getUniformLocation(prog, 'uAwake'),
      lamp: gl.getUniformLocation(prog, 'uLamp'),
      fairy: gl.getUniformLocation(prog, 'uFairy'),
      fairyPulse: gl.getUniformLocation(prog, 'uFairyPulse'),
      floor: gl.getUniformLocation(prog, 'uFloor'),
      lightning: gl.getUniformLocation(prog, 'uLightning'),
      audio: gl.getUniformLocation(prog, 'uAudio'),
      parallaxAmt: gl.getUniformLocation(prog, 'uParallaxAmt'),
      nightReady: gl.getUniformLocation(prog, 'uNightReady'),
      dayReady: gl.getUniformLocation(prog, 'uDayReady'),
      awakeReady: gl.getUniformLocation(prog, 'uAwakeReady'),
    };

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
      const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        gl.viewport(0, 0, w, h);
      }
    };
    resize();

    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    ro?.observe(canvas);
    window.addEventListener('resize', resize, { passive: true });

    const session: WebGLSession = {
      gl,
      textures,
      loadedUnits,
      requestedUnits,
      uploadQueue,
      maxTexSize,
      resize,
      enqueueUpload,
      destroyed: false,
    };
    sessionRef.current = session;
    loadedTierRef.current = null;

    // 平滑插值状态
    const cur = {
      mx: 0,
      my: 0,
      cux: 0.5,
      cuy: 0.5,
      phase: targetsRef.current.phase,
      rain: targetsRef.current.rain,
      awake: targetsRef.current.awake,
      lamp: targetsRef.current.lamp,
      fairy: targetsRef.current.fairy,
      fairyPulse: targetsRef.current.fairyPulse,
      floor: targetsRef.current.floor,
      parallax: targetsRef.current.active,
    };

    let raf = 0;
    let lastTs = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      const t = now * 0.001;
      const tgt = targetsRef.current;
      const kFast = 1 - Math.exp(-dt * 7.5);
      const kSlow = 1 - Math.exp(-dt * 3.4);

      const ptr = pointerRef.current;
      cur.mx += (ptr.x - cur.mx) * kFast;
      cur.my += (ptr.y - cur.my) * kFast;
      cur.cux += (ptr.ux - cur.cux) * kFast;
      cur.cuy += (ptr.uy - cur.cuy) * kFast;
      cur.phase += (tgt.phase - cur.phase) * kSlow;
      cur.rain += (tgt.rain - cur.rain) * kSlow;
      cur.awake += (tgt.awake - cur.awake) * (1 - Math.exp(-dt * 8.5));
      cur.lamp += (tgt.lamp - cur.lamp) * kFast;
      cur.fairy += (tgt.fairy - cur.fairy) * kFast;
      cur.fairyPulse += (tgt.fairyPulse - cur.fairyPulse) * kFast;
      cur.floor += (tgt.floor - cur.floor) * kFast;
      cur.parallax += (tgt.active - cur.parallax) * kSlow;

      // 闪电双闪衰减
      if (lightningValRef.current > 0.001) {
        lightningValRef.current = Math.max(0, lightningValRef.current - dt * 3.2);
      }
      const lVal = lightningValRef.current;
      const flash = lVal > 0.01 ? Math.pow(lVal, 2.0) * (0.7 + 0.3 * Math.sin(lVal * 34.0)) : 0;

      // 逐帧错峰上传离屏解码完成的纹理（每帧最多上传 1 张，避免首屏主线程与显存尖峰卡顿）
      if (uploadQueue.length > 0) {
        const next = uploadQueue.shift()!;
        gl.activeTexture(gl.TEXTURE0 + next.unit);
        gl.bindTexture(gl.TEXTURE_2D, textures[next.unit]);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, next.source);
        next.close?.();
        loadedUnits.add(next.unit);
        if (next.unit === 0 || next.unit === 1) {
          setReady(true);
        }
      }

      if (loadedUnits.has(0) || loadedUnits.has(1)) {
        const hasNight = loadedUnits.has(0) ? 1 : 0;
        const hasDay = loadedUnits.has(1) ? 1 : 0;
        const hasAwake =
          (loadedUnits.has(2) && (cur.phase < 0.5 || loadedUnits.has(3))) ||
          (loadedUnits.has(3) && cur.phase >= 0.5)
            ? 1
            : 0;
        gl.uniform1f(u.time, reducedMotion ? 0 : t);
        gl.uniform2f(u.mouse, cur.mx, cur.my);
        gl.uniform2f(u.cursorUv, cur.cux, cur.cuy);
        gl.uniform1f(u.phase, cur.phase);
        gl.uniform1f(u.rain, cur.rain);
        gl.uniform1f(u.awake, cur.awake);
        gl.uniform1f(u.lamp, cur.lamp);
        gl.uniform1f(u.fairy, cur.fairy);
        gl.uniform1f(u.fairyPulse, cur.fairyPulse);
        gl.uniform1f(u.floor, cur.floor);
        gl.uniform1f(u.lightning, flash);
        gl.uniform1f(u.audio, audioEnergyRef.current);
        gl.uniform1f(u.parallaxAmt, reducedMotion ? 0.15 : cur.parallax);
        gl.uniform1f(u.nightReady, hasNight);
        gl.uniform1f(u.dayReady, hasDay);
        gl.uniform1f(u.awakeReady, hasAwake);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }

      raf = window.requestAnimationFrame(tick);
    };

    raf = window.requestAnimationFrame(tick);

    return () => {
      session.destroyed = true;
      sessionRef.current = null;
      loadedTierRef.current = null;
      while (uploadQueue.length > 0) {
        uploadQueue.pop()?.close?.();
      }
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', resize);
      ro?.disconnect();
      textures.forEach((tex) => gl.deleteTexture(tex));
      gl.deleteBuffer(buf);
      gl.deleteProgram(prog);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    };
  }, [pointerRef, audioEnergyRef]);

  // 分级按需加载 + 离屏解码 2K / 1K WebGL 纹理：
  // - 开场阶段仅加载当前时段底图（1 张），绝不与墙壁/窗帘抢带宽
  // - 开场核心图就绪后立即后台错峰预热深度图、窗玻璃遮罩、另一时段底图与轻量萨摩耶局部补丁
  useEffect(() => {
    const session = sessionRef.current;
    if (!session || session.destroyed) return;

    const targetTier: AssetTier = assetTier === '2k' && session.maxTexSize >= 2688 ? '2k' : '1k';
    setEffectiveTier(targetTier);
    session.resize();

    if (loadedTierRef.current !== targetTier) {
      loadedTierRef.current = targetTier;
      loadGenRef.current += 1;
      session.requestedUnits.clear();
    }

    const gen = loadGenRef.current;
    const primaryUnit = phase === 'day' ? 1 : 0;
    const otherBaseUnit = primaryUnit === 0 ? 1 : 0;

    // 决定本轮需要触发加载的纹理单元（按优先级排序）
    const unitsToLoad: number[] = [primaryUnit];
    if (samoyedAwake) {
      unitsToLoad.push(phase === 'day' ? 3 : 2);
    }
    if (!deferSecondary) {
      unitsToLoad.push(4, 5, otherBaseUnit, 2, 3);
    }

    unitsToLoad.forEach((unit) => {
      if (session.requestedUnits.has(unit)) return;
      session.requestedUnits.add(unit);
      const file = ASSET_FILES[unit];
      const primaryUrl = getV3AssetUrl(file, targetTier);

      decodeTextureBitmap(primaryUrl)
        .catch(() => {
          if (targetTier === '1k') throw new Error('1k load failed');
          return decodeTextureBitmap(getV3Fallback1kUrl(file));
        })
        .then((decoded) => {
          if (session.destroyed || loadGenRef.current !== gen) {
            decoded.close?.();
            return;
          }
          session.enqueueUpload({ unit, ...decoded });
        })
        .catch(() => {
          // 加载异常时允许后续重试
          if (loadGenRef.current === gen) {
            session.requestedUnits.delete(unit);
          }
        });
    });
  }, [assetTier, phase, samoyedAwake, deferSecondary]);

  if (fallback) {
    const nightFile = samoyedAwake ? 'room-night-awake.webp' : 'room-night.webp';
    const dayFile = samoyedAwake ? 'room-day-awake.webp' : 'room-day.webp';
    return (
      <div className="v3-webgl-fallback" data-asset-tier={assetTier}>
        <img
          src={getV3AssetUrl(nightFile, assetTier)}
          onError={createV3ImgFallbackHandler(nightFile)}
          alt="3/4 斜角温暖书房（深夜）"
          className="v3-fallback-img"
          draggable={false}
        />
        <img
          src={getV3AssetUrl(dayFile, assetTier)}
          onError={createV3ImgFallbackHandler(dayFile)}
          alt="3/4 斜角温暖书房（清晨）"
          className="v3-fallback-img"
          style={{ opacity: phase === 'day' ? 1 : phase === 'dusk' ? 0.45 : 0 }}
          draggable={false}
        />
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className="v3-room-webgl"
      data-asset-tier={effectiveTier}
      style={{ opacity: ready ? 1 : 0, transition: 'opacity 0.35s ease' }}
      aria-hidden="true"
    />
  );
}
