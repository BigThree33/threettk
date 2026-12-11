import { useEffect, useRef } from 'react';
import type { TimeMode } from '../data/profile';

interface V2AtmosphereCanvasProps {
  mode: TimeMode;
  active: boolean;
}

interface DustMote {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  alpha: number;
  phase: number;
}

interface RainStreak {
  x: number;
  y: number;
  len: number;
  speed: number;
  alpha: number;
}

/**
 * V2 立体氛围画布：
 * - 深夜模式：右侧大窗区域细雨斜飘 + 暖金光尘缓慢上升
 * - 清晨模式：从大窗斜射入室的丁达尔体积光束 + 随风轻晃的树影光斑 + 清透日光微尘
 */
export function V2AtmosphereCanvas({ mode, active }: V2AtmosphereCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let width = (canvas.width = window.innerWidth);
    let height = (canvas.height = window.innerHeight);

    const dustCount = Math.min(40, Math.max(20, Math.floor(width / 42)));
    const dust: DustMote[] = Array.from({ length: dustCount }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.9 + Math.random() * 2.2,
      vx: (Math.random() - 0.35) * 0.2,
      vy: -0.07 - Math.random() * 0.2,
      alpha: 0.16 + Math.random() * 0.36,
      phase: Math.random() * Math.PI * 2,
    }));

    const rainCount = 46;
    const rain: RainStreak[] = Array.from({ length: rainCount }, () => ({
      x: width * (0.68 + Math.random() * 0.34),
      y: Math.random() * height * 0.72,
      len: 14 + Math.random() * 24,
      speed: 4.5 + Math.random() * 4.5,
      alpha: 0.08 + Math.random() * 0.16,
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
        if (mode === 'night') {
          // 1. 夜晚右侧大窗微弱细雨斜落（给活人感雨夜加分）
          ctx.save();
          ctx.lineWidth = 1;
          ctx.lineCap = 'round';
          for (const drop of rain) {
            drop.y += drop.speed;
            drop.x -= drop.speed * 0.18;
            if (drop.y > height * 0.76 || drop.x < width * 0.62) {
              drop.y = -20 - Math.random() * 60;
              drop.x = width * (0.7 + Math.random() * 0.34);
            }
            ctx.strokeStyle = `rgba(176, 206, 245, ${drop.alpha.toFixed(3)})`;
            ctx.beginPath();
            ctx.moveTo(drop.x, drop.y);
            ctx.lineTo(drop.x - drop.len * 0.18, drop.y + drop.len);
            ctx.stroke();
          }
          ctx.restore();
        } else {
          // 2. 清晨丁达尔斜射体积光束 + 微晃树影光斑
          ctx.save();
          const sway = Math.sin(time * 0.00055) * 18;
          const beamGrad = ctx.createLinearGradient(
            width * 0.96,
            height * 0.08,
            width * 0.32,
            height * 0.85,
          );
          beamGrad.addColorStop(0, 'rgba(255, 244, 210, 0.22)');
          beamGrad.addColorStop(0.55, 'rgba(255, 232, 178, 0.09)');
          beamGrad.addColorStop(1, 'rgba(255, 224, 160, 0)');

          ctx.fillStyle = beamGrad;
          ctx.beginPath();
          ctx.moveTo(width * 0.8 + sway * 0.4, 0);
          ctx.lineTo(width, 0);
          ctx.lineTo(width * 0.56 + sway, height);
          ctx.lineTo(width * 0.22 + sway, height);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        }

        // 3. 飘浮微光尘埃
        const rgb = mode === 'night' ? '255, 218, 152' : '255, 249, 226';
        for (const p of dust) {
          p.x += p.vx + Math.sin(time * 0.0006 + p.phase) * 0.14;
          p.y += p.vy;
          if (p.y < -10) {
            p.y = height + 10;
            p.x = Math.random() * width;
          }
          if (p.x < -10) p.x = width + 10;
          if (p.x > width + 10) p.x = -10;

          const twinkle = 0.62 + 0.38 * Math.sin(time * 0.0019 + p.phase);
          const a = p.alpha * twinkle * (mode === 'night' ? 0.88 : 0.72);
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

  return <canvas ref={canvasRef} className="v2-atmosphere-canvas" aria-hidden="true" />;
}
