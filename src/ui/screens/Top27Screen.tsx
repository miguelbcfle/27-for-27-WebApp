import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronUp,
  Copy,
  Disc3,
  ExternalLink,
  LogOut,
  Music,
  Pause,
  Play,
  Save,
  Share2,
  Trash2,
} from 'lucide-react';
import { SavedPlaylist27Doc } from '../../data/firebase/firestoreModels';
import {
  BeatlesSong,
  getDisplayTitleWithVersion,
  PreviewPlaybackState,
  RankedSong,
  RankingPhase,
  TrackMediaMetadata,
  YouTubeExportState,
  YouTubeVersionPreference,
} from '../../domain/model/beatlesModels';
import { PWAInstallButton } from '../components/PWAComponents';
import { AlbumCoverArtwork } from '../components/VinylVisuals';
import {
  YouTubeExportConfigDialog,
  YouTubeExportProgressDialog,
} from '../components/YouTubeExportDialogs';
import { openExternalUrl } from '../util/shareHelper';

interface Top27ScreenProps {
  rankedSongs: RankedSong[];
  activePhase: RankingPhase | null;
  completedRounds: number;
  sessionTitle: string;
  catalogSummary: string;
  playbackState: PreviewPlaybackState;
  mediaBySongId: Record<string, TrackMediaMetadata>;
  savedPlaylists: SavedPlaylist27Doc[];
  youtubeExportState: YouTubeExportState;
  latestYouTubeUrl: string | null;
  onTogglePreview: (song: BeatlesSong) => void;
  onPlayFullSong: (song: BeatlesSong) => void;
  onSaveTop27Playlist: () => void;
  onShareTop27: () => void;
  onCopyTracklist: () => void;
  onStartYouTubeExport: (params: {
    title: string;
    description: string;
    privacyStatus: 'private' | 'unlisted' | 'public';
    perSongPreferences: Record<string, YouTubeVersionPreference>;
    defaultPreference: YouTubeVersionPreference;
  }) => void;
  onDismissYouTubeExport: () => void;
  onRetryYouTubeExport: () => void;
  onDeleteSavedPlaylist: (playlistId: string) => void;
  onSignOut: () => void;
  onGoToStudio: () => void;
}

