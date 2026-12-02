import React from 'react';
import {
  CheckCircle2,
  Heart,
  Save,
  Share2,
  Sparkles,
  ThumbsDown,
  Undo2,
} from 'lucide-react';
import {
  BeatlesSong,
  DuelOutcome,
  getDisplayTitleWithVersion,
  MatchWinnerRevealState,
  PreviewPlaybackState,
  RANKING_PHASE_META,
  RANKING_PHASES_LIST,
  RankedSong,
  RankingPhase,
  SongVoteMovement,
  TrackMediaMetadata,
} from '../../domain/model/beatlesModels';
import {
  LiveRankingPulseCard,
  MatchWinnerRevealOverlay,
} from '../components/MatchRevealAndLiveMovement';
import { AlbumCoverArtwork } from '../components/VinylVisuals';

interface DuelArenaScreenProps {
  hasActiveSession: boolean;
  leftSong: BeatlesSong | null;
  rightSong: BeatlesSong | null;
  completedRounds: number;
  targetRounds: number;
  ratedSongsCount: number;
  totalCatalogCount: number;
  confidencePercent: number;
  currentPhase: RankingPhase;
  phaseTransitionBanner: RankingPhase | null;
  canUndo: boolean;
  isSaving: boolean;
  playbackState: PreviewPlaybackState;
  mediaBySongId: Record<string, TrackMediaMetadata>;
  lastMovements: SongVoteMovement[];
  top3Leaders: RankedSong[];
  winnerReveal: MatchWinnerRevealState | null;
  onVote: (outcome: DuelOutcome) => void;
  onUndo: () => void;
  onSaveCloud: () => void;
  onShareActiveMatchup: () => void;
  onTogglePreview: (song: BeatlesSong) => void;
  onFinishEarlyOrFinale: () => void;
  onNextMatchFromReveal: () => void;
  onPlayFullSong: (song: BeatlesSong) => void;
  onShareWinnerReveal: (reveal: MatchWinnerRevealState) => void;
  onGoToStudio: () => void;
}

