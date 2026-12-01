import { useEffect, useRef } from 'react';
import { onVisual, type VisualEvent } from './fx';

interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; color: string;
  g: number; spin: number; rot: number; tx?: number; ty?: number; delay: number;
}

const MAX = 260;

/** Full-screen overlay: particles on a canvas, plus screen flash and shake applied to #app-shell. */
export function FxLayer() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const flash = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext('2d')!;
    let parts: Particle[] = [];
    let raf = 0;
    let dpr = 1;

    const resize = () => {
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      c.width = window.innerWidth * dpr;
      c.height = window.innerHeight * dpr;
    };
    resize();
    window.addEventListener('resize', resize);

    const loop = () => {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of parts) {
        if (p.delay > 0) { p.delay--; continue; }
        p.life++;
        if (p.tx !== undefined && p.ty !== undefined) {
          const t = p.life / p.max;
          const ax = (p.tx - p.x) * 0.02 * (1 + t * 6);
          const ay = (p.ty - p.y) * 0.02 * (1 + t * 6);
          p.vx = p.vx * 0.86 + ax;
          p.vy = p.vy * 0.86 + ay;
        } else {
          p.vy += p.g;
          p.vx *= 0.985;
          p.vy *= 0.985;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.spin;
        const a = Math.max(0, 1 - p.life / p.max);
        ctx.globalAlpha = a;
        ctx.fillStyle = p.color;
        ctx.shadowColor = p.color;
        ctx.shadowBlur = 8;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        const s = p.size;
        ctx.beginPath();
        ctx.moveTo(0, -s * 1.4);
        ctx.lineTo(s * 0.7, 0);
        ctx.lineTo(0, s * 1.4);
        ctx.lineTo(-s * 0.7, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      parts = parts.filter((p) => p.life < p.max);
      raf = parts.length ? requestAnimationFrame(loop) : 0;
      if (!parts.length) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const add = (p: Particle) => {
      if (parts.length < MAX) parts.push(p);
    };

    const handle = (e: VisualEvent) => {
      const shell = document.getElementById('app-shell');
      switch (e.type) {
        case 'burst':
          for (let i = 0; i < e.count; i++) {
            const ang = Math.random() * Math.PI * 2;
            const sp = (e.speed ?? 5) * (0.35 + Math.random());
            add({ x: e.x, y: e.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1, life: 0, max: 40 + Math.random() * 40,
              size: 2 + Math.random() * 3.5, color: e.colors[i % e.colors.length], g: e.gravity ?? 0.12, spin: (Math.random() - 0.5) * 0.3, rot: 0, delay: 0 });
          }
          kick();
          break;
        case 'shards':
          for (let i = 0; i < e.count; i++) {
            const ang = Math.random() * Math.PI * 2;
            add({ x: e.x, y: e.y, vx: Math.cos(ang) * 6, vy: Math.sin(ang) * 6, life: 0, max: 55, size: 3 + Math.random() * 2,
              color: e.colors[i % e.colors.length], g: 0, spin: 0.2, rot: 0, tx: e.tx, ty: e.ty, delay: Math.floor(i * 1.5) });
          }
          kick();
          break;
        case 'rain':
          for (let i = 0; i < e.count; i++) {
            add({ x: Math.random() * window.innerWidth, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 1.5, vy: 2 + Math.random() * 3,
              life: 0, max: 120 + Math.random() * 60, size: 2 + Math.random() * 3, color: e.colors[i % e.colors.length], g: 0.03,
              spin: (Math.random() - 0.5) * 0.2, rot: 0, delay: Math.floor(Math.random() * 40) });
          }
          kick();
          break;
        case 'flash': {
          const f = flash.current!;
          f.animate(
            [{ opacity: e.strength, background: e.color }, { opacity: 0, background: e.color }],
            { duration: e.ms, easing: 'ease-out' },
          );
          break;
        }
        case 'shake':
          shell?.animate(
            Array.from({ length: 8 }, (_, i) => {
              const k = (1 - i / 8) * e.strength;
              return { transform: `translate(${(Math.random() - 0.5) * 2 * k}px, ${(Math.random() - 0.5) * 2 * k}px)` };
            }).concat([{ transform: 'translate(0,0)' }]),
            { duration: e.ms, easing: 'linear' },
          );
          break;
      }
    };
    const off = onVisual(handle);
    return () => {
      off();
      window.removeEventListener('resize', resize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <>
      <div ref={flash} className="fx-flash" />
      <canvas ref={canvas} className="fx-canvas" />
    </>
  );
}
