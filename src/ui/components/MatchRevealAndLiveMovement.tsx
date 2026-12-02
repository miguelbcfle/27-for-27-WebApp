import React from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  ExternalLink,
  Heart,
  Minus,
  Share2,
  Sparkles,
  ThumbsDown,
  Trophy,
} from 'lucide-react';
import {
  BeatlesSong,
  DuelOutcome,
  getDisplayTitleWithVersion,
  getEloDelta,
  getRankDelta,
  getRevealLoserMovement,
  getRevealRemainingRounds,
  getRevealWinnerMovement,
  isMutualRevealOutcome,
  MatchWinnerRevealState,
  RankedSong,
  RankingPhase,
  SongVoteMovement,
  TrackMediaMetadata,
} from '../../domain/model/beatlesModels';
import { AlbumCoverArtwork } from './VinylVisuals';

interface RankDeltaBadgeProps {
  movement: SongVoteMovement;
}

export const RankDeltaBadge: React.FC<RankDeltaBadgeProps> = ({ movement }) => {
  const rankDelta = getRankDelta(movement);
  const eloDelta = getEloDelta(movement);
  const eloSign = eloDelta >= 0 ? '+' : '';

  if (rankDelta > 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-emerald-700/15 px-2 py-0.5 font-mono-counter text-[11px] font-bold text-emerald-800">
        <ArrowUp className="h-3 w-3" />+{rankDelta} (#{movement.newRank}) · {eloSign}
        {eloDelta.toFixed(1)}
      </span>
    );
  }
  if (rankDelta < 0) {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-rose-700/15 px-2 py-0.5 font-mono-counter text-[11px] font-bold text-rose-800">
        <ArrowDown className="h-3 w-3" />
        {rankDelta} (#{movement.newRank}) · {eloSign}
        {eloDelta.toFixed(1)}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-[var(--era-surface-high)] px-2 py-0.5 font-mono-counter text-[11px] font-semibold text-[var(--era-muted)]">
      <Minus className="h-3 w-3" />
      Held #{movement.newRank} · {eloSign}
      {eloDelta.toFixed(1)}
    </span>
  );
};

interface LiveRankingPulseCardProps {
  lastMovements: SongVoteMovement[];
  top3Leaders: RankedSong[];
}

export const LiveRankingPulseCard: React.FC<LiveRankingPulseCardProps> = ({
  lastMovements,
  top3Leaders,
}) => {
  if (lastMovements.length === 0 && top3Leaders.length === 0) return null;

  return (
    <div className="era-transition rounded-[var(--era-radius-md)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/90 p-4 shadow-xs backdrop-blur-xs">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold tracking-[0.14em] text-[var(--era-muted)] uppercase">
          Live Ranking Movement
        </h3>
        <span className="font-mono-counter text-[11px] text-[var(--era-muted)]">
          Real-time Elo
        </span>
      </div>

      {lastMovements.length > 0 && (
        <div className="mt-3 space-y-2 border-b border-[var(--era-outline-variant)]/70 pb-3">
          {lastMovements.map((m) => (
            <div
              key={m.song.id}
              className="flex flex-wrap items-center justify-between gap-2 text-xs"
            >
              <span className="truncate font-semibold text-[var(--era-on-bg)]">
                {getDisplayTitleWithVersion(m.song)}
              </span>
              <RankDeltaBadge movement={m} />
            </div>
          ))}
        </div>
      )}

      {top3Leaders.length > 0 && (
        <div className="mt-3">
          <p className="mb-2 text-[11px] font-semibold text-[var(--era-muted)]">
            Current Top 3 Leaders
          </p>
          <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-3">
            {top3Leaders.map((entry) => (
              <div
                key={entry.song.id}
                className="flex items-center gap-2 rounded-[var(--era-radius-sm)] bg-[var(--era-surface-low)] px-2.5 py-1.5"
              >
                <span className="font-mono-counter text-xs font-bold text-[var(--era-primary)]">
                  #{entry.rank}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[var(--era-on-bg)]">
                    {entry.song.title}
                  </p>
                  <p className="font-mono-counter text-[10px] text-[var(--era-muted)]">
                    {Math.round(entry.elo)} Elo
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

interface MatchWinnerRevealOverlayProps {
  reveal: MatchWinnerRevealState;
  activeEra: RankingPhase;
  mediaBySongId: Record<string, TrackMediaMetadata>;
  onNextMatch: () => void;
  onPlayFullSong: (song: BeatlesSong) => void;
  onSharePick: (reveal: MatchWinnerRevealState) => void;
}

export const MatchWinnerRevealOverlay: React.FC<MatchWinnerRevealOverlayProps> = ({
  reveal,
  activeEra,
  mediaBySongId,
  onNextMatch,
  onPlayFullSong,
  onSharePick,
}) => {
  const isMutual = isMutualRevealOutcome(reveal);
  const isLoveBoth = reveal.outcome === DuelOutcome.LOVE_BOTH;
  const remaining = getRevealRemainingRounds(reveal);
  const winnerMovement = getRevealWinnerMovement(reveal);
  const loserMovement = getRevealLoserMovement(reveal);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="animate-fade-in-up max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-[var(--era-radius-lg)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)] p-5 text-[var(--era-on-bg)] shadow-2xl sm:p-6">
        {/* Outcome Header */}
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[var(--era-primary-container)] px-3 py-1 text-xs font-bold text-[var(--era-on-primary-container)]">
            {isMutual ? (
              isLoveBoth ? (
                <>
                  <Heart className="h-3.5 w-3.5 fill-current" />
                  Love Both!!! — Double Climb
                </>
              ) : (
                <>
                  <ThumbsDown className="h-3.5 w-3.5" />
                  Mehh — Both Dropped
                </>
              )
            ) : (
              <>
                <Trophy className="h-3.5 w-3.5" />
                Match Winner · #{reveal.winnerEstimatedRank}
              </>
            )}
          </span>
          <span className="font-mono-counter text-xs text-[var(--era-muted)]">
            {reveal.completedRounds} / {reveal.targetRounds}
          </span>
        </div>

        {/* Cover Showcase: Equal Side-by-Side for Ties, Hero for Decisive Winner */}
        {isMutual ? (
          <div className="mt-4 grid grid-cols-2 gap-3">
            {[reveal.leftMovement, reveal.rightMovement].map((mov) => (
              <div key={mov.song.id} className="flex flex-col items-center text-center">
                <div className="w-full max-w-[150px]">
                  <AlbumCoverArtwork
                    song={mov.song}
                    artworkUrl={mediaBySongId[mov.song.id]?.artworkUrl}
                    activeEra={activeEra}
                    showPlayControls={false}
                  />
                </div>
                <p className="mt-2 line-clamp-2 font-display text-sm font-bold leading-snug">
                  {getDisplayTitleWithVersion(mov.song)}
                </p>
                <p className="text-[11px] text-[var(--era-muted)]">
                  {mov.song.album} ({mov.song.year})
                </p>
                <div className="mt-1.5">
                  <RankDeltaBadge movement={mov} />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 flex flex-col items-center text-center sm:flex-row sm:items-start sm:gap-5 sm:text-left">
            <div className="w-36 shrink-0 sm:w-40">
              <AlbumCoverArtwork
                song={reveal.winnerSong}
                artworkUrl={mediaBySongId[reveal.winnerSong.id]?.artworkUrl}
                activeEra={activeEra}
                showPlayControls={false}
              />
            </div>
            <div className="mt-3 min-w-0 flex-1 sm:mt-0">
              <h2 className="font-display text-2xl font-bold leading-tight">
                {getDisplayTitleWithVersion(reveal.winnerSong)}
              </h2>
              <p className="mt-1 text-xs font-medium text-[var(--era-muted)]">
                {reveal.winnerSong.album} · {reveal.winnerSong.year} · {reveal.winnerSong.era}
              </p>
              <div className="mt-3 space-y-1.5">
                <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                  <span className="text-[11px] font-semibold text-[var(--era-on-bg)]">
                    Winner:
                  </span>
                  <RankDeltaBadge movement={winnerMovement} />
                </div>
                <div className="flex flex-wrap items-center justify-center gap-1.5 sm:justify-start">
                  <span className="text-[11px] font-medium text-[var(--era-muted)]">
                    {reveal.loserSong.title}:
                  </span>
                  <RankDeltaBadge movement={loserMovement} />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Studio Liner Notes / Trivia */}
        {isMutual ? (
          <div className="mt-4 space-y-2.5">
            {[reveal.leftMovement.song, reveal.rightMovement.song].map((song) => (
              <div
                key={song.id}
                className="rounded-[var(--era-radius-md)] border border-[var(--era-outline-variant)]/80 bg-[var(--era-surface-low)] p-3.5"
              >
                <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[var(--era-primary)] uppercase">
                  <BookOpen className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Studio Liner Notes · {song.title}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-[var(--era-on-bg)]/90 sm:text-sm">
                  {song.triviaFact}
                </p>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-[var(--era-radius-md)] border border-[var(--era-outline-variant)]/80 bg-[var(--era-surface-low)] p-3.5">
            <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-[0.12em] text-[var(--era-primary)] uppercase">
              <BookOpen className="h-3.5 w-3.5" />
              Studio Liner Notes
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-[var(--era-on-bg)]/90 sm:text-sm">
              {reveal.winnerSong.triviaFact}
            </p>
          </div>
        )}

        {/* Progress meta */}
        <div className="mt-3 flex items-center justify-between text-xs text-[var(--era-muted)]">
          <span>
            {reveal.ratedSongsCount} of {reveal.totalCatalogCount} songs rated
          </span>
          <span className="font-mono-counter">
            {remaining === 0 ? 'Top 27 Ready!' : `${remaining} matches left`}
          </span>
        </div>

        {/* Actions */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          {isMutual ? (
            <>
              <button
                type="button"
                onClick={() => onPlayFullSong(reveal.leftMovement.song)}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-2.5 py-2 text-xs font-semibold text-[var(--era-on-bg)] transition hover:border-[var(--era-primary)] cursor-pointer"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Play {reveal.leftMovement.song.title}</span>
              </button>
              <button
                type="button"
                onClick={() => onPlayFullSong(reveal.rightMovement.song)}
                className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-2.5 py-2 text-xs font-semibold text-[var(--era-on-bg)] transition hover:border-[var(--era-primary)] cursor-pointer"
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">Play {reveal.rightMovement.song.title}</span>
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={() => onPlayFullSong(reveal.winnerSong)}
              className="inline-flex min-h-[42px] flex-1 items-center justify-center gap-1.5 rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-3 py-2 text-xs font-semibold text-[var(--era-on-bg)] transition hover:border-[var(--era-primary)] cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Play Full Song
            </button>
          )}
          <button
            type="button"
            onClick={() => onSharePick(reveal)}
            className="inline-flex min-h-[42px] items-center justify-center gap-1.5 rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-3.5 py-2 text-xs font-semibold text-[var(--era-on-bg)] transition hover:border-[var(--era-primary)] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share Pick
          </button>
        </div>

        <button
          type="button"
          onClick={onNextMatch}
          className="mt-3 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-[var(--era-radius-md)] bg-[var(--era-primary)] px-5 py-3 text-sm font-bold text-[var(--era-on-primary)] shadow-md transition hover:brightness-110 active:scale-[0.99] cursor-pointer"
        >
          {reveal.isFinalRoundJustCompleted ? (
            <>
              <Sparkles className="h-4 w-4" />
              Reveal My 2027 Top 27 Finale
            </>
          ) : (
            <>
              Next Match
              <ArrowRight className="h-4 w-4" />
            </>
          )}
        </button>
      </div>
    </div>
  );
};
