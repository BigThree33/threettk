import { PANEL_PATHS, type AppRoute, type PanelKey } from './types';

const PATH_TO_PANEL: Record<string, PanelKey> = Object.fromEntries(
  (Object.entries(PANEL_PATHS) as [PanelKey, string][]).map(([k, p]) => [p.slice(1), k]),
) as Record<string, PanelKey>;

/**
 * 解析当前浏览器 URL → AppRoute
 * 支持：
 *   /                    → 房间全景
 *   /desk                → 书桌特写二级场景
 *   /blog                → 博客手账列表
 *   /blog/<slug>         → 指定文章
 *   /projects            → ThreeOS 桌面
 *   /projects/<appOrId>  → ThreeOS 指定窗口（terminal / github / project-xxx）
 *   /resume /about /uses /awards /contact /notes
 */
export function parseRouteFromLocation(): AppRoute {
  const raw = window.location.pathname.replace(/\/+$/, '') || '/';
  if (raw === '/' || raw === '/v3') {
    return { scene: 'room', panel: null };
  }
  const segs = raw.replace(/^\/+/, '').split('/').map((s) => decodeURIComponent(s));
  if (segs[0] === 'desk') {
    const subPanel = segs[1] ? PATH_TO_PANEL[segs[1]] : undefined;
    return {
      scene: 'desk',
      panel: subPanel ? { panel: subPanel, slug: segs[2] || undefined } : null,
    };
  }
  const panel = PATH_TO_PANEL[segs[0]];
  if (panel) {
    return {
      scene: 'room',
      panel: { panel, slug: segs[1] || undefined },
    };
  }
  return { scene: 'room', panel: null };
}

export function routeToPath(route: AppRoute): string {
  const prefix = route.scene === 'desk' ? '/desk' : '';
  if (!route.panel) {
    return prefix || '/';
  }
  const base = PANEL_PATHS[route.panel.panel];
  const slug = route.panel.slug ? `/${encodeURIComponent(route.panel.slug)}` : '';
  return `${prefix}${base}${slug}`;
}

export function pushAppRoute(route: AppRoute, replace = false): void {
  const basePath = routeToPath(route);
  const existing = new URLSearchParams(window.location.search);
  const preserved = new URLSearchParams();
  for (const key of ['hd', 'quality']) {
    const val = existing.get(key);
    if (val) preserved.set(key, val);
  }
  const qs = preserved.toString();
  const nextUrl = qs ? `${basePath}?${qs}` : basePath;
  const current = window.location.pathname + window.location.search;
  if (current === nextUrl) return;
  if (replace) {
    window.history.replaceState({}, '', nextUrl);
  } else {
    window.history.pushState({}, '', nextUrl);
  }
}

/** 访客本地真实时间 → 自动时段 */
export function resolveAutoPhase(date = new Date()): 'day' | 'dusk' | 'night' {
  const h = date.getHours();
  if (h >= 6 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'dusk';
  return 'night';
}
