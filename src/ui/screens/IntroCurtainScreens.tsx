import React, { useEffect, useRef, useState } from 'react';
import { FastForward, Music2, Play, Volume2 } from 'lucide-react';
import {
  cueForPhase,
  LAUNCH_INTRO_CUE,
} from '../../data/media/eraIntroAudioCatalog';
import {
  getIntroProgressFraction,
  getIntroRemainingSeconds,
  INITIAL_INTRO_PLAYBACK_STATE,
  IntroPlaybackState,
  TimedIntroAudioPlayer,
} from '../../data/media/timedIntroAudioPlayer';
import {
  RANKING_PHASE_META,
  RANKING_PHASES_LIST,
  RankingPhase,
} from '../../domain/model/beatlesModels';
import { EraBackdropCanvas } from '../components/EraVisualBackdrops';
import { FiveEraLaunchBackdrop } from '../components/FiveEraLaunchBackdrop';
import { SpinningVinylDisc } from '../components/VinylVisuals';
import { eraCssVariables } from '../theme/eraTheme';
import { assetUrl } from '../util/assetUrl';

const EqualizerBars: React.FC<{ active: boolean; barColor?: string }> = ({
  active,
  barColor = '#E2B454',
}) => (
  <div className="flex h-4 items-end gap-[3px]" aria-hidden="true">
    {[0, 120, 240, 80].map((delay, idx) => (
      <span
        key={idx}
        style={{
          backgroundColor: barColor,
          animationDelay: `${delay}ms`,
        }}
        className={`w-[3px] rounded-full transition-all ${
          active ? 'h-4 animate-eq-bar' : 'h-1.5 opacity-45'
        }`}
      />
    ))}
  </div>
);

interface LaunchTitleScreenProps {
  onFinished: () => void;
}