export const Top27Screen: React.FC<Top27ScreenProps> = ({
  rankedSongs,
  activePhase,
  completedRounds,
  sessionTitle,
  catalogSummary,
  playbackState,
  mediaBySongId,
  savedPlaylists,
  youtubeExportState,
  latestYouTubeUrl,
  onTogglePreview,
  onPlayFullSong,
  onSaveTop27Playlist,
  onShareTop27,
  onCopyTracklist,
  onStartYouTubeExport,
  onDismissYouTubeExport,
  onRetryYouTubeExport,
  onDeleteSavedPlaylist,
  onSignOut,
  onGoToStudio,
}) => {
  const [showAllRanked, setShowAllRanked] = useState(false);
  const [expandedSongId, setExpandedSongId] = useState<string | null>(null);
  const [showExportConfig, setShowExportConfig] = useState(false);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const top27 = rankedSongs.slice(0, 27);
  const displayed = showAllRanked ? rankedSongs : top27;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 pb-28 pt-5 sm:px-6 md:pb-12">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-mono-counter text-[10px] font-bold tracking-[0.22em] text-[var(--era-primary)] uppercase">
            2027 MASTER TRACKLIST
          </p>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--era-on-bg)] sm:text-3xl">
            Your Top 27 Beatles Playlist
          </h1>
          <p className="mt-0.5 text-xs text-[var(--era-muted)]">
            {completedRounds > 0
              ? `${completedRounds} duels completed · ${catalogSummary}`
              : 'Start dueling in the Studio to shape your definitive Top 27'}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <PWAInstallButton compact />
          <button
            type="button"
            onClick={onSignOut}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)] px-3 py-2 text-xs font-semibold text-[var(--era-on-bg)] hover:border-[var(--era-tertiary)] hover:text-[var(--era-tertiary)] cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>
      </header>

      {/* Primary Action Bar */}
      {top27.length > 0 && (
        <section className="era-transition flex flex-wrap items-center gap-2.5 rounded-[var(--era-radius-lg)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/92 p-4 shadow-xs backdrop-blur-xs">
          <button
            type="button"
            onClick={() => setShowExportConfig(true)}
            className="inline-flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-[var(--era-radius-md)] bg-[var(--era-primary)] px-4 py-2.5 text-xs font-extrabold text-[var(--era-on-primary)] shadow-sm transition hover:brightness-110 sm:flex-none sm:text-sm cursor-pointer"
          >
            <Music className="h-4 w-4" />
            Create in YouTube Music
          </button>

          {latestYouTubeUrl && (
            <button
              type="button"
              onClick={() => openExternalUrl(latestYouTubeUrl)}
              className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-[var(--era-radius-md)] border border-[var(--era-primary)] bg-[var(--era-primary-container)] px-3.5 py-2 text-xs font-bold text-[var(--era-on-primary-container)] cursor-pointer"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open YT Playlist
            </button>
          )}

          <button
            type="button"
            onClick={onShareTop27}
            className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-[var(--era-radius-md)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-3.5 py-2 text-xs font-bold text-[var(--era-on-bg)] hover:border-[var(--era-primary)] cursor-pointer"
          >
            <Share2 className="h-3.5 w-3.5" />
            Share
          </button>
          <button
            type="button"
            onClick={onCopyTracklist}
            className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-[var(--era-radius-md)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-3.5 py-2 text-xs font-bold text-[var(--era-on-bg)] hover:border-[var(--era-primary)] cursor-pointer"
          >
            <Copy className="h-3.5 w-3.5" />
            Copy
          </button>
          <button
            type="button"
            onClick={onSaveTop27Playlist}
            className="inline-flex min-h-[46px] items-center justify-center gap-1.5 rounded-[var(--era-radius-md)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-3.5 py-2 text-xs font-bold text-[var(--era-on-bg)] hover:border-[var(--era-primary)] cursor-pointer"
          >
            <Save className="h-3.5 w-3.5" />
            Save Snapshot
          </button>
        </section>
      )}

      {/* Ranked Songs List */}
      {rankedSongs.length === 0 ? (
        <div className="rounded-[var(--era-radius-lg)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)] p-8 text-center">
          <Disc3 className="mx-auto h-10 w-10 text-[var(--era-primary)]" />
          <h2 className="mt-3 font-display text-xl font-bold text-[var(--era-on-bg)]">
            Your 2027 Tracklist Awaits
          </h2>
          <p className="mt-1 text-xs text-[var(--era-muted)]">
            Start a ranking session in Studio Setup to rank the Beatles catalog head-to-head.
          </p>
          <button
            type="button"
            onClick={onGoToStudio}
            className="mt-4 min-h-[44px] rounded-[var(--era-radius-md)] bg-[var(--era-primary)] px-5 py-2 text-xs font-bold text-[var(--era-on-primary)] cursor-pointer"
          >
            Go to Studio Setup
          </button>
        </div>
      ) : (
        <section className="space-y-3">
          {/* Toggle Top 27 vs All Ranked */}
          <div className="flex items-center justify-between gap-2">
            <div className="inline-flex rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] p-1">
              <button
                type="button"
                onClick={() => setShowAllRanked(false)}
                className={`min-h-[34px] rounded px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  !showAllRanked
                    ? 'bg-[var(--era-primary)] text-[var(--era-on-primary)]'
                    : 'text-[var(--era-muted)]'
                }`}
              >
                Top 27 Master List
              </button>
              <button
                type="button"
                onClick={() => setShowAllRanked(true)}
                className={`min-h-[34px] rounded px-3 py-1 text-xs font-bold transition cursor-pointer ${
                  showAllRanked
                    ? 'bg-[var(--era-primary)] text-[var(--era-on-primary)]'
                    : 'text-[var(--era-muted)]'
                }`}
              >
                All Ranked ({rankedSongs.length})
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {displayed.map((entry) => {
              const isExpanded = expandedSongId === entry.song.id;
              const isPlaying =
                playbackState.playingSongId === entry.song.id && playbackState.isPlaying;
              const isTop3 = entry.rank <= 3;

              return (
                <div
                  key={entry.song.id}
                  className={`era-transition overflow-hidden rounded-[var(--era-radius-md)] border bg-[var(--era-surface-lowest)]/92 shadow-xs backdrop-blur-xs ${
                    isTop3
                      ? 'border-[var(--era-primary)]'
                      : 'border-[var(--era-outline-variant)]'
                  }`}
                >
                  <div className="flex items-center gap-3 p-3">
                    {/* Rank Badge */}
                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full font-mono-counter text-xs font-extrabold ${
                        entry.rank === 1
                          ? 'bg-[#D9A33A] text-[#1D1504]'
                          : isTop3
                            ? 'bg-[var(--era-primary-container)] text-[var(--era-on-primary-container)]'
                            : 'bg-[var(--era-surface-low)] text-[var(--era-muted)]'
                      }`}
                    >
                      #{entry.rank}
                    </div>

                    {/* Mini Cover */}
                    <div className="h-12 w-12 shrink-0">
                      <AlbumCoverArtwork
                        song={entry.song}
                        artworkUrl={mediaBySongId[entry.song.id]?.artworkUrl}
                        activeEra={activePhase}
                        showPlayControls={false}
                        className="!rounded-md"
                      />
                    </div>

                    {/* Title & Meta */}
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedSongId((prev) =>
                          prev === entry.song.id ? null : entry.song.id,
                        )
                      }
                      className="min-w-0 flex-1 text-left cursor-pointer"
                    >
                      <p className="truncate font-display text-sm font-bold text-[var(--era-on-bg)] sm:text-base">
                        {getDisplayTitleWithVersion(entry.song)}
                      </p>
                      <p className="truncate text-[11px] text-[var(--era-muted)]">
                        {entry.song.album} · {entry.song.year} ·{' '}
                        <span className="font-mono-counter">
                          {Math.round(entry.elo)} Elo ({entry.wins}W-{entry.losses}L)
                        </span>
                      </p>
                    </button>

                    {/* Preview Toggle + Expand */}
                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onTogglePreview(entry.song)}
                        aria-label={isPlaying ? `Pause ${entry.song.title}` : `Preview ${entry.song.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] text-[var(--era-on-bg)] hover:border-[var(--era-primary)] hover:text-[var(--era-primary)] cursor-pointer"
                      >
                        {isPlaying ? (
                          <Pause className="h-4 w-4 fill-current" />
                        ) : (
                          <Play className="ml-0.5 h-4 w-4 fill-current" />
                        )}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedSongId((prev) =>
                            prev === entry.song.id ? null : entry.song.id,
                          )
                        }
                        aria-label="Toggle studio liner notes"
                        className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--era-muted)] hover:bg-[var(--era-surface-low)] cursor-pointer"
                      >
                        {isExpanded ? (
                          <ChevronUp className="h-4 w-4" />
                        ) : (
                          <ChevronDown className="h-4 w-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Studio Liner Notes & YouTube Music Full Track Link */}
                  {isExpanded && (
                    <div className="border-t border-[var(--era-outline-variant)]/70 bg-[var(--era-surface-low)]/65 px-4 py-3">
                      <div className="flex items-center gap-1.5 text-[11px] font-bold tracking-wider text-[var(--era-primary)] uppercase">
                        <BookOpen className="h-3.5 w-3.5" />
                        Studio Liner Notes · {entry.song.era}
                      </div>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--era-on-bg)]/90 sm:text-sm">
                        {entry.song.triviaFact}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={() => onPlayFullSong(entry.song)}
                          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)] px-3 py-1.5 text-xs font-semibold text-[var(--era-on-bg)] hover:border-[var(--era-primary)] cursor-pointer"
                        >
                          <ExternalLink className="h-3.5 w-3.5" />
                          Play Full Song in YouTube Music
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Saved Cloud Playlists Archive */}
      {savedPlaylists.length > 0 && (
        <section className="era-transition rounded-[var(--era-radius-lg)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/92 p-5 shadow-xs">
          <p className="font-mono-counter text-[10px] font-bold tracking-[0.2em] text-[var(--era-primary)] uppercase">
            CLOUD PRESSINGS
          </p>
          <h2 className="mt-0.5 font-display text-lg font-bold text-[var(--era-on-bg)]">
            Saved 2027 Playlists ({savedPlaylists.length})
          </h2>
          <div className="mt-3 space-y-2.5">
            {savedPlaylists.map((pl) => {
              const isConfirming = confirmDeleteId === pl.id;
              return (
                <div
                  key={pl.id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)]/65 p-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-[var(--era-on-bg)]">{pl.title}</p>
                    <p className="text-xs text-[var(--era-muted)]">
                      {pl.tracks.length} tracks · {pl.totalRounds} duels · {pl.catalogSummary}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    {pl.youtubeMusicUrl && (
                      <button
                        type="button"
                        onClick={() => openExternalUrl(pl.youtubeMusicUrl!)}
                        className="inline-flex min-h-[36px] items-center gap-1 rounded-md bg-[var(--era-primary)] px-3 py-1 text-xs font-bold text-[var(--era-on-primary)] cursor-pointer"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        YouTube Music
                      </button>
                    )}
                    {isConfirming ? (
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmDeleteId(null);
                          onDeleteSavedPlaylist(pl.id);
                        }}
                        className="min-h-[36px] rounded-md bg-rose-700 px-2.5 py-1 text-xs font-bold text-white cursor-pointer"
                      >
                        Delete?
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(pl.id)}
                        aria-label={`Delete ${pl.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-md border border-[var(--era-outline-variant)] text-[var(--era-muted)] hover:border-rose-700 hover:text-rose-700 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* YouTube Export Config Modal */}
      {showExportConfig && top27.length > 0 && (
        <YouTubeExportConfigDialog
          defaultTitle={`${sessionTitle || 'My 2027 Beatles Playlist'} (27 for 27)`}
          defaultDescription={`My Top 27 Beatles songs for 2027, ranked head-to-head across ${completedRounds} duels (${catalogSummary}).`}
          top27Tracks={top27}
          onDismiss={() => setShowExportConfig(false)}
          onConfirmExport={(params) => {
            setShowExportConfig(false);
            onStartYouTubeExport(params);
          }}
        />
      )}

      {/* YouTube Export Progress Modal */}
      <YouTubeExportProgressDialog
        exportState={youtubeExportState}
        onDismiss={onDismissYouTubeExport}
        onRetry={onRetryYouTubeExport}
      />
    </div>
  );
};