export const DuelArenaScreen: React.FC<DuelArenaScreenProps> = ({
  hasActiveSession,
  leftSong,
  rightSong,
  completedRounds,
  targetRounds,
  ratedSongsCount,
  totalCatalogCount,
  confidencePercent,
  currentPhase,
  phaseTransitionBanner,
  canUndo,
  isSaving,
  playbackState,
  mediaBySongId,
  lastMovements,
  top3Leaders,
  winnerReveal,
  onVote,
  onUndo,
  onSaveCloud,
  onShareActiveMatchup,
  onTogglePreview,
  onFinishEarlyOrFinale,
  onNextMatchFromReveal,
  onPlayFullSong,
  onShareWinnerReveal,
  onGoToStudio,
}) => {
  if (!hasActiveSession || !leftSong || !rightSong) {
    return (
      <div className="mx-auto flex min-h-[70vh] max-w-lg flex-col items-center justify-center px-6 text-center">
        <h2 className="font-display text-2xl font-bold text-[var(--era-on-bg)]">
          No Active Studio Duel
        </h2>
        <p className="mt-2 text-sm text-[var(--era-muted)]">
          Configure your Beatles catalog in the Studio tab to spin up your 2027 ranking bracket.
        </p>
        <button
          type="button"
          onClick={onGoToStudio}
          className="mt-5 min-h-[46px] rounded-[var(--era-radius-md)] bg-[var(--era-primary)] px-6 py-2.5 text-sm font-bold text-[var(--era-on-primary)] cursor-pointer"
        >
          Open Studio Setup
        </button>
      </div>
    );
  }

  const phaseMeta = RANKING_PHASE_META[currentPhase];
  const remaining = Math.max(0, targetRounds - completedRounds);
  const progressPct = Math.min(100, Math.round((completedRounds / Math.max(1, targetRounds)) * 100));

  const renderSongColumn = (song: BeatlesSong, side: 'left' | 'right') => {
    const media = mediaBySongId[song.id];
    const outcome = side === 'left' ? DuelOutcome.LEFT_WINS : DuelOutcome.RIGHT_WINS;

    return (
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Song Title & Album cleanly ABOVE the album cover */}
        <div className="mb-2.5 flex min-h-[60px] flex-col justify-end text-center sm:min-h-[68px]">
          <h2 className="line-clamp-2 font-display text-base font-extrabold leading-tight text-[var(--era-on-bg)] sm:text-xl">
            {getDisplayTitleWithVersion(song)}
          </h2>
          <p className="mt-0.5 truncate text-[11px] font-medium text-[var(--era-muted)] sm:text-xs">
            {song.album} ({song.year})
          </p>
        </div>

        {/* Album Cover with 25s iTunes Preview Play Button */}
        <AlbumCoverArtwork
          song={song}
          artworkUrl={media?.artworkUrl}
          activeEra={currentPhase}
          playbackState={playbackState}
          onTogglePreview={() => onTogglePreview(song)}
        />

        {/* Pick Button */}
        <button
          type="button"
          onClick={() => onVote(outcome)}
          className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-1.5 rounded-[var(--era-radius-md)] bg-[var(--era-primary)] px-3 py-2.5 text-xs font-extrabold text-[var(--era-on-primary)] shadow-sm transition hover:brightness-110 active:scale-[0.98] sm:text-sm cursor-pointer"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span className="truncate">Pick This Song</span>
        </button>
      </div>
    );
  };

  return (
    <div className="mx-auto w-full max-w-4xl space-y-4 px-4 pb-28 pt-4 sm:px-6 md:pb-12">
      {/* Tape-Counter Header */}
      <header className="era-transition rounded-[var(--era-radius-md)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/92 p-3.5 shadow-xs backdrop-blur-xs sm:p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <p className="font-mono-counter text-[10px] font-bold tracking-[0.18em] text-[var(--era-primary)] uppercase">
              {phaseMeta.sideLabel} · {phaseMeta.label} ({phaseMeta.yearsLabel})
            </p>
            <p className="mt-0.5 font-mono-counter text-xs font-bold text-[var(--era-on-bg)] sm:text-sm">
              {completedRounds} done · {remaining} left
            </p>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={!canUndo}
              onClick={onUndo}
              title="Undo last vote"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-2.5 py-1.5 text-xs font-semibold text-[var(--era-on-bg)] transition hover:border-[var(--era-primary)] disabled:opacity-40 cursor-pointer"
            >
              <Undo2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Undo</span>
            </button>
            <button
              type="button"
              onClick={onShareActiveMatchup}
              title="Share this duel"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-2.5 py-1.5 text-xs font-semibold text-[var(--era-on-bg)] transition hover:border-[var(--era-primary)] cursor-pointer"
            >
              <Share2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Share</span>
            </button>
            <button
              type="button"
              disabled={isSaving}
              onClick={onSaveCloud}
              title="Save progress to Firestore"
              className="inline-flex min-h-[38px] items-center gap-1 rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-2.5 py-1.5 text-xs font-semibold text-[var(--era-on-bg)] transition hover:border-[var(--era-primary)] disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              <span>{isSaving ? 'Saving…' : 'Save'}</span>
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-[var(--era-surface-high)]">
          <div
            className="h-full rounded-full bg-[var(--era-primary)] transition-all duration-300"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {/* 5-Phase Era Journey Strip */}
        <div className="mt-2.5 grid grid-cols-5 gap-1">
          {RANKING_PHASES_LIST.map((p) => {
            const isActive = p.phase === currentPhase;
            const isPast = p.phaseNumber < phaseMeta.phaseNumber;
            return (
              <div
                key={p.phase}
                className={`rounded px-1.5 py-1 text-center font-mono-counter text-[10px] font-bold transition ${
                  isActive
                    ? 'bg-[var(--era-primary)] text-[var(--era-on-primary)]'
                    : isPast
                      ? 'bg-[var(--era-primary-container)] text-[var(--era-on-primary-container)]'
                      : 'bg-[var(--era-surface-low)] text-[var(--era-muted)]'
                }`}
              >
                <span className="sm:hidden">{p.romanNumeral}</span>
                <span className="hidden sm:inline">
                  {p.romanNumeral} · {p.label}
                </span>
              </div>
            );
          })}
        </div>

        {/* Rated Coverage & Confidence */}
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[var(--era-muted)]">
          <span>
            Rated <strong className="font-mono-counter text-[var(--era-on-bg)]">{ratedSongsCount}</strong> /{' '}
            <span className="font-mono-counter">{totalCatalogCount}</span> songs
          </span>
          <span>
            Top 27 Confidence:{' '}
            <strong className="font-mono-counter text-[var(--era-primary)]">
              {confidencePercent}%
            </strong>
          </span>
        </div>
      </header>

      {/* Era Transition Banner */}
      {phaseTransitionBanner && (
        <div className="animate-fade-in-up rounded-[var(--era-radius-md)] border border-[var(--era-primary)] bg-[var(--era-primary-container)] px-4 py-2.5 text-center text-xs font-bold text-[var(--era-on-primary-container)]">
          Entered {RANKING_PHASE_META[phaseTransitionBanner].sideLabel}:{' '}
          {RANKING_PHASE_META[phaseTransitionBanner].label} —{' '}
          {RANKING_PHASE_META[phaseTransitionBanner].subtitle}
        </div>
      )}

      {/* Playback Error Hint */}
      {playbackState.errorMessage && (
        <div className="rounded-[var(--era-radius-sm)] border border-[var(--era-tertiary)]/40 bg-[var(--era-tertiary-container)] px-3.5 py-2 text-xs font-medium text-[var(--era-on-tertiary-container)]">
          {playbackState.errorMessage}
        </div>
      )}

      {/* Side-by-Side Album Duel Stage with Centered VS Medallion */}
      <section className="era-transition relative rounded-[var(--era-radius-lg)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/92 p-4 shadow-sm backdrop-blur-xs sm:p-6">
        <div className="relative flex items-stretch gap-3 sm:gap-7">
          {renderSongColumn(leftSong, 'left')}

          {/* Centered VS Medallion */}
          <div className="pointer-events-none absolute left-1/2 top-[54%] z-20 flex h-10 w-10 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border-2 border-[var(--era-primary)] bg-[var(--era-surface-lowest)] font-display text-xs font-black tracking-wider text-[var(--era-primary)] shadow-md sm:h-12 sm:w-12 sm:text-sm">
            VS
          </div>

          {renderSongColumn(rightSong, 'right')}
        </div>

        {/* Love Both!!! and Mehh Buttons */}
        <div className="mt-4 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={() => onVote(DuelOutcome.LOVE_BOTH)}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[var(--era-radius-md)] border border-[var(--era-secondary)] bg-[var(--era-secondary-container)] px-3 py-2.5 text-xs font-extrabold text-[var(--era-on-secondary-container)] transition hover:brightness-95 active:scale-[0.98] sm:text-sm cursor-pointer"
          >
            <Heart className="h-4 w-4 fill-current" />
            Love Both!!!
          </button>
          <button
            type="button"
            onClick={() => onVote(DuelOutcome.MEHH)}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[var(--era-radius-md)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-3 py-2.5 text-xs font-bold text-[var(--era-muted)] transition hover:border-[var(--era-tertiary)] hover:text-[var(--era-tertiary)] active:scale-[0.98] sm:text-sm cursor-pointer"
          >
            <ThumbsDown className="h-4 w-4" />
            Mehh
          </button>
        </div>

        {/* Target Completed Finale CTA */}
        {completedRounds >= targetRounds && (
          <button
            type="button"
            onClick={onFinishEarlyOrFinale}
            className="mt-4 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--era-radius-md)] bg-[var(--era-tertiary)] px-5 py-3 text-sm font-extrabold text-[var(--era-on-tertiary)] shadow-md transition hover:brightness-110 cursor-pointer"
          >
            <Sparkles className="h-4 w-4" />
            Target Reached! Open 2027 Finale &amp; Top 27
          </button>
        )}
      </section>

      {/* Live Ranking Movement Card */}
      <LiveRankingPulseCard lastMovements={lastMovements} top3Leaders={top3Leaders} />

      {/* Animated Match Winner Reveal Overlay */}
      {winnerReveal && (
        <MatchWinnerRevealOverlay
          reveal={winnerReveal}
          activeEra={currentPhase}
          mediaBySongId={mediaBySongId}
          onNextMatch={onNextMatchFromReveal}
          onPlayFullSong={onPlayFullSong}
          onSharePick={onShareWinnerReveal}
        />
      )}
    </div>
  );
};
