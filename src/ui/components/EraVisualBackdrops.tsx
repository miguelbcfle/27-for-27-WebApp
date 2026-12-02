import React, { useEffect, useRef } from 'react';
import { RankingPhase } from '../../domain/model/beatlesModels';

interface EraBackdropCanvasProps {
  phase: RankingPhase | null;
  className?: string;
}

export const EraBackdropCanvas: React.FC<EraBackdropCanvasProps> = ({
  phase,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !phase) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    const startTime = performance.now();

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

    const render = (now: number) => {
      const t = (now - startTime) / 1000;
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      if (phase === RankingPhase.EARLY_SIXTIES) {
        // Strictly B&W Silver-Gelatin Cavern Club arches, halftone & subtle film grain
        const grad = ctx.createRadialGradient(w * 0.5, h * 0.28, 10, w * 0.5, h * 0.4, Math.max(w, h) * 0.85);
        grad.addColorStop(0, 'rgba(255,255,255,0.45)');
        grad.addColorStop(1, 'rgba(14,14,14,0.16)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, w, h);

        // Cavern Club brick arches
        ctx.strokeStyle = 'rgba(20,20,20,0.08)';
        ctx.lineWidth = 2;
        const archCount = 3;
        const archW = w / archCount;
        for (let i = 0; i < archCount; i += 1) {
          const cx = archW * (i + 0.5);
          ctx.beginPath();
          ctx.arc(cx, h * 0.34, archW * 0.44, Math.PI, 0);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(cx, h * 0.34, archW * 0.36, Math.PI, 0);
          ctx.stroke();
        }

        // Subtle vintage silver-gelatin film dust & scanlines
        ctx.fillStyle = 'rgba(0,0,0,0.035)';
        for (let y = 0; y < h; y += 6) {
          ctx.fillRect(0, y, w, 1);
        }
        const grainShift = Math.floor(t * 6) * 17;
        ctx.fillStyle = 'rgba(15,15,15,0.06)';
        for (let i = 0; i < 42; i += 1) {
          const px = ((i * 197 + grainShift * 31) % 997) / 997 * w;
          const py = ((i * 353 + grainShift * 19) % 991) / 991 * h;
          ctx.fillRect(px, py, 1.5, 1.5);
        }
      } else if (phase === RankingPhase.BEATLEMANIA) {
        // Sweeping stadium spotlights, TV rings & camera flashes
        const sweep1 = -0.35 + Math.sin(t * 0.7) * 0.32;
        const sweep2 = 0.35 + Math.cos(t * 0.58) * 0.32;

        const drawBeam = (originX: number, angle: number, color: string) => {
          ctx.save();
          ctx.translate(originX, -20);
          ctx.rotate(angle);
          const g = ctx.createLinearGradient(0, 0, 0, h * 1.15);
          g.addColorStop(0, color);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.moveTo(-24, 0);
          ctx.lineTo(24, 0);
          ctx.lineTo(w * 0.24, h * 1.15);
          ctx.lineTo(-w * 0.24, h * 1.15);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        };

        drawBeam(w * 0.16, sweep1, 'rgba(29, 78, 216, 0.16)');
        drawBeam(w * 0.84, sweep2, 'rgba(217, 119, 6, 0.16)');
        drawBeam(w * 0.5, Math.sin(t * 0.45) * 0.25, 'rgba(200, 30, 58, 0.09)');

        // Classic Ed Sullivan concentric TV broadcast rings
        ctx.strokeStyle = 'rgba(29, 78, 216, 0.08)';
        ctx.lineWidth = 1.5;
        for (let r = 80; r < Math.max(w, h) * 0.75; r += 76) {
          ctx.beginPath();
          ctx.arc(w * 0.5, h * 0.22, r, 0, Math.PI * 2);
          ctx.stroke();
        }

        // Stadium camera flash pops
        for (let i = 0; i < 8; i += 1) {
          const pulse = Math.max(0, Math.sin(t * 2.2 + i * 1.7) - 0.86) / 0.14;
          if (pulse > 0.01) {
            const fx = (((i * 211) % 89) / 100 + 0.06) * w;
            const fy = (((i * 137) % 62) / 100 + 0.28) * h;
            const fg = ctx.createRadialGradient(fx, fy, 0, fx, fy, 26 * pulse);
            fg.addColorStop(0, `rgba(255,255,255,${0.7 * pulse})`);
            fg.addColorStop(1, 'rgba(255,255,255,0)');
            ctx.fillStyle = fg;
            ctx.beginPath();
            ctx.arc(fx, fy, 26 * pulse, 0, Math.PI * 2);
            ctx.fill();
          }
        }
      } else if (phase === RankingPhase.PSYCHEDELIC) {
        // Rotating Sgt. Pepper technicolor sunburst + floating kaleidoscope orbs
        const cx = w * 0.5;
        const cy = h * 0.34;
        const maxR = Math.hypot(w, h) * 0.9;
        const rayColors = [
          'rgba(194, 24, 106, 0.11)',
          'rgba(0, 131, 143, 0.11)',
          'rgba(255, 193, 7, 0.14)',
          'rgba(123, 31, 162, 0.10)',
          'rgba(230, 81, 0, 0.11)',
          'rgba(139, 195, 74, 0.11)',
        ];
        const rayCount = 18;
        const angleStep = (Math.PI * 2) / rayCount;
        const rot = t * 0.12;
        for (let i = 0; i < rayCount; i += 1) {
          ctx.fillStyle = rayColors[i % rayColors.length];
          ctx.beginPath();
          ctx.moveTo(cx, cy);
          ctx.arc(cx, cy, maxR, rot + i * angleStep, rot + (i + 0.55) * angleStep);
          ctx.closePath();
          ctx.fill();
        }

        // Floating kaleidoscope orbs
        const orbSpecs = [
          { x: 0.18, y: 0.22, r: 90, color: 'rgba(194, 24, 106, 0.15)', speed: 0.55 },
          { x: 0.82, y: 0.28, r: 105, color: 'rgba(0, 131, 143, 0.16)', speed: 0.48 },
          { x: 0.24, y: 0.76, r: 115, color: 'rgba(255, 193, 7, 0.18)', speed: 0.42 },
          { x: 0.78, y: 0.72, r: 95, color: 'rgba(123, 31, 162, 0.14)', speed: 0.6 },
        ];
        for (const orb of orbSpecs) {
          const ox = orb.x * w + Math.sin(t * orb.speed) * 24;
          const oy = orb.y * h + Math.cos(t * orb.speed * 0.8) * 18;
          const g = ctx.createRadialGradient(ox, oy, 4, ox, oy, orb.r);
          g.addColorStop(0, orb.color);
          g.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(ox, oy, orb.r, 0, Math.PI * 2);
          ctx.fill();
        }
      } else if (phase === RankingPhase.WHITE_ALBUM) {
        // Pure White Album minimalism — subtle blind-embossed vinyl grooves
        ctx.strokeStyle = 'rgba(0,0,0,0.035)';
        ctx.lineWidth = 1;
        const cx = w * 0.5;
        const cy = h * 0.42;
        for (let r = 64; r < Math.max(w, h) * 0.62; r += 26) {
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          ctx.stroke();
        }
      } else if (phase === RankingPhase.LATE_SIXTIES) {
        // Somber autumn twilight wash, tree canopy silhouettes & Abbey Road zebra crossing
        const sky = ctx.createLinearGradient(0, 0, 0, h);
        sky.addColorStop(0, 'rgba(53, 79, 82, 0.16)');
        sky.addColorStop(0.55, 'rgba(140, 83, 43, 0.08)');
        sky.addColorStop(1, 'rgba(30, 36, 33, 0.14)');
        ctx.fillStyle = sky;
        ctx.fillRect(0, 0, w, h);

        // Soft drifting autumn canopy arcs at top
        const sway = Math.sin(t * 0.35) * 10;
        ctx.fillStyle = 'rgba(90, 107, 78, 0.09)';
        ctx.beginPath();
        ctx.arc(w * 0.12 + sway, -10, 150, 0, Math.PI * 2);
        ctx.arc(w * 0.88 - sway, -20, 170, 0, Math.PI * 2);
        ctx.fill();

        // Abbey Road perspective zebra-crossing bars near bottom
        const stripeCount = 6;
        const baseY = h - 78;
        ctx.fillStyle = 'rgba(255, 252, 245, 0.42)';
        for (let i = 0; i < stripeCount; i += 1) {
          const frac = (i + 0.5) / stripeCount;
          const x = w * (0.08 + frac * 0.84);
          const sw = (w * 0.72) / (stripeCount * 1.9);
          ctx.beginPath();
          ctx.moveTo(x - sw * 0.4, baseY);
          ctx.lineTo(x + sw * 0.4, baseY);
          ctx.lineTo(x + sw * 0.65, h);
          ctx.lineTo(x - sw * 0.65, h);
          ctx.closePath();
          ctx.fill();
        }
      }

      rafId = window.requestAnimationFrame(render);
    };

    rafId = window.requestAnimationFrame(render);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [phase]);

  if (!phase) return null;

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 z-0 overflow-hidden ${className}`}
    >
      <canvas ref={canvasRef} className="h-full w-full" />
      {phase === RankingPhase.WHITE_ALBUM && (
        <div className="absolute right-6 bottom-24 select-none font-mono-counter text-xs tracking-[0.28em] text-[#A3A3A3]/80 md:bottom-8 md:right-10">
          Nº 0000027
        </div>
      )}
    </div>
  );
};
