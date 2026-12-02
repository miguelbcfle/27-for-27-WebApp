import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, Volume2 } from 'lucide-react';
import {
  BeatlesSong,
  getPreviewProgressFraction,
  PreviewPlaybackState,
  RankingPhase,
} from '../../domain/model/beatlesModels';
import { getEraTokens, SLEEVE_PALETTE_HEX } from '../theme/eraTheme';

interface SpinningVinylDiscProps {
  size?: number;
  isSpinning?: boolean;
  isGoldEdition?: boolean;
  centerLabel?: string;
  era?: RankingPhase | null;
  className?: string;
}

export const SpinningVinylDisc: React.FC<SpinningVinylDiscProps> = ({
  size = 56,
  isSpinning = true,
  isGoldEdition = false,
  centerLabel = '27',
  era = null,
  className = '',
}) => {
  const tokens = getEraTokens(era);
  const labelColor = isGoldEdition ? '#D9A33A' : tokens.vinylLabelColor;
  const rimColor = isGoldEdition ? '#E2B454' : tokens.vinylRimColor;
  const labelInk =
    era === RankingPhase.EARLY_SIXTIES || era === RankingPhase.WHITE_ALBUM || isGoldEdition
      ? '#161412'
      : '#FFFFFF';

  return (
    <div
      style={{ width: size, height: size }}
      className={`relative shrink-0 rounded-full ${isSpinning ? 'animate-vinyl-spin' : ''} ${className}`}
    >
      <svg viewBox="0 0 120 120" className="h-full w-full drop-shadow-md">
        <defs>
          <radialGradient id={`vinylSheen-${era ?? 'default'}-${isGoldEdition ? 'g' : 'd'}`} cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor={isGoldEdition ? '#4B3A14' : '#2E2B27'} />
            <stop offset="48%" stopColor={isGoldEdition ? '#1D170B' : '#12100E'} />
            <stop offset="100%" stopColor="#080706" />
          </radialGradient>
        </defs>
        <circle
          cx="60"
          cy="60"
          r="57"
          fill={`url(#vinylSheen-${era ?? 'default'}-${isGoldEdition ? 'g' : 'd'})`}
          stroke={rimColor}
          strokeWidth="2.2"
        />
        {[49, 43, 37, 31].map((r) => (
          <circle
            key={r}
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="rgba(255,255,255,0.11)"
            strokeWidth="0.9"
          />
        ))}
        {/* Diagonal specular groove sheen */}
        <path
          d="M 18 32 A 50 50 0 0 1 88 18"
          fill="none"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
        <circle cx="60" cy="60" r="21" fill={labelColor} stroke="rgba(0,0,0,0.25)" strokeWidth="1" />
        <circle cx="60" cy="60" r="17" fill="none" stroke={labelInk} strokeOpacity="0.25" strokeWidth="0.8" />
        <text
          x="60"
          y="64"
          textAnchor="middle"
          fontFamily="Playfair Display, Georgia, serif"
          fontWeight="700"
          fontSize="13"
          fill={labelInk}
        >
          {centerLabel}
        </text>
        <circle cx="60" cy="60" r="3.2" fill="#111111" />
      </svg>
    </div>
  );
};

interface AlbumCoverArtworkProps {
  song: BeatlesSong;
  artworkUrl?: string | null;
  activeEra?: RankingPhase | null;
  playbackState?: PreviewPlaybackState;
  onTogglePreview?: () => void;
  showPlayControls?: boolean;
  className?: string;
}

