import { useEffect, useRef } from 'react';
import type { DayPhase } from '../types';

interface DustOverlayProps {
  phase: DayPhase;
  active: boolean;
}

interface Mote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  seed: number;
}

/**
 * 轻量室内空气浮尘画布（雨丝与丁达尔光束已全部进入 WebGL 窗玻璃精准遮罩层，
 * 这里只负责在室内空气中轻柔漂浮的暖金微尘，绝不穿帮）。
 */
export function DustOverlay({ phase, active }: DustOverlayProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const phaseRef = useRef(phase);
  const activeRef = useRef(active);
  phaseRef.current = phase;
  activeRef.current = active;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced) return;

    let w = (canvas.width = canvas.clientWidth || window.innerWidth);
    let h = (canvas.height = canvas.clientHeight || window.innerHeight);

    const count = Math.min(34, Math.max(16, Math.floor(w / 46)));
    const motes: Mote[] = Array.from({ length: count }, () => ({
      x: Math.random() * w,
      y: Math.random() * h,
      r: 0.8 + Math.random() * 1.9,
      vx: (Math.random() - 0.35) * 0.16,
      vy: -0.06 - Math.random() * 0.17,
      alpha: 0.12 + Math.random() * 0.28,
      seed: Math.random() * Math.PI * 2,
    }));

    const onResize = () => {
      w = canvas.width = canvas.clientWidth || window.innerWidth;
      h = canvas.height = canvas.clientHeight || window.innerHeight;
    };
    window.addEventListener('resize', onResize);

    let raf = 0;
    const draw = (time: number) => {
      ctx.clearRect(0, 0, w, h);
      if (activeRef.current) {
        const p = phaseRef.current;
        const rgb =
          p === 'day'
            ? '255, 248, 224'
            : p === 'dusk'
              ? '255, 206, 142'
              : '255, 218, 156';
        for (const m of motes) {
          m.x += m.vx + Math.sin(time * 0.00055 + m.seed) * 0.12;
          m.y += m.vy;
          if (m.y < -12) {
            m.y = h + 12;
            m.x = Math.random() * w;
          }
          if (m.x < -12) m.x = w + 12;
          if (m.x > w + 12) m.x = -12;
          const twinkle = 0.58 + 0.42 * Math.sin(time * 0.0017 + m.seed);
          ctx.beginPath();
          ctx.arc(m.x, m.y, m.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${(m.alpha * twinkle).toFixed(3)})`;
          ctx.fill();
        }
      }
      raf = window.requestAnimationFrame(draw);
    };
    raf = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return <canvas ref={canvasRef} className="v3-dust-canvas" aria-hidden="true" />;
}
