import { useEffect, useRef } from 'react';
import type { TimeMode } from '../data/profile';

interface DustCanvasProps {
  mode: TimeMode;
  active: boolean;
}

interface Particle {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

export function DustCanvas({ mode, active }: DustCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const count = Math.min(34, Math.max(18, Math.floor(width / 48)));
    const particles: Particle[] = Array.from({ length: count }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 2.1,
      vx: (Math.random() - 0.35) * 0.22,
      vy: -0.08 - Math.random() * 0.22,
      alpha: 0.16 + Math.random() * 0.38,
      phase: Math.random() * Math.PI * 2,
    }));

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };
    window.addEventListener('resize', handleResize);

    const render = (time: number) => {
      ctx.clearRect(0, 0, width, height);
      if (active) {
        const rgb = mode === 'night' ? '255, 221, 158' : '255, 248, 224';
        for (const p of particles) {
          p.x += p.vx + Math.sin(time * 0.0006 + p.phase) * 0.12;
          p.y += p.vy;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;

          const twinkle = 0.65 + 0.35 * Math.sin(time * 0.0018 + p.phase);
          const a = p.alpha * twinkle * (mode === 'night' ? 0.85 : 0.68);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
          ctx.fillStyle = `rgba(${rgb}, ${a.toFixed(3)})`;
          ctx.fill();
        }
      }
      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, [mode, active]);

  return <canvas ref={canvasRef} className="dust-canvas" aria-hidden="true" />;
}
