import { ParticleTextEffect } from '../src/index';
import type { RenderMode } from '../src/types';

const DEFAULT_TEXT = 'HELLO WORLD';

const DEFAULT_IMAGE =
  'data:image/svg+xml;base64,' +
  btoa(`
<svg xmlns="http://www.w3.org/2000/svg" width="800" height="500">
  <defs>
    <linearGradient id="g" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" style="stop-color:#00ffc8"/>
      <stop offset="50%" style="stop-color:#6b5bff"/>
      <stop offset="100%" style="stop-color:#ff6b9d"/>
    </linearGradient>
  </defs>
  <rect width="800" height="500" fill="url(#g)"/>
  <circle cx="200" cy="150" r="80" fill="rgba(255,255,255,0.2)"/>
  <circle cx="600" cy="350" r="120" fill="rgba(0,0,0,0.15)"/>
</svg>`);

const canvas = document.getElementById('particle-canvas') as HTMLCanvasElement;
const modeSelect = document.getElementById('mode-select') as HTMLSelectElement;
const textInput = document.getElementById('text-input') as HTMLTextAreaElement;
const imageInput = document.getElementById('image-input') as HTMLInputElement;
const gapSlider = document.getElementById('gap-slider') as HTMLInputElement;
const fontSlider = document.getElementById('font-slider') as HTMLInputElement;
const intervalSlider = document.getElementById('interval-slider') as HTMLInputElement;
const gapValue = document.getElementById('gap-value')!;
const fontValue = document.getElementById('font-value')!;
const intervalValue = document.getElementById('interval-value')!;
const refreshBtn = document.getElementById('refresh-btn') as HTMLButtonElement;
const canvasHint = document.getElementById('canvas-hint')!;
const statsDisplay = document.getElementById('stats-display')!;
const streamOnlyFields = document.querySelectorAll('.stream-only');

let currentImage: HTMLImageElement | null = null;
let effect: ParticleTextEffect;
/** 已与画布同步的文本（字素级） */
let syncedText = '';
/** IME 组合输入中，暂停粒子同步 */
let isComposing = false;

function resizeCanvas(): void {
  const rect = canvas.getBoundingClientRect();
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.floor(rect.width * dpr);
  canvas.height = Math.floor(rect.height * dpr);
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

function getRenderMode(): RenderMode {
  return modeSelect.value as RenderMode;
}

function isStreamMode(): boolean {
  const mode = getRenderMode();
  return mode === 'stream-print' || mode === 'live-stream';
}

function getConfig() {
  return {
    gap: Number(gapSlider.value),
    fontSize: Number(fontSlider.value),
    renderMode: getRenderMode(),
    streamInterval: Number(intervalSlider.value),
  };
}

function updateStatsDisplay(): void {
  const stats = effect?.getStats();
  if (stats && isStreamMode()) {
    statsDisplay.textContent = `已用 ${stats.usedParticles} / ${stats.totalParticles} 粒子 · 还可约 ${stats.estimatedRemainingChars} 字`;
  } else {
    statsDisplay.textContent = '';
  }
}

function updateModeUI(): void {
  const mode = getRenderMode();
  streamOnlyFields.forEach((el) => el.classList.toggle('visible', isStreamMode()));

  if (mode === 'live-stream') {
    canvasHint.textContent =
      '左侧完整照片，输入即触发：每确认一个字，粒子立即从照片飞出（支持中文输入法）';
  } else if (mode === 'stream-print') {
    canvasHint.textContent =
      '左侧完整照片逐粒拆解，粒子依次飞入右侧文字，底部可查看粒子余量';
  } else {
    canvasHint.textContent = '移动鼠标到画布上，粒子会被推开';
  }

  canvas.style.cursor = mode === 'interactive' ? 'crosshair' : 'default';
}

function refresh(): void {
  const text = textInput.value.trim() || DEFAULT_TEXT;
  if (!textInput.value.trim()) {
    textInput.value = DEFAULT_TEXT;
  }
  effect.setConfig(getConfig());

  if (getRenderMode() === 'live-stream') {
    effect.resetLiveStream(currentImage);
    syncedText = effect.syncToText(text, { batch: true });
    if (syncedText.length < text.length) {
      textInput.value = syncedText;
    }
  } else {
    effect.update(text, currentImage);
    syncedText = text;
  }

  updateStatsDisplay();
}

/** 实时流式：仅增量同步，不重置画布 */
function syncLiveStreamInput(): void {
  if (isComposing) return;

  const target = textInput.value;
  effect.setConfig(getConfig());
  syncedText = effect.syncToText(target);

  if (syncedText.length < target.length) {
    textInput.value = syncedText;
  }

  updateStatsDisplay();
}

async function init(): Promise<void> {
  resizeCanvas();
  updateModeUI();
  effect = new ParticleTextEffect(canvas, getConfig());

  try {
    currentImage = await loadImage(DEFAULT_IMAGE);
  } catch {
    currentImage = null;
  }

  refresh();

  window.addEventListener('resize', () => {
    resizeCanvas();
    refresh();
  });
}

modeSelect.addEventListener('change', () => {
  updateModeUI();
  refresh();
});

textInput.addEventListener('compositionstart', () => {
  isComposing = true;
});

textInput.addEventListener('compositionupdate', () => {
  // 组合期间不同步，避免拼音字母触发粒子
});

textInput.addEventListener('compositionend', () => {
  isComposing = false;
  if (getRenderMode() === 'live-stream') {
    syncLiveStreamInput();
  }
});

textInput.addEventListener('input', () => {
  if (getRenderMode() === 'live-stream') {
    syncLiveStreamInput();
  } else {
    refresh();
  }
});

imageInput.addEventListener('change', () => {
  const file = imageInput.files?.[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = async () => {
    try {
      currentImage = await loadImage(reader.result as string);
    } catch {
      currentImage = null;
    }
    refresh();
  };
  reader.readAsDataURL(file);
});

gapSlider.addEventListener('input', () => {
  gapValue.textContent = gapSlider.value;
  refresh();
});

fontSlider.addEventListener('input', () => {
  fontValue.textContent = fontSlider.value;
  refresh();
});

intervalSlider.addEventListener('input', () => {
  intervalValue.textContent = intervalSlider.value;
  if (getRenderMode() === 'live-stream') {
    effect.setConfig(getConfig());
  } else {
    refresh();
  }
});

refreshBtn.addEventListener('click', refresh);

init();
