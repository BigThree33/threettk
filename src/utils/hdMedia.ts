import { useSyncExternalStore, type SyntheticEvent } from 'react';

export type AssetTier = '1k' | '2k';

interface NetworkInfoLike {
  saveData?: boolean;
  addEventListener?: (type: string, listener: () => void) => void;
  removeEventListener?: (type: string, listener: () => void) => void;
}

const V3_1K_BASE = '/assets/v3';
const V3_2K_BASE = '/assets/v3/2k';

/** 超过该物理像素宽度（16:9 舞台实际铺满宽度 × DPR）或 DPR ≥ 1.5 时自动升级至 2K */
const HD_PHYSICAL_WIDTH_THRESHOLD = 1680;
const HD_DPR_THRESHOLD = 1.5;

function readTierOverride(): AssetTier | null {
  if (typeof window === 'undefined') return null;
  const params = new URLSearchParams(window.location.search);
  const raw = (params.get('hd') ?? params.get('quality') ?? '').trim().toLowerCase();
  if (raw === '2k' || raw === 'hd' || raw === '1' || raw === 'true') return '2k';
  if (raw === '1k' || raw === 'sd' || raw === '0' || raw === 'false') return '1k';
  return null;
}

function getNetworkInfo(): NetworkInfoLike | undefined {
  if (typeof navigator === 'undefined') return undefined;
  return (navigator as Navigator & { connection?: NetworkInfoLike }).connection;
}

export function detectAssetTier(): AssetTier {
  if (typeof window === 'undefined') return '1k';

  const override = readTierOverride();
  if (override) return override;

  if (getNetworkInfo()?.saveData) return '1k';

  const dpr = Math.max(1, window.devicePixelRatio || 1);
  const stageCssWidth = Math.max(window.innerWidth, window.innerHeight * (16 / 9));
  const physicalStageWidth = stageCssWidth * dpr;

  if (dpr >= HD_DPR_THRESHOLD || physicalStageWidth >= HD_PHYSICAL_WIDTH_THRESHOLD) {
    return '2k';
  }
  return '1k';
}

function syncDocumentTier(tier: AssetTier): void {
  if (typeof document !== 'undefined') {
    document.documentElement.dataset.assetTier = tier;
  }
}

let currentTier: AssetTier = detectAssetTier();
syncDocumentTier(currentTier);

const listeners = new Set<() => void>();
let initialized = false;
let dprMediaQuery: MediaQueryList | null = null;
let dprMediaHandler: (() => void) | null = null;
let resizeTimer = 0;

function updateTierNow(): void {
  const next = detectAssetTier();
  syncDocumentTier(next);
  if (next !== currentTier) {
    currentTier = next;
    listeners.forEach((fn) => fn());
  }
}

function bindDprWatcher(): void {
  if (typeof window === 'undefined' || !window.matchMedia) return;
  if (dprMediaQuery && dprMediaHandler) {
    dprMediaQuery.removeEventListener?.('change', dprMediaHandler);
  }
  const dpr = window.devicePixelRatio || 1;
  dprMediaQuery = window.matchMedia(`(resolution: ${dpr}dppx)`);
  dprMediaHandler = () => {
    updateTierNow();
    bindDprWatcher();
  };
  dprMediaQuery.addEventListener?.('change', dprMediaHandler);
}

function ensureGlobalListeners(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  const scheduleUpdate = () => {
    window.clearTimeout(resizeTimer);
    resizeTimer = window.setTimeout(updateTierNow, 120);
  };

  window.addEventListener('resize', scheduleUpdate, { passive: true });
  window.addEventListener('popstate', updateTierNow);
  getNetworkInfo()?.addEventListener?.('change', updateTierNow);
  bindDprWatcher();
}

function subscribeTier(listener: () => void): () => void {
  ensureGlobalListeners();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getTierSnapshot(): AssetTier {
  ensureGlobalListeners();
  return currentTier;
}

function getServerTierSnapshot(): AssetTier {
  return '1k';
}

/**
 * 响应式高清屏画质档位 Hook：
 * - 自动识别 Retina / HiDPI（DPR ≥ 1.5）与 1080p / 2K / 4K 高清大屏（物理宽度 ≥ 1680px）
 * - 拖拽窗口跨屏（普屏 ↔ 2K/4K/Retina 屏）或调整缩放时实时自动切换
 * - 遵循浏览器省流量模式（saveData），并支持 ?hd=2k / ?hd=1k 强制调试对比
 */
export function useAssetTier(): AssetTier {
  return useSyncExternalStore(subscribeTier, getTierSnapshot, getServerTierSnapshot);
}

/** 获取 V3 统一 WebP 资产路径 */
export function getV3AssetUrl(filename: string, tier: AssetTier): string {
  return `${tier === '2k' ? V3_2K_BASE : V3_1K_BASE}/${filename}`;
}

/** 获取 V3 1K 回退资产路径 */
export function getV3Fallback1kUrl(filename: string): string {
  return `${V3_1K_BASE}/${filename}`;
}

/** 2K <img> 加载异常时无感降级回 1K，避免出现裂图 */
export function createV3ImgFallbackHandler(filename: string) {
  return (e: SyntheticEvent<HTMLImageElement>) => {
    const img = e.currentTarget;
    if (img.dataset.fallback1k === '1') return;
    img.dataset.fallback1k = '1';
    img.src = getV3Fallback1kUrl(filename);
  };
}
