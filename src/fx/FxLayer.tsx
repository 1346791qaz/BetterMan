import { useEffect, useRef } from 'react';
import { onVisual, setFxQuality, type VisualEvent } from './fx';

interface Particle {
  x: number; y: number; vx: number; vy: number; life: number; max: number; size: number; sprite: HTMLCanvasElement;
  g: number; spin: number; rot: number; tx?: number; ty?: number; delay: number;
}

/**
 * Full-screen overlay: particles on a canvas, plus screen flash and shake applied to #app-shell.
 * Performance notes (budget phones): glows are pre-rendered once per colour into small sprites, the canvas
 * renders at 1x device pixels, and the particle budget shrinks automatically if frames run slow.
 */
const BASE_MAX = 140;
const spriteCache = new Map<string, HTMLCanvasElement>();

function sprite(color: string) {
  let c = spriteCache.get(color);
  if (c) return c;
  const R = 16;
  c = document.createElement('canvas');
  c.width = c.height = R * 2;
  const x = c.getContext('2d')!;
  const glow = x.createRadialGradient(R, R, 0, R, R, R);
  glow.addColorStop(0, color + 'cc');
  glow.addColorStop(0.35, color + '55');
  glow.addColorStop(1, color + '00');
  x.fillStyle = glow;
  x.fillRect(0, 0, R * 2, R * 2);
  x.fillStyle = color;
  x.beginPath();
  x.moveTo(R, R - 8);
  x.lineTo(R + 4, R);
  x.lineTo(R, R + 8);
  x.lineTo(R - 4, R);
  x.closePath();
  x.fill();
  spriteCache.set(color, c);
  return c;
}

export function FxLayer() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const flash = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const c = canvas.current!;
    const ctx = c.getContext('2d', { alpha: true })!;
    let parts: Particle[] = [];
    let raf = 0;
    let quality = 1; // 1 = full, drops toward 0.35 on slow devices
    let lastT = 0;
    let slowFrames = 0;
    let max = BASE_MAX;

    const resize = () => {
      c.width = window.innerWidth;
      c.height = window.innerHeight;
    };
    resize();
    window.addEventListener('resize', resize);

    const loop = (t: number) => {
      // Adapt: sustained slow frames while effects run lower the quality for the rest of the session.
      if (lastT) {
        const dt = t - lastT;
        if (dt > 34) slowFrames++;
        else slowFrames = Math.max(0, slowFrames - 1);
        if (slowFrames > 6 && quality > 0.35) {
          quality = Math.max(0.35, quality - 0.25);
          max = Math.round(BASE_MAX * quality);
          setFxQuality(quality);
          slowFrames = 0;
          if (parts.length > max) parts.length = max;
        }
      }
      lastT = t;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.clearRect(0, 0, c.width, c.height);
      ctx.globalCompositeOperation = 'lighter';
      for (const p of parts) {
        if (p.delay > 0) { p.delay--; continue; }
        p.life++;
        if (p.tx !== undefined && p.ty !== undefined) {
          const k = p.life / p.max;
          p.vx = p.vx * 0.86 + (p.tx - p.x) * 0.02 * (1 + k * 6);
          p.vy = p.vy * 0.86 + (p.ty - p.y) * 0.02 * (1 + k * 6);
        } else {
          p.vy += p.g;
          p.vx *= 0.985;
          p.vy *= 0.985;
        }
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.spin;
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.max);
        const s = p.size / 3;
        const cos = Math.cos(p.rot) * s;
        const sin = Math.sin(p.rot) * s;
        ctx.setTransform(cos, sin, -sin, cos, p.x, p.y);
        ctx.drawImage(p.sprite, -16, -16);
      }
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.globalAlpha = 1;
      parts = parts.filter((p) => p.life < p.max);
      if (parts.length) raf = requestAnimationFrame(loop);
      else {
        raf = 0;
        lastT = 0;
        ctx.clearRect(0, 0, c.width, c.height);
      }
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const n = (count: number) => Math.max(4, Math.round(count * quality));
    const add = (p: Particle) => {
      if (parts.length < max) parts.push(p);
    };

    const handle = (e: VisualEvent) => {
      const shell = document.getElementById('app-shell');
      switch (e.type) {
        case 'burst':
          for (let i = 0, k = n(e.count); i < k; i++) {
            const ang = Math.random() * Math.PI * 2;
            const sp = (e.speed ?? 5) * (0.35 + Math.random());
            add({ x: e.x, y: e.y, vx: Math.cos(ang) * sp, vy: Math.sin(ang) * sp - 1, life: 0, max: 36 + Math.random() * 34,
              size: 2 + Math.random() * 3.5, sprite: sprite(e.colors[i % e.colors.length]), g: e.gravity ?? 0.12, spin: (Math.random() - 0.5) * 0.3, rot: 0, delay: 0 });
          }
          kick();
          break;
        case 'shards':
          for (let i = 0, k = n(e.count); i < k; i++) {
            const ang = Math.random() * Math.PI * 2;
            add({ x: e.x, y: e.y, vx: Math.cos(ang) * 6, vy: Math.sin(ang) * 6, life: 0, max: 50, size: 3 + Math.random() * 2,
              sprite: sprite(e.colors[i % e.colors.length]), g: 0, spin: 0.2, rot: 0, tx: e.tx, ty: e.ty, delay: Math.floor(i * 1.5) });
          }
          kick();
          break;
        case 'rain':
          for (let i = 0, k = n(e.count); i < k; i++) {
            add({ x: Math.random() * window.innerWidth, y: -20 - Math.random() * 200, vx: (Math.random() - 0.5) * 1.5, vy: 2 + Math.random() * 3,
              life: 0, max: 110 + Math.random() * 50, size: 2 + Math.random() * 3, sprite: sprite(e.colors[i % e.colors.length]), g: 0.03,
              spin: (Math.random() - 0.5) * 0.2, rot: 0, delay: Math.floor(Math.random() * 40) });
          }
          kick();
          break;
        case 'flash': {
          // Opacity-only animation: composited on the GPU, no repaint.
          const f = flash.current!;
          f.style.background = e.color;
          f.animate([{ opacity: e.strength * (quality < 1 ? 0.8 : 1) }, { opacity: 0 }], { duration: e.ms, easing: 'ease-out' });
          break;
        }
        case 'shake':
          if (quality < 0.6) break;
          shell?.animate(
            Array.from({ length: 6 }, (_, i) => {
              const k = (1 - i / 6) * e.strength;
              return { transform: `translate3d(${(Math.random() - 0.5) * 2 * k}px, ${(Math.random() - 0.5) * 2 * k}px, 0)` };
            }).concat([{ transform: 'translate3d(0,0,0)' }]),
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