export const LaunchTitleScreen: React.FC<LaunchTitleScreenProps> = ({ onFinished }) => {
  const playerRef = useRef<TimedIntroAudioPlayer | null>(null);
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;

  const [playback, setPlayback] = useState<IntroPlaybackState>(INITIAL_INTRO_PLAYBACK_STATE);

  useEffect(() => {
    const player = new TimedIntroAudioPlayer();
    playerRef.current = player;
    const unsub = player.subscribe(setPlayback);
    // Preload intro_launch.mp3 and wait for the user's "Start" click so browser autoplay never blocks it
    player.prepareCueForUserStart(LAUNCH_INTRO_CUE, () => {
      finishedRef.current();
    });
    return () => {
      unsub();
      player.release();
      playerRef.current = null;
    };
  }, []);

  const progress = getIntroProgressFraction(playback);
  const remainingSec = getIntroRemainingSeconds(playback);

  const handleStart = () => {
    playerRef.current?.startFromUserGesture();
  };

  const handleSkip = () => {
    playerRef.current?.stopImmediately(() => {
      finishedRef.current();
    });
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-between overflow-hidden bg-[#12100E] px-6 py-8 text-[#F5EFE0]">
      <FiveEraLaunchBackdrop />

      {/* Top Era Strip */}
      <div className="relative z-10 flex flex-wrap items-center justify-center gap-1.5 pt-2">
        {RANKING_PHASES_LIST.map((meta) => (
          <span
            key={meta.phase}
            className="rounded-full border border-white/15 bg-black/40 px-2.5 py-1 font-mono-counter text-[10px] font-semibold tracking-wider text-[#F5EFE0]/85 backdrop-blur-xs"
          >
            {meta.romanNumeral} · {meta.label}
          </span>
        ))}
      </div>

      {/* Center Spinning 5-Era Picture Disc & Title */}
      <div className="relative z-10 my-auto flex flex-col items-center text-center">
        <div className="relative flex items-center justify-center">
          <div className="absolute h-56 w-56 rounded-full bg-[#E2B454]/15 blur-2xl sm:h-68 sm:w-68" />
          <div
            className={`relative h-48 w-48 overflow-hidden rounded-full border-4 border-[#E2B454]/80 shadow-2xl sm:h-60 sm:w-60 ${
              playback.isPlaying ? 'animate-vinyl-spin' : 'animate-vinyl-spin-slow'
            }`}
          >
            <img
              src={assetUrl('images/img_launch_five_eras.jpg')}
              alt="Five Beatles Eras Picture Disc"
              className="h-full w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-0 rounded-full ring-1 ring-inset ring-black/40" />
            <div className="pointer-events-none absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[#E2B454] bg-[#161412]/90 shadow-md">
              <span className="font-display text-sm font-bold text-[#E2B454]">27</span>
            </div>
          </div>
        </div>

        <p className="mt-7 font-mono-counter text-xs font-semibold tracking-[0.28em] text-[#E2B454] uppercase">
          ABBEY ROAD EDITION · 1962–2027
        </p>
        <h1 className="mt-2 font-display text-5xl font-extrabold tracking-tight text-[#FAF5E8] sm:text-6xl">
          27 for 27
        </h1>
        <p className="mt-2 max-w-md text-sm font-medium text-[#D8CEBC] sm:text-base">
          Your 2027 Beatles Studio Ranker
        </p>

        {/* Prominent "Start" Button (launches the 5s "1, 2, 3, 4!" audio cleanly) OR Live Playback Bar */}
        <div className="mt-7 flex w-full max-w-sm flex-col items-center gap-3">
          {playback.isWaitingForStart ? (
            <button
              type="button"
              onClick={handleStart}
              className="inline-flex min-h-[54px] min-w-[210px] items-center justify-center gap-2.5 rounded-full border border-[#FBE6B5]/60 bg-[#E2B454] px-8 py-3.5 text-base font-extrabold tracking-wide text-[#1D1504] shadow-xl transition hover:scale-[1.02] hover:brightness-110 active:scale-[0.98] cursor-pointer"
            >
              <Play className="h-5 w-5 fill-current" />
              <span>Start</span>
            </button>
          ) : (
            <div className="w-full rounded-2xl border border-white/15 bg-black/55 px-4 py-3 backdrop-blur-md">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5 text-left">
                  <EqualizerBars active={playback.isPlaying && !playback.isSilentFallback} />
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[#FAF5E8]">
                      &ldquo;1, 2, 3, 4!&rdquo; · {LAUNCH_INTRO_CUE.songTitle}
                    </p>
                    <p className="truncate text-[11px] text-[#C2B7A3]">
                      {playback.isFadingOut
                        ? 'Fading into Studio…'
                        : LAUNCH_INTRO_CUE.editionSubtitle}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 font-mono-counter text-xs font-bold text-[#E2B454]">
                  {remainingSec}s
                </span>
              </div>
              <div className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-white/15">
                <div
                  className="h-full rounded-full bg-[#E2B454] transition-all duration-100"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Tap to Skip Button */}
      <div className="relative z-10 pb-2">
        <button
          type="button"
          onClick={handleSkip}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-white/25 bg-black/45 px-5 py-2.5 text-xs font-semibold tracking-wider text-[#FAF5E8] uppercase backdrop-blur-xs transition hover:border-[#E2B454] hover:text-[#E2B454] cursor-pointer"
        >
          <span>Tap to Skip</span>
          <FastForward className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};

interface PhaseIntroCurtainOverlayProps {
  phase: RankingPhase;
  onFinished: () => void;
}

export const PhaseIntroCurtainOverlay: React.FC<PhaseIntroCurtainOverlayProps> = ({
  phase,
  onFinished,
}) => {
  const playerRef = useRef<TimedIntroAudioPlayer | null>(null);
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;

  const [playback, setPlayback] = useState<IntroPlaybackState>(INITIAL_INTRO_PLAYBACK_STATE);

  const meta = RANKING_PHASE_META[phase];
  const cue = cueForPhase(phase);

  useEffect(() => {
    const player = new TimedIntroAudioPlayer();
    playerRef.current = player;
    const unsub = player.subscribe(setPlayback);
    player.playCue(cue, () => {
      finishedRef.current();
    });
    return () => {
      unsub();
      player.release();
      playerRef.current = null;
    };
  }, [cue]);

  const progress = getIntroProgressFraction(playback);
  const remainingSec = getIntroRemainingSeconds(playback);

  const handleUnmute = () => {
    playerRef.current?.unmuteAndPlay();
  };

  const handleSkip = () => {
    // Stop audio immediately so it NEVER overlaps with the upcoming duel screen
    playerRef.current?.stopImmediately(() => {
      finishedRef.current();
    });
  };

  return (
    <div
      style={eraCssVariables(phase)}
      className="fixed inset-0 z-50 flex flex-col items-center justify-between overflow-hidden bg-[var(--era-bg)] px-6 py-8 text-[var(--era-on-bg)]"
    >
      <EraBackdropCanvas phase={phase} />

      {/* Phase Header Badge */}
      <div className="relative z-10 flex items-center gap-2 pt-2">
        <span className="rounded-full border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/90 px-4 py-1.5 font-mono-counter text-xs font-bold tracking-[0.22em] text-[var(--era-primary)] uppercase shadow-xs">
          PHASE {meta.phaseNumber} OF 5 · {meta.yearsLabel}
        </span>
      </div>

      {/* Main Era Showcase */}
      <div className="relative z-10 my-auto flex max-w-lg flex-col items-center text-center">
        <SpinningVinylDisc
          size={126}
          isSpinning={playback.isPlaying || playback.isPreparing}
          centerLabel={meta.romanNumeral}
          era={phase}
        />

        <p className="mt-6 font-mono-counter text-xs font-bold tracking-[0.24em] text-[var(--era-muted)] uppercase">
          {meta.sideLabel}
        </p>
        <h1 className="mt-1.5 font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          {meta.label}
        </h1>
        <p className="mt-2 max-w-md text-sm font-medium text-[var(--era-muted)] sm:text-base">
          {meta.subtitle}
        </p>

        {/* Era Soundtrack Card or Tap-to-Unmute Button */}
        <div className="mt-7 w-full max-w-sm">
          {playback.autoplayBlocked ? (
            <button
              type="button"
              onClick={handleUnmute}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--era-radius-md)] bg-[var(--era-primary)] px-5 py-3 text-sm font-bold text-[var(--era-on-primary)] shadow-lg transition hover:brightness-110 cursor-pointer"
            >
              <Volume2 className="h-5 w-5" />
              <span>Tap to Unmute — {cue.songTitle}</span>
            </button>
          ) : (
            <div className="rounded-[var(--era-radius-md)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/92 p-4 shadow-md backdrop-blur-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-2.5 text-left">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--era-primary-container)] text-[var(--era-on-primary-container)]">
                    <Music2 className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[var(--era-on-bg)] sm:text-sm">
                      {cue.songTitle}
                    </p>
                    <p className="truncate text-[11px] text-[var(--era-muted)]">
                      {cue.editionSubtitle} · {cue.timestampBadge}
                    </p>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <EqualizerBars
                    active={playback.isPlaying && !playback.isSilentFallback}
                    barColor="var(--era-primary)"
                  />
                  <span className="font-mono-counter text-xs font-bold text-[var(--era-primary)]">
                    {playback.isPreparing ? '…' : `${remainingSec}s`}
                  </span>
                </div>
              </div>

              <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--era-surface-high)]">
                <div
                  className="h-full rounded-full bg-[var(--era-primary)] transition-all duration-100"
                  style={{ width: `${Math.round(progress * 100)}%` }}
                />
              </div>

              <p className="mt-2 text-left text-[11px] text-[var(--era-muted)]">
                {playback.isPreparing
                  ? 'Cueing era audio preview…'
                  : playback.isSilentFallback
                    ? 'Continuing into the studio…'
                    : playback.isFadingOut
                      ? 'Fading into your next duel…'
                      : `Playing ${cue.timestampBadge} era cue`}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Skip Button */}
      <div className="relative z-10 pb-2">
        <button
          type="button"
          onClick={handleSkip}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/90 px-5 py-2.5 text-xs font-bold tracking-wider text-[var(--era-on-bg)] uppercase shadow-sm transition hover:border-[var(--era-primary)] hover:text-[var(--era-primary)] cursor-pointer"
        >
          <span>{phase === RankingPhase.EARLY_SIXTIES ? 'Skip to First Match' : 'Skip Intro'}</span>
          <FastForward className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
