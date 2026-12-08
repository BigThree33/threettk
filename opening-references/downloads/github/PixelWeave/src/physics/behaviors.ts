import type { Particle, Config } from '../types';

export function updateParticles(
  particles: Particle[],
  mouse: { x: number | null; y: number | null },
  config: Config
): void {
  const { easing, mouseRadius } = config;

  for (const particle of particles) {
    const dx = particle.targetX - particle.x;
    const dy = particle.targetY - particle.y;

    particle.vx += dx * easing;
    particle.vy += dy * easing;

    if (mouse.x !== null && mouse.y !== null) {
      const mx = mouse.x - particle.x;
      const my = mouse.y - particle.y;
      const dist = Math.sqrt(mx * mx + my * my);

      if (dist < mouseRadius && dist > 0) {
        const force = (mouseRadius - dist) / mouseRadius;
        const repelStrength = 8;
        particle.vx -= (mx / dist) * force * repelStrength;
        particle.vy -= (my / dist) * force * repelStrength;
      }
    }

    particle.vx *= 0.85;
    particle.vy *= 0.85;

    particle.x += particle.vx;
    particle.y += particle.vy;
  }
}

function easeOutCubic(t: number): number {
  return 1 - Math.pow(1 - t, 3);
}

export function updateStreamParticles(
  particles: Particle[],
  elapsed: number,
  config: Config
): void {
  const { streamDuration } = config;

  for (const particle of particles) {
    const releaseAt = particle.releaseAt ?? 0;

    if (elapsed < releaseAt) {
      particle.x = particle.originX;
      particle.y = particle.originY;
      continue;
    }

    const sinceRelease = elapsed - releaseAt;
    const t = Math.min(1, sinceRelease / streamDuration);
    const eased = easeOutCubic(t);
    const arc = Math.sin(t * Math.PI) * 18 * (1 - t);

    particle.x =
      particle.originX + (particle.targetX - particle.originX) * eased;
    particle.y =
      particle.originY +
      (particle.targetY - particle.originY) * eased -
      arc;
  }
}
