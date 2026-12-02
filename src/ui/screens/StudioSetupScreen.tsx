import React, { useState } from 'react';
import {
  Check,
  Clock,
  Disc3,
  Layers,
  LogOut,
  Play,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { RankingSessionDoc } from '../../data/firebase/firestoreModels';
import {
  beatlesCatalogRepository,
  CatalogSelectionConfig,
  hasAnyPostBreakup,
} from '../../domain/catalog/beatlesCatalogRepository';
import {
  RANKING_PHASES_LIST,
  RankingPhase,
  SessionStatus,
} from '../../domain/model/beatlesModels';
import { eloMatchmakerEngine } from '../../domain/ranking/eloMatchmakerEngine';
import { PWAInstallButton } from '../components/PWAComponents';
import { SpinningVinylDisc } from '../components/VinylVisuals';

interface StudioSetupScreenProps {
  userName: string;
  config: CatalogSelectionConfig;
  activeSessionId: string | null;
  activeSessionTitle: string;
  activeCompletedRounds: number;
  activeTargetRounds: number;
  activePhase: RankingPhase | null;
  savedSessions: RankingSessionDoc[];
  isLoadingSessions: boolean;
  onUpdateConfig: (next: CatalogSelectionConfig) => void;
  onStartNewSession: () => void;
  onResumeActiveSession: () => void;
  onResumeSavedSession: (session: RankingSessionDoc) => void;
  onDeleteSession: (sessionId: string) => void;
  onSignOut: () => void;
}

interface ToggleRowProps {
  title: string;
  subtitle: string;
  checked: boolean;
  disabled?: boolean;
  badge?: string;
  onChange: (checked: boolean) => void;
}

const CatalogToggleRow: React.FC<ToggleRowProps> = ({
  title,
  subtitle,
  checked,
  disabled = false,
  badge,
  onChange,
}) => (
  <button
    type="button"
    disabled={disabled}
    onClick={() => !disabled && onChange(!checked)}
    className={`flex min-h-[54px] w-full items-center justify-between gap-3 rounded-[var(--era-radius-sm)] border px-3.5 py-2.5 text-left transition ${
      checked
        ? 'border-[var(--era-primary)] bg-[var(--era-primary-container)]/45'
        : 'border-[var(--era-outline-variant)] bg-[var(--era-surface-low)]/60'
    } ${disabled ? 'cursor-default opacity-90' : 'hover:border-[var(--era-primary)] cursor-pointer'}`}
  >
    <div className="min-w-0 flex-1">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-bold text-[var(--era-on-bg)]">{title}</span>
        {badge && (
          <span className="rounded bg-[var(--era-surface-high)] px-1.5 py-0.5 font-mono-counter text-[10px] font-semibold text-[var(--era-muted)]">
            {badge}
          </span>
        )}
      </div>
      <p className="mt-0.5 text-xs text-[var(--era-muted)]">{subtitle}</p>
    </div>
    <span
      role="switch"
      aria-checked={checked}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors ${
        checked ? 'bg-[var(--era-primary)]' : 'bg-[var(--era-outline-variant)]'
      }`}
    >
      <span
        className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
          checked ? 'translate-x-6' : 'translate-x-1'
        }`}
      />
    </span>
  </button>
);

