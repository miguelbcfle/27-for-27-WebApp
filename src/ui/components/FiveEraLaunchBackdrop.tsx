import React, { useEffect, useRef } from 'react';

/**
 * Full-bleed 5-Era blended launch backdrop canvas fusing:
 * Early '60s B&W Cavern arches + Beatlemania stadium spotlights +
 * Psychedelic Sgt. Pepper sunburst + White Album Nº 0000027 emboss +
 * Late '60s Abbey Road zebra-crossing twilight.
 */
export const FiveEraLaunchBackdrop: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const start = performance.now();

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
        canvas.width = Math.floor(w * dpr);
        canvas.height = Math.floor(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const t = (now - start) / 1000;
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;

      // Base deep control-room gradient
      const bg = ctx.createLinearGradient(0, 0, 0, h);
      bg.addColorStop(0, '#0E0D0C');
      bg.addColorStop(0.5, '#191614');
      bg.addColorStop(1, '#141917');
      ctx.fillStyle = bg;
      ctx.fillRect(0, 0, w, h);

      // Era III (Psychedelic): rotating technicolor sunburst behind centerpiece
      const cx = w * 0.5;
      const cy = h * 0.42;
      const maxR = Math.hypot(w, h) * 0.82;
      const psychColors = [
        'rgba(194, 24, 106, 0.14)',
        'rgba(0, 131, 143, 0.13)',
        'rgba(255, 193, 7, 0.12)',
        'rgba(123, 31, 162, 0.12)',
        'rgba(230, 81, 0, 0.12)',
      ];
      const rays = 15;
      const step = (Math.PI * 2) / rays;
      const rot = t * 0.14;
      for (let i = 0; i < rays; i += 1) {
        ctx.fillStyle = psychColors[i % psychColors.length];
        ctx.beginPath();
        ctx.moveTo(cx, cy);
        ctx.arc(cx, cy, maxR, rot + i * step, rot + (i + 0.45) * step);
        ctx.closePath();
        ctx.fill();
      }

      // Era I (Early '60s): monochrome Cavern Club arches on upper left
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1.5;
      for (let i = 0; i < 3; i += 1) {
        ctx.beginPath();
        ctx.arc(w * (0.12 + i * 0.14), h * 0.24, 68, Math.PI, 0);
        ctx.stroke();
      }

      // Era II (Beatlemania): sweeping stadium cobalt & amber beams
      const drawBeam = (ox: number, angle: number, color: string) => {
        ctx.save();
        ctx.translate(ox, -24);
        ctx.rotate(angle);
        const g = ctx.createLinearGradient(0, 0, 0, h);
        g.addColorStop(0, color);
        g.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.moveTo(-20, 0);
        ctx.lineTo(20, 0);
        ctx.lineTo(w * 0.22, h);
        ctx.lineTo(-w * 0.22, h);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      };
      drawBeam(w * 0.18, -0.28 + Math.sin(t * 0.9) * 0.24, 'rgba(59, 130, 246, 0.20)');
      drawBeam(w * 0.82, 0.28 + Math.cos(t * 0.78) * 0.24, 'rgba(245, 158, 11, 0.20)');

      // Era IV (White Album): subtle blind-embossed concentric rings
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.07)';
      ctx.lineWidth = 1;
      for (let r = 110; r <= 270; r += 38) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Era V (Late '60s): Abbey Road zebra stripes anchored at bottom
      const baseY = h - 72;
      ctx.fillStyle = 'rgba(245, 239, 224, 0.16)';
      const stripes = 6;
      for (let i = 0; i < stripes; i += 1) {
        const frac = (i + 0.5) / stripes;
        const sx = w * (0.08 + frac * 0.84);
        const sw = (w * 0.66) / (stripes * 1.9);
        ctx.beginPath();
        ctx.moveTo(sx - sw * 0.35, baseY);
        ctx.lineTo(sx + sw * 0.35, baseY);
        ctx.lineTo(sx + sw * 0.65, h);
        ctx.lineTo(sx - sw * 0.65, h);
        ctx.closePath();
        ctx.fill();
      }

      // Vignette to guarantee high-contrast text legibility
      const vig = ctx.createRadialGradient(cx, cy, Math.min(w, h) * 0.18, cx, cy, Math.max(w, h) * 0.78);
      vig.addColorStop(0, 'rgba(14,13,12,0.12)');
      vig.addColorStop(1, 'rgba(10,9,8,0.72)');
      ctx.fillStyle = vig;
      ctx.fillRect(0, 0, w, h);

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <canvas ref={canvasRef} className="h-full w-full" />
      <div className="absolute right-5 top-5 select-none font-mono-counter text-[11px] tracking-[0.26em] text-white/35">
        Nº 0000027
      </div>
    </div>
  );
};
