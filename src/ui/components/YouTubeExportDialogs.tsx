import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Disc3,
  ExternalLink,
  Music,
  RotateCcw,
  X,
} from 'lucide-react';
import {
  getDisplayTitleWithVersion,
  RankedSong,
  YOUTUBE_VERSION_META,
  YouTubeExportState,
  YouTubeVersionPreference,
} from '../../domain/model/beatlesModels';
import { openExternalUrl } from '../util/shareHelper';
import { SpinningVinylDisc } from './VinylVisuals';

interface YouTubeExportConfigDialogProps {
  defaultTitle: string;
  defaultDescription: string;
  top27Tracks: RankedSong[];
  onDismiss: () => void;
  onConfirmExport: (params: {
    title: string;
    description: string;
    privacyStatus: 'private' | 'unlisted' | 'public';
    perSongPreferences: Record<string, YouTubeVersionPreference>;
    defaultPreference: YouTubeVersionPreference;
  }) => void;
}

const VERSION_OPTIONS: YouTubeVersionPreference[] = [
  YouTubeVersionPreference.MOST_RECENT,
  YouTubeVersionPreference.REMASTERED,
  YouTubeVersionPreference.MONO,
];

const PRIVACY_OPTIONS: Array<{ value: 'private' | 'unlisted' | 'public'; label: string }> = [
  { value: 'private', label: 'Private' },
  { value: 'unlisted', label: 'Unlisted' },
  { value: 'public', label: 'Public' },
];