export const StudioSetupScreen: React.FC<StudioSetupScreenProps> = ({
  userName,
  config,
  activeSessionId,
  activeSessionTitle,
  activeCompletedRounds,
  activeTargetRounds,
  activePhase,
  savedSessions,
  isLoadingSessions,
  onUpdateConfig,
  onStartNewSession,
  onResumeActiveSession,
  onResumeSavedSession,
  onDeleteSession,
  onSignOut,
}) => {
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const eligibleSongs = beatlesCatalogRepository.getEligibleSongs(config);
  const eligibleCount = eligibleSongs.length;
  const targetRounds = eloMatchmakerEngine.calculateTargetRounds(eligibleCount);
  const altCount = beatlesCatalogRepository.countAlternateVersions(config);
  const postBreakupEnabled = hasAnyPostBreakup(config);

  const setAllPostBreakup = (enabled: boolean) => {
    onUpdateConfig({
      ...config,
      includeAnthology: enabled,
      includeLove: enabled,
      includeLiveAtBbc: enabled,
      allowDuplicates: enabled ? config.allowDuplicates : false,
    });
  };

  return (
    <div className="mx-auto w-full max-w-5xl space-y-6 px-4 pb-28 pt-5 sm:px-6 md:pb-12">
      {/* Studio Masthead */}
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3.5">
          <SpinningVinylDisc size={52} isSpinning={false} centerLabel="27" era={activePhase} />
          <div>
            <p className="font-mono-counter text-[10px] font-bold tracking-[0.22em] text-[var(--era-primary)] uppercase">
              ABBEY ROAD RANKING STUDIO
            </p>
            <h1 className="font-display text-2xl font-extrabold tracking-tight text-[var(--era-on-bg)] sm:text-3xl">
              27 for 27
            </h1>
            <p className="text-xs text-[var(--era-muted)]">Welcome back, {userName}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <PWAInstallButton />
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

      {/* Active Session Resume Banner */}
      {activeSessionId && (
        <section className="era-transition rounded-[var(--era-radius-lg)] border-2 border-[var(--era-primary)] bg-[var(--era-surface-lowest)]/95 p-5 shadow-md">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="min-w-0 flex-1">
              <span className="inline-flex items-center gap-1.5 font-mono-counter text-[11px] font-bold tracking-wider text-[var(--era-primary)] uppercase">
                <Disc3 className="h-3.5 w-3.5 animate-spin" />
                Active Session on the Turntable
              </span>
              <h2 className="mt-1 truncate font-display text-xl font-bold text-[var(--era-on-bg)]">
                {activeSessionTitle}
              </h2>
              <p className="mt-0.5 font-mono-counter text-xs text-[var(--era-muted)]">
                {activeCompletedRounds} of {activeTargetRounds} matches completed
              </p>
            </div>
            <button
              type="button"
              onClick={onResumeActiveSession}
              className="inline-flex min-h-[46px] items-center gap-2 rounded-[var(--era-radius-md)] bg-[var(--era-primary)] px-5 py-2.5 text-sm font-bold text-[var(--era-on-primary)] shadow-sm transition hover:brightness-110 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-current" />
              Resume Duel
            </button>
          </div>
        </section>
      )}

      {/* Two-column responsive studio grid on desktop */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Catalog Configurator (Left / Primary Column) */}
        <section className="era-transition space-y-4 rounded-[var(--era-radius-lg)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/92 p-5 shadow-xs backdrop-blur-xs lg:col-span-7">
          <div>
            <p className="font-mono-counter text-[10px] font-bold tracking-[0.2em] text-[var(--era-primary)] uppercase">
              CATALOG PRESSING
            </p>
            <h2 className="mt-0.5 font-display text-xl font-bold text-[var(--era-on-bg)]">
              Build Your 2027 Beatles Pool
            </h2>
          </div>

          <div className="space-y-2.5">
            <CatalogToggleRow
              title="13 Canonical Studio Albums (1962–1970)"
              subtitle="Please Please Me through Let It Be — always included"
              badge="184 tracks"
              checked
              disabled
              onChange={() => {}}
            />
            <CatalogToggleRow
              title="Past Masters (Non-Album Singles & B-Sides)"
              subtitle="Hey Jude, Strawberry Fields Forever, Penny Lane, Don't Let Me Down, Revolution…"
              badge="29 tracks"
              checked={config.includePastMasters}
              onChange={(checked) => onUpdateConfig({ ...config, includePastMasters: checked })}
            />
          </div>

          {/* Post-Breakup Releases Header */}
          <div className="pt-2">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold tracking-[0.12em] text-[var(--era-muted)] uppercase">
                Post-Breakup &amp; Archive Releases
              </span>
              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setAllPostBreakup(true)}
                  className="rounded-md border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-2.5 py-1 text-[11px] font-semibold text-[var(--era-on-bg)] hover:border-[var(--era-primary)] cursor-pointer"
                >
                  Include All
                </button>
                <button
                  type="button"
                  onClick={() => setAllPostBreakup(false)}
                  className="rounded-md border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] px-2.5 py-1 text-[11px] font-semibold text-[var(--era-muted)] hover:text-[var(--era-on-bg)] cursor-pointer"
                >
                  Clear
                </button>
              </div>
            </div>

            <div className="space-y-2.5">
              <CatalogToggleRow
                title="Anthology (Vol. 1–3 & Reunion Singles)"
                subtitle="Free as a Bird, Real Love, Now and Then, Esher demos & studio outtakes"
                badge="43 tracks"
                checked={config.includeAnthology}
                onChange={(checked) => onUpdateConfig({ ...config, includeAnthology: checked })}
              />
              <CatalogToggleRow
                title="Love (2006 Cirque du Soleil Mashups)"
                subtitle="George & Giles Martin's iconic studio mashups and orchestral blends"
                badge="26 tracks"
                checked={config.includeLove}
                onChange={(checked) => onUpdateConfig({ ...config, includeLove: checked })}
              />
              <CatalogToggleRow
                title="Live at the BBC (Vol. 1 & 2)"
                subtitle="Exclusive BBC radio covers and studio rockers never released on 60s LPs"
                badge="37 tracks"
                checked={config.includeLiveAtBbc}
                onChange={(checked) => onUpdateConfig({ ...config, includeLiveAtBbc: checked })}
              />
            </div>
          </div>

          {/* Duplicate / Alternate Versions Toggle */}
          <div className="pt-1">
            <CatalogToggleRow
              title="Include Duplicate Songs & Alternate Takes"
              subtitle={
                postBreakupEnabled
                  ? config.allowDuplicates
                    ? `Including ${altCount} alternate takes, demos, Love remixes & BBC versions alongside studio originals`
                    : `Deduplicated — keeping primary studio version only (hiding ${altCount} alternate takes)`
                  : 'Enable Anthology, Love, or Live at the BBC above to include alternate takes'
              }
              checked={config.allowDuplicates}
              disabled={!postBreakupEnabled}
              onChange={(checked) => onUpdateConfig({ ...config, allowDuplicates: checked })}
            />
          </div>

          {/* Auto-sized Match Summary + Start Button */}
          <div className="rounded-[var(--era-radius-md)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)] p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-[var(--era-primary)]" />
                <span className="font-mono-counter text-sm font-bold text-[var(--era-on-bg)]">
                  {eligibleCount} eligible songs
                </span>
              </div>
              <span className="font-mono-counter text-xs font-bold text-[var(--era-primary)]">
                {targetRounds} auto-sized matches
              </span>
            </div>
            <p className="mt-1.5 text-xs text-[var(--era-muted)]">
              Every song is guaranteed at least one duel before Swiss-bracket Elo locks in your
              definitive Top 27.
            </p>
            <button
              type="button"
              onClick={onStartNewSession}
              className="mt-4 flex min-h-[50px] w-full items-center justify-center gap-2 rounded-[var(--era-radius-md)] bg-[var(--era-primary)] px-5 py-3 text-sm font-extrabold text-[var(--era-on-primary)] shadow-md transition hover:brightness-110 active:scale-[0.99] cursor-pointer"
            >
              <Sparkles className="h-4 w-4" />
              Start 2027 Ranking Session
            </button>
          </div>
        </section>

        {/* Right Column: 5 Visual Eras Journey + Cloud Sessions Archive */}
        <div className="space-y-6 lg:col-span-5">
          {/* 5 Visual Eras Card */}
          <section className="era-transition rounded-[var(--era-radius-lg)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/92 p-5 shadow-xs backdrop-blur-xs">
            <p className="font-mono-counter text-[10px] font-bold tracking-[0.2em] text-[var(--era-primary)] uppercase">
              5-PHASE VISUAL JOURNEY
            </p>
            <h2 className="mt-0.5 font-display text-lg font-bold text-[var(--era-on-bg)]">
              Every 20% Transforms the Studio
            </h2>
            <div className="mt-3.5 space-y-2">
              {RANKING_PHASES_LIST.map((meta) => {
                const isCurrent = activePhase === meta.phase;
                return (
                  <div
                    key={meta.phase}
                    className={`flex items-center gap-3 rounded-[var(--era-radius-sm)] border px-3 py-2 ${
                      isCurrent
                        ? 'border-[var(--era-primary)] bg-[var(--era-primary-container)]/50'
                        : 'border-[var(--era-outline-variant)]/70 bg-[var(--era-surface-low)]/55'
                    }`}
                  >
                    <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--era-surface-high)] font-display text-xs font-bold text-[var(--era-on-bg)]">
                      {meta.romanNumeral}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-[var(--era-on-bg)]">
                          {meta.label}
                        </span>
                        <span className="font-mono-counter text-[10px] text-[var(--era-muted)]">
                          {meta.yearsLabel}
                        </span>
                      </div>
                      <p className="truncate text-[11px] text-[var(--era-muted)]">
                        {meta.subtitle}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Cloud Studio Sessions Archive */}
          <section className="era-transition rounded-[var(--era-radius-lg)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/92 p-5 shadow-xs backdrop-blur-xs">
            <div className="flex items-center justify-between">
              <div>
                <p className="font-mono-counter text-[10px] font-bold tracking-[0.2em] text-[var(--era-primary)] uppercase">
                  CLOUD ARCHIVE
                </p>
                <h2 className="mt-0.5 font-display text-lg font-bold text-[var(--era-on-bg)]">
                  Saved Studio Sessions
                </h2>
              </div>
              <span className="font-mono-counter text-xs text-[var(--era-muted)]">
                {savedSessions.length}
              </span>
            </div>

            {isLoadingSessions ? (
              <p className="mt-4 text-xs text-[var(--era-muted)]">Loading cloud sessions…</p>
            ) : savedSessions.length === 0 ? (
              <p className="mt-4 rounded-[var(--era-radius-sm)] bg-[var(--era-surface-low)] p-3.5 text-xs text-[var(--era-muted)]">
                No saved sessions yet. Configure your Beatles catalog and hit Start 2027 Ranking to
                press your first session to Firestore.
              </p>
            ) : (
              <div className="mt-3.5 space-y-2.5">
                {savedSessions.map((session) => {
                  const isCompleted = session.status === SessionStatus.COMPLETED;
                  const pct = Math.min(
                    100,
                    Math.round(
                      (session.completedRounds / Math.max(1, session.targetRounds)) * 100,
                    ),
                  );
                  const isConfirming = confirmDeleteId === session.id;
                  return (
                    <div
                      key={session.id}
                      className="rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-low)]/70 p-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-1.5">
                            {isCompleted ? (
                              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-700" />
                            ) : (
                              <Clock className="h-3.5 w-3.5 shrink-0 text-[var(--era-primary)]" />
                            )}
                            <p className="truncate text-xs font-bold text-[var(--era-on-bg)]">
                              {session.title}
                            </p>
                          </div>
                          <p className="mt-0.5 font-mono-counter text-[11px] text-[var(--era-muted)]">
                            {session.completedRounds} / {session.targetRounds} matches ({pct}%)
                            {isCompleted ? ' · Completed' : ''}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => onResumeSavedSession(session)}
                            className="min-h-[34px] rounded-md bg-[var(--era-primary)] px-2.5 py-1 text-[11px] font-bold text-[var(--era-on-primary)] hover:brightness-110 cursor-pointer"
                          >
                            {isCompleted ? 'Open' : 'Resume'}
                          </button>
                          {isConfirming ? (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmDeleteId(null);
                                onDeleteSession(session.id);
                              }}
                              className="min-h-[34px] rounded-md bg-rose-700 px-2.5 py-1 text-[11px] font-bold text-white cursor-pointer"
                            >
                              Delete?
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(session.id)}
                              aria-label={`Delete ${session.title}`}
                              className="flex h-[34px] w-[34px] items-center justify-center rounded-md border border-[var(--era-outline-variant)] text-[var(--era-muted)] hover:border-rose-700 hover:text-rose-700 cursor-pointer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
