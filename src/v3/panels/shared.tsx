import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  FileText,
  Monitor,
  Smartphone,
  StickyNote,
  User,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import type { DayPhase, PanelKey, RecordId, RoomActions } from '../types';

/** 每个面板组件收到的统一 props */
export interface PanelProps {
  slug?: string;
  phase: DayPhase;
  actions: RoomActions;
  musicPlaying: RecordId | null;
  onSfx: (name: string) => void;
  onClose: () => void;
}

export const PANEL_META: Record<PanelKey, { title: string; object: string; hint: string; icon: LucideIcon; keywords: string }> = {
  projects: { title: '作品与终端', object: '桌面显示器', hint: 'ThreeOS：作品集、终端、GitHub 动态', icon: Monitor, keywords: 'projects os monitor terminal github zuopin xiangmu' },
  blog: { title: '博客手账', object: '皮质手账本', hint: '文章、笔记与幕后', icon: BookOpen, keywords: 'blog journal posts boke wenzhang' },
  resume: { title: '一页纸简历', object: '螺旋便签本', hint: '经历、亮点、可打印', icon: FileText, keywords: 'resume cv jianli' },
  about: { title: '关于我', object: '装裱海报', hint: '故事、理念与爱好', icon: User, keywords: 'about me guanyu' },
  uses: { title: '技术栈与装备', object: '原木洞洞板', hint: '技能、软硬件、书影音', icon: Wrench, keywords: 'uses skills stack tools books jishu' },
  awards: { title: '荣誉陈列', object: '奖杯隔板', hint: '奖项与里程碑', icon: Award, keywords: 'awards trophy honors jiangxiang' },
  contact: { title: '联系我', object: '桌面手机', hint: '聊天式名片 + Now', icon: Smartphone, keywords: 'contact phone email now lianxi' },
  notes: { title: '便利贴墙', object: '显示器便利贴', hint: '碎碎念与访客留言', icon: StickyNote, keywords: 'notes guestbook sticky liuyan' },
};

export const PANEL_ORDER: PanelKey[] = ['projects', 'blog', 'resume', 'about', 'uses', 'awards', 'contact', 'notes'];

/** 当前时间，按间隔刷新 */
export function useClock(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : String(n);
}

export function formatClock(d: Date): string {
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}`;
}

/** 2026-12-08 → 2026 · 12 · 08 */
export function formatDateDots(date: string): string {
  return date.replace(/-/g, ' · ');
}

/** 复制到剪贴板 + 2 秒的「已复制」状态 */
export function useCopy(): [string | null, (text: string, key?: string) => Promise<boolean>] {
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<number>(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const copy = useCallback(async (text: string, key = text) => {
    let ok = false;
    try {
      await navigator.clipboard.writeText(text);
      ok = true;
    } catch {
      // 兜底：非安全上下文
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        ok = document.execCommand('copy');
      } catch {
        ok = false;
      }
      ta.remove();
    }
    if (ok) {
      setCopied(key);
      window.clearTimeout(timer.current);
      timer.current = window.setTimeout(() => setCopied(null), 2000);
    }
    return ok;
  }, []);
  return [copied, copy];
}

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

export function useMediaQuery(query: string): boolean {
  const [matches, setMatches] = useState(() => typeof window !== 'undefined' && window.matchMedia(query).matches);
  useEffect(() => {
    const mql = window.matchMedia(query);
    const onChange = () => setMatches(mql.matches);
    onChange();
    mql.addEventListener('change', onChange);
    return () => mql.removeEventListener('change', onChange);
  }, [query]);
  return matches;
}

/** 节流后的音效回调（例如键盘声） */
export function useThrottledSfx(onSfx: (name: string) => void, name: string, ms = 70): () => void {
  const last = useRef(0);
  return useCallback(() => {
    const t = performance.now();
    if (t - last.current < ms) return;
    last.current = t;
    onSfx(name);
  }, [onSfx, name, ms]);
}

/** 稳定的字符串哈希，用来给占位缩略图配色 */
export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** 面板通用关闭按钮（各皮肤通过 className 定制外观） */
export function CloseButton({ onClose, className = '', label = '关闭' }: { onClose: () => void; className?: string; label?: string }) {
  return (
    <button type="button" className={`v3p-close ${className}`} onClick={onClose} aria-label={label} title={`${label}（Esc）`}>
      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
        <path d="M6 6l12 12M18 6L6 18" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    </button>
  );
}
