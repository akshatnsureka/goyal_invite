import { useEffect, useRef } from "react";

export interface BurstOptions {
  x: number;
  y: number;
  count: number;
  color: string;
  gravity?: number;
  speed?: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  col: string;
  g: number;
}

const listeners = new Set<(opts: BurstOptions) => void>();

export function triggerBurst(opts: BurstOptions): void {
  listeners.forEach((fn) => fn(opts));
}

export function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const lowSpec = (navigator.hardwareConcurrency || 4) <= 4;

    let W = window.innerWidth;
    let H = window.innerHeight;
    let particles: Particle[] = [];
    let rafId = 0;

    const dust = Array.from(
      { length: reduced ? 0 : lowSpec ? 28 : 64 },
      () => ({
        x: Math.random(),
        y: Math.random(),
        r: Math.random() * 1.5 + 0.4,
        s: Math.random() * 0.00045 + 0.00018,
      })
    );

    const resize = () => {
      W = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
    };
    resize();
    window.addEventListener("resize", resize);

    const spawnBurst = ({
      x,
      y,
      count,
      color,
      gravity = 0.045,
      speed = 5,
    }: BurstOptions) => {
      if (reduced) return;
      const n = lowSpec ? Math.ceil(count / 2) : count;
      for (let i = 0; i < n; i++) {
        const angle = Math.random() * Math.PI * 2;
        const vel = Math.random() * speed + 1;
        particles.push({
          x,
          y,
          vx: Math.cos(angle) * vel,
          vy: Math.sin(angle) * vel,
          life: 1,
          col: color,
          g: gravity,
        });
      }
    };

    listeners.add(spawnBurst);

    const onPointerMove = (e: PointerEvent) => {
      if (!reduced && Math.random() < 0.2) {
        spawnBurst({
          x: e.clientX,
          y: e.clientY,
          count: 2,
          color: "#f4dda4",
          gravity: 0.02,
          speed: 0.9,
        });
      }
    };
    window.addEventListener("pointermove", onPointerMove, { passive: true });

    const loop = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = "rgba(216,185,120,0.52)";
      for (const d of dust) {
        d.y = (d.y - d.s + 1) % 1;
        ctx.beginPath();
        ctx.arc(d.x * W, d.y * H, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      particles = particles.filter((p) => p.life > 0);
      for (const p of particles) {
        ctx.strokeStyle = p.col;
        ctx.globalAlpha = Math.max(0, p.life);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(p.x, p.y);
        p.x += p.vx;
        p.y += p.vy;
        p.vy += p.g;
        p.vx *= 0.98;
        p.life -= 0.013;
        ctx.lineTo(p.x - p.vx, p.y - p.vy);
        ctx.lineTo(p.x, p.y);
        ctx.stroke();
      }
      ctx.globalAlpha = 1;
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(rafId);
      listeners.delete(spawnBurst);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", onPointerMove);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="fixed inset-0 h-full w-full pointer-events-none z-30"
    />
  );
}