export const AlbumCoverArtwork: React.FC<AlbumCoverArtworkProps> = ({
  song,
  artworkUrl,
  activeEra = null,
  playbackState,
  onTogglePreview,
  showPlayControls = true,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [artworkUrl, song.id]);

  const isMonochrome = activeEra === RankingPhase.EARLY_SIXTIES;
  const isThisPlaying =
    Boolean(playbackState) && playbackState?.playingSongId === song.id && playbackState.isPlaying;
  const isThisBuffering =
    Boolean(playbackState) && playbackState?.playingSongId === song.id && playbackState.isBuffering;
  const isFadingOut = isThisPlaying && Boolean(playbackState?.isFadingOut);
  const progress =
    isThisPlaying && playbackState ? getPreviewProgressFraction(playbackState) : 0;
  const elapsedSec =
    isThisPlaying && playbackState ? Math.floor(playbackState.elapsedMs / 1000) : 0;
  const durationSec =
    isThisPlaying && playbackState ? Math.ceil(playbackState.durationMs / 1000) : 25;

  const sleeve = SLEEVE_PALETTE_HEX[song.paletteKey] ?? SLEEVE_PALETTE_HEX.GOLD;
  const ringRadius = 24;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - progress);

  return (
    <div
      className={`group relative aspect-square w-full overflow-hidden rounded-[var(--era-radius-md)] border border-[var(--era-outline-variant)] bg-[#1B1917] shadow-md ${className}`}
    >
      {artworkUrl && !imgFailed ? (
        <img
          src={artworkUrl}
          alt={`${song.album} album cover`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover transition duration-500 ${
            isMonochrome ? 'grayscale contrast-115' : ''
          }`}
        />
      ) : (
        <div
          style={{
            background: isMonochrome
              ? 'linear-gradient(135deg, #2A2A2A 0%, #101010 100%)'
              : `linear-gradient(135deg, ${sleeve.main} 0%, ${sleeve.deep} 100%)`,
          }}
          className="flex h-full w-full flex-col items-center justify-center p-4 text-center text-[#FAF5E8]"
        >
          <SpinningVinylDisc
            size={68}
            isSpinning={isThisPlaying}
            centerLabel={String(song.year).slice(-2)}
            era={activeEra}
          />
          <p className="mt-2.5 line-clamp-2 font-display text-xs font-bold leading-snug text-white/95 sm:text-sm">
            {song.album}
          </p>
          <span className="mt-0.5 font-mono-counter text-[10px] tracking-widest text-white/70">
            {song.year}
          </span>
        </div>
      )}

      {/* Subtle bottom vignette for badge contrast */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-black/70 via-black/25 to-transparent" />

      {/* Center Play / Pause Preview Button with 25s SVG progress ring */}
      {showPlayControls && onTogglePreview && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onTogglePreview();
          }}
          aria-label={isThisPlaying ? `Pause ${song.title} preview` : `Play 25s preview of ${song.title}`}
          className="absolute inset-0 flex items-center justify-center focus:outline-none cursor-pointer"
        >
          <div className="relative flex h-14 w-14 items-center justify-center rounded-full bg-black/65 text-white shadow-lg ring-1 ring-white/25 backdrop-blur-xs transition-transform duration-200 group-hover:scale-105 active:scale-95">
            {isThisPlaying && (
              <svg
                viewBox="0 0 56 56"
                className="pointer-events-none absolute inset-0 h-full w-full -rotate-90"
              >
                <circle
                  cx="28"
                  cy="28"
                  r={ringRadius}
                  fill="none"
                  stroke="rgba(255,255,255,0.2)"
                  strokeWidth="3"
                />
                <circle
                  cx="28"
                  cy="28"
                  r={ringRadius}
                  fill="none"
                  stroke={isFadingOut ? '#F59E0B' : '#E2B454'}
                  strokeWidth="3.2"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
            )}
            {isThisBuffering ? (
              <Loader2 className="h-6 w-6 animate-spin text-[#E2B454]" />
            ) : isThisPlaying ? (
              <Pause className="h-6 w-6 fill-current" />
            ) : (
              <Play className="ml-0.5 h-6 w-6 fill-current" />
            )}
          </div>
        </button>
      )}

      {/* Live elapsed / fade-out status pill */}
      {isThisPlaying && (
        <div className="pointer-events-none absolute bottom-2 left-2 right-2 flex items-center justify-between gap-1 rounded-md bg-black/75 px-2 py-1 text-[10px] font-semibold text-white backdrop-blur-xs">
          <span className="inline-flex items-center gap-1">
            <Volume2 className="h-3 w-3 text-[#E2B454]" />
            {isFadingOut ? 'Fading out…' : 'Preview'}
          </span>
          <span className="font-mono-counter text-white/90">
            0:{String(elapsedSec).padStart(2, '0')} / 0:{String(durationSec).padStart(2, '0')}
          </span>
        </div>
      )}
    </div>
  );
};

export const NewYear2027FireworksCanvas: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    interface Particle {
      x: number;
      y: number;
      vx: number;
      vy: number;
      life: number;
      maxLife: number;
      color: string;
      size: number;
    }

    const palette = ['#E2B454', '#FDE68A', '#F43F5E', '#38BDF8', '#A855F7', '#34D399', '#FFFFFF'];
    const particles: Particle[] = [];
    let rafId = 0;
    let lastBurst = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const spawnBurst = (w: number, h: number) => {
      const bx = w * (0.15 + Math.random() * 0.7);
      const by = h * (0.12 + Math.random() * 0.42);
      const baseColor = palette[Math.floor(Math.random() * palette.length)];
      const count = 34;
      for (let i = 0; i < count; i += 1) {
        const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.16;
        const speed = 1.4 + Math.random() * 3.4;
        particles.push({
          x: bx,
          y: by,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed,
          life: 0,
          maxLife: 55 + Math.random() * 38,
          color: i % 3 === 0 ? '#E2B454' : baseColor,
          size: 1.8 + Math.random() * 2.2,
        });
      }
    };

    const tick = (now: number) => {
      const w = canvas.clientWidth || window.innerWidth;
      const h = canvas.clientHeight || window.innerHeight;
      ctx.clearRect(0, 0, w, h);

      if (now - lastBurst > 720) {
        spawnBurst(w, h);
        lastBurst = now;
      }

      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const p = particles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.04;
        p.vx *= 0.985;
        p.life += 1;
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        if (alpha <= 0) {
          particles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 h-full w-full"
    />
  );
};