export const YouTubeExportConfigDialog: React.FC<YouTubeExportConfigDialogProps> = ({
  defaultTitle,
  defaultDescription,
  top27Tracks,
  onDismiss,
  onConfirmExport,
}) => {
  const [title, setTitle] = useState(defaultTitle);
  const [description, setDescription] = useState(defaultDescription);
  const [privacyStatus, setPrivacyStatus] = useState<'private' | 'unlisted' | 'public'>('private');
  const [defaultPreference, setDefaultPreference] = useState<YouTubeVersionPreference>(
    YouTubeVersionPreference.MOST_RECENT,
  );
  const [perSongPrefs, setPerSongPrefs] = useState<Record<string, YouTubeVersionPreference>>({});

  const applyAllVersion = (pref: YouTubeVersionPreference) => {
    setDefaultPreference(pref);
    const updated: Record<string, YouTubeVersionPreference> = {};
    for (const entry of top27Tracks) {
      updated[entry.song.id] = pref;
    }
    setPerSongPrefs(updated);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      onClick={onDismiss}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)] text-[var(--era-on-bg)] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[var(--era-outline-variant)] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-600 text-white shadow-xs">
              <Music className="h-5 w-5" />
            </div>
            <div>
              <h2 className="font-display text-xl font-bold">
                Press to YouTube Music (Audio Only)
              </h2>
              <p className="text-xs text-[var(--era-muted)]">
                Matches official YouTube Music audio art tracks — skips music videos &amp; covers
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--era-muted)] hover:bg-[var(--era-surface)] cursor-pointer"
            aria-label="Close export dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-[var(--era-muted)]">
                Playlist Title
              </label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={120}
                className="mt-1 w-full rounded-lg border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-3 py-2 text-sm text-[var(--era-on-bg)] focus:border-[var(--era-primary)] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[var(--era-muted)]">
                Privacy
              </label>
              <div className="mt-1 grid grid-cols-3 gap-1.5">
                {PRIVACY_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setPrivacyStatus(opt.value)}
                    className={`min-h-[38px] rounded-lg border text-xs font-semibold transition cursor-pointer ${
                      privacyStatus === opt.value
                        ? 'border-[var(--era-primary)] bg-[var(--era-primary)] text-[var(--era-on-primary)]'
                        : 'border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] text-[var(--era-on-bg)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--era-muted)]">
              Description
            </label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1 w-full rounded-lg border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-3 py-2 text-sm text-[var(--era-on-bg)] focus:border-[var(--era-primary)] focus:outline-none"
            />
          </div>

          {/* Bulk Default Mix Selector */}
          <div className="rounded-xl border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold text-[var(--era-on-bg)]">
                  Set Mix Edition for All 27 Songs
                </p>
                <p className="text-[11px] text-[var(--era-muted)]">
                  Override any individual track below
                </p>
              </div>
              <div className="flex gap-1.5">
                {VERSION_OPTIONS.map((pref) => (
                  <button
                    key={pref}
                    type="button"
                    onClick={() => applyAllVersion(pref)}
                    className={`min-h-[34px] rounded-lg border px-2.5 py-1 text-xs font-semibold transition cursor-pointer ${
                      defaultPreference === pref
                        ? 'border-[var(--era-primary)] bg-[var(--era-primary)] text-[var(--era-on-primary)]'
                        : 'border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)] text-[var(--era-on-bg)]'
                    }`}
                  >
                    {YOUTUBE_VERSION_META[pref].label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Per-Song Version Selector List */}
          <div>
            <p className="mb-2 text-xs font-bold tracking-[0.12em] text-[var(--era-muted)] uppercase">
              Per-Song Audio Version ({top27Tracks.length} tracks)
            </p>
            <div className="divide-y divide-[var(--era-outline-variant)]/60 rounded-xl border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)]">
              {top27Tracks.map((entry) => {
                const selected = perSongPrefs[entry.song.id] ?? defaultPreference;
                return (
                  <div
                    key={entry.song.id}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2.5"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-2.5">
                      <span className="w-6 shrink-0 font-mono-counter text-xs font-bold text-[var(--era-primary)]">
                        #{entry.rank}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-[var(--era-on-bg)] sm:text-sm">
                          {getDisplayTitleWithVersion(entry.song)}
                        </p>
                        <p className="truncate text-[11px] text-[var(--era-muted)]">
                          {entry.song.album} · {entry.song.year}
                        </p>
                      </div>
                    </div>
                    <div className="flex shrink-0 gap-1">
                      {VERSION_OPTIONS.map((pref) => (
                        <button
                          key={pref}
                          type="button"
                          onClick={() =>
                            setPerSongPrefs((prev) => ({
                              ...prev,
                              [entry.song.id]: pref,
                            }))
                          }
                          className={`min-h-[30px] rounded-md px-2 py-1 text-[11px] font-semibold transition cursor-pointer ${
                            selected === pref
                              ? 'bg-[var(--era-primary)] text-[var(--era-on-primary)]'
                              : 'bg-[var(--era-surface-lowest)] text-[var(--era-muted)] hover:text-[var(--era-on-bg)]'
                          }`}
                        >
                          {YOUTUBE_VERSION_META[pref].shortLabel}
                        </button>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2.5 border-t border-[var(--era-outline-variant)] px-5 py-3.5">
          <button
            type="button"
            onClick={onDismiss}
            className="min-h-[44px] rounded-xl border border-[var(--era-outline-variant)] px-4 py-2 text-xs font-semibold text-[var(--era-on-bg)] hover:bg-[var(--era-surface)] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() =>
              onConfirmExport({
                title,
                description,
                privacyStatus,
                perSongPreferences: perSongPrefs,
                defaultPreference,
              })
            }
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[var(--era-primary)] px-5 py-2 text-xs font-bold text-[var(--era-on-primary)] shadow-md hover:brightness-110 cursor-pointer"
          >
            <Disc3 className="h-4 w-4" />
            Create in YouTube Music
          </button>
        </div>
      </div>
    </div>
  );
};

interface YouTubeExportProgressDialogProps {
  exportState: YouTubeExportState;
  onDismiss: () => void;
  onRetry: () => void;
}

export const YouTubeExportProgressDialog: React.FC<YouTubeExportProgressDialogProps> = ({
  exportState,
  onDismiss,
  onRetry,
}) => {
  if (exportState.kind === 'idle') return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-[#4B4337] bg-[#1F1C18] p-6 text-center text-[#F5EFE0] shadow-2xl">
        {(exportState.kind === 'authorizing' ||
          exportState.kind === 'creating_playlist' ||
          exportState.kind === 'adding_tracks') && (
          <>
            <div className="mx-auto flex justify-center">
              <SpinningVinylDisc size={76} isSpinning isGoldEdition centerLabel="YT" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold">
              {exportState.kind === 'authorizing'
                ? 'Authorizing YouTube Music…'
                : exportState.kind === 'creating_playlist'
                  ? 'Creating Your 2027 Playlist…'
                  : `Pressing Track ${exportState.currentIndex} of ${exportState.total}`}
            </h3>
            {exportState.kind === 'adding_tracks' ? (
              <div className="mt-3 space-y-2">
                <p className="truncate text-sm font-semibold text-[#E2B454]">
                  {exportState.currentSongTitle}
                </p>
                <p className="text-xs text-[#C2B7A3]">
                  Matching audio-only{' '}
                  {YOUTUBE_VERSION_META[exportState.currentVersionPreference].label} edition…
                </p>
                <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    className="h-full rounded-full bg-[#E2B454] transition-all duration-300"
                    style={{
                      width: `${Math.round((exportState.currentIndex / Math.max(1, exportState.total)) * 100)}%`,
                    }}
                  />
                </div>
                <p className="font-mono-counter text-xs text-[#C2B7A3]">
                  {exportState.addedCount} added
                  {exportState.skippedTitles.length > 0
                    ? ` · ${exportState.skippedTitles.length} skipped`
                    : ''}
                </p>
              </div>
            ) : (
              <p className="mt-2 text-xs text-[#C2B7A3]">
                {exportState.kind === 'authorizing'
                  ? 'Confirm Google permission in the popup to create your private playlist.'
                  : 'Setting up your 27 for 27 playlist shell on YouTube Music.'}
              </p>
            )}
          </>
        )}

        {exportState.kind === 'success' && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/20 text-emerald-400">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="mt-4 font-display text-2xl font-bold">
              Pressed to YouTube Music!
            </h3>
            <p className="mt-2 text-sm text-[#C2B7A3]">
              Added <strong className="text-[#F5EFE0]">{exportState.addedCount}</strong> official
              audio tracks to your 2027 playlist.
            </p>
            {exportState.skippedTitles.length > 0 && (
              <div className="mt-3 rounded-xl bg-white/5 p-3 text-left text-xs text-[#C2B7A3]">
                <p className="font-semibold text-[#E2B454]">
                  Skipped ({exportState.skippedTitles.length}):
                </p>
                <p className="mt-1 line-clamp-3">{exportState.skippedTitles.join(', ')}</p>
              </div>
            )}
            <div className="mt-5 flex flex-col gap-2.5">
              <button
                type="button"
                onClick={() => openExternalUrl(exportState.playlistUrl)}
                className="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#E2B454] px-4 py-2.5 text-sm font-bold text-[#2C1D00] hover:brightness-105 cursor-pointer"
              >
                <ExternalLink className="h-4 w-4" />
                Open in YouTube Music
              </button>
              <button
                type="button"
                onClick={onDismiss}
                className="min-h-[42px] w-full rounded-xl border border-[#4B4337] px-4 py-2 text-xs font-semibold text-[#F5EFE0] hover:bg-white/5 cursor-pointer"
              >
                Done
              </button>
            </div>
          </>
        )}

        {exportState.kind === 'error' && (
          <>
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-rose-500/20 text-rose-400">
              <AlertCircle className="h-8 w-8" />
            </div>
            <h3 className="mt-4 font-display text-xl font-bold">Export Interrupted</h3>
            <p className="mt-2 text-xs leading-relaxed text-[#C2B7A3]">{exportState.message}</p>
            <div className="mt-5 flex gap-2.5">
              <button
                type="button"
                onClick={onDismiss}
                className="min-h-[44px] flex-1 rounded-xl border border-[#4B4337] px-4 py-2 text-xs font-semibold text-[#F5EFE0] hover:bg-white/5 cursor-pointer"
              >
                Close
              </button>
              {exportState.canRetry && (
                <button
                  type="button"
                  onClick={onRetry}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#E2B454] px-4 py-2 text-xs font-bold text-[#2C1D00] hover:brightness-105 cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Retry
                </button>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};
