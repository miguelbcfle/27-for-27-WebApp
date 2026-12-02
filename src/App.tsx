import React from 'react';
import { Disc3, SlidersHorizontal, Swords, Trophy } from 'lucide-react';
import { AppTab, usePlaylist27Store } from './hooks/usePlaylist27Store';
import { RANKING_PHASE_META, RankingPhase } from './domain/model/beatlesModels';
import { EraBackdropCanvas } from './ui/components/EraVisualBackdrops';
import { OfflineIndicator, PWAInstallButton } from './ui/components/PWAComponents';
import { SpinningVinylDisc } from './ui/components/VinylVisuals';
import { AuthScreen } from './ui/screens/AuthScreen';
import { DuelArenaScreen } from './ui/screens/DuelArenaScreen';
import { FinaleCelebrationOverlay } from './ui/screens/FinaleCelebrationOverlay';
import {
  LaunchTitleScreen,
  PhaseIntroCurtainOverlay,
} from './ui/screens/IntroCurtainScreens';
import { StudioSetupScreen } from './ui/screens/StudioSetupScreen';
import { Top27Screen } from './ui/screens/Top27Screen';
import { eraCssVariables } from './ui/theme/eraTheme';

const NAV_ITEMS: Array<{
  id: AppTab;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'studio', label: 'Studio', icon: SlidersHorizontal },
  { id: 'duel', label: 'Duel', icon: Swords },
  { id: 'top27', label: 'Top 27', icon: Trophy },
];

export const App: React.FC = () => {
  const store = usePlaylist27Store();

  // 1. 5-Phase Blended Launch Title Screen ("1, 2, 3, 4!")
  if (store.showLaunchScreen) {
    return (
      <>
        <LaunchTitleScreen onFinished={store.dismissLaunchScreen} />
        <OfflineIndicator />
      </>
    );
  }

  // 2. Auth Loading Spinner
  if (!store.authReady) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#161412] text-[#F5EFE0]">
        <SpinningVinylDisc size={72} isSpinning isGoldEdition centerLabel="27" />
        <p className="font-mono-counter text-xs tracking-[0.2em] text-[#E2B454] uppercase">
          Warming up Abbey Road Studio…
        </p>
      </div>
    );
  }

  // 3. Google Sign-In Gate
  if (!store.user) {
    return (
      <>
        <AuthScreen
          isSigningIn={store.isSigningIn}
          errorMessage={store.authError}
          onGoogleSignIn={store.handleGoogleSignIn}
        />
        <OfflineIndicator />
      </>
    );
  }

  const activeEra: RankingPhase | null = store.currentPhase;
  const eraMeta = activeEra ? RANKING_PHASE_META[activeEra] : null;
  const userName = store.user.displayName || store.user.email || 'Beatles Fan';

  return (
    <div
      style={eraCssVariables(activeEra)}
      className="era-transition relative min-h-screen w-full bg-[var(--era-bg)] text-[var(--era-on-bg)]"
    >
      {/* Dynamic Full-Bleed Era Canvas Backdrop */}
      <EraBackdropCanvas phase={activeEra} />

      <div className="relative z-10 flex min-h-screen">
        {/* Desktop Left Navigation Rail (md+) */}
        <aside className="era-transition sticky top-0 hidden h-screen w-56 shrink-0 flex-col justify-between border-r border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/88 px-3.5 py-5 backdrop-blur-md md:flex">
          <div>
            <div className="flex items-center gap-3 px-2">
              <SpinningVinylDisc
                size={40}
                isSpinning={store.playbackState.isPlaying}
                centerLabel="27"
                era={activeEra}
              />
              <div className="min-w-0">
                <p className="font-display text-lg font-extrabold leading-tight text-[var(--era-on-bg)]">
                  27 for 27
                </p>
                <p className="truncate font-mono-counter text-[10px] text-[var(--era-muted)]">
                  {eraMeta ? `${eraMeta.sideLabel} · ${eraMeta.label}` : 'Studio Ranker'}
                </p>
              </div>
            </div>

            <nav className="mt-7 space-y-1.5" aria-label="Primary studio navigation">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const isSelected = store.activeTab === item.id;
                const showDuelDot = item.id === 'duel' && Boolean(store.activeSessionId);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => store.setActiveTab(item.id)}
                    className={`flex min-h-[46px] w-full items-center justify-between rounded-[var(--era-radius-sm)] px-3.5 py-2.5 text-sm font-bold transition cursor-pointer ${
                      isSelected
                        ? 'bg-[var(--era-primary)] text-[var(--era-on-primary)] shadow-xs'
                        : 'text-[var(--era-on-bg)] hover:bg-[var(--era-surface-low)]'
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4" />
                      {item.label}
                    </span>
                    {showDuelDot && (
                      <span
                        className={`font-mono-counter text-[10px] ${
                          isSelected ? 'text-[var(--era-on-primary)]/90' : 'text-[var(--era-primary)]'
                        }`}
                      >
                        {store.completedRounds}/{store.targetRounds}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          <div className="space-y-2.5 border-t border-[var(--era-outline-variant)]/70 pt-4">
            <PWAInstallButton className="w-full" />
            <div className="flex items-center gap-2 px-1 text-[11px] text-[var(--era-muted)]">
              <Disc3 className="h-3.5 w-3.5 shrink-0 text-[var(--era-primary)]" />
              <span className="truncate">{userName}</span>
            </div>
          </div>
        </aside>

        {/* Main Content Viewport */}
        <main className="min-w-0 flex-1">
          {store.activeTab === 'studio' && (
            <StudioSetupScreen
              userName={userName}
              config={store.config}
              activeSessionId={store.activeSessionId}
              activeSessionTitle={store.activeSessionTitle}
              activeCompletedRounds={store.completedRounds}
              activeTargetRounds={store.targetRounds}
              activePhase={activeEra}
              savedSessions={store.savedSessions}
              isLoadingSessions={store.isLoadingSessions}
              onUpdateConfig={store.setConfig}
              onStartNewSession={store.startNewSession}
              onResumeActiveSession={() => store.setActiveTab('duel')}
              onResumeSavedSession={store.resumeSavedSession}
              onDeleteSession={store.handleDeleteSession}
              onSignOut={store.handleSignOut}
            />
          )}

          {store.activeTab === 'duel' && (
            <DuelArenaScreen
              hasActiveSession={Boolean(store.activeSessionId || store.leftSong)}
              leftSong={store.leftSong}
              rightSong={store.rightSong}
              completedRounds={store.completedRounds}
              targetRounds={store.targetRounds}
              ratedSongsCount={store.ratedSongsCount}
              totalCatalogCount={store.totalCatalogCount}
              confidencePercent={store.confidencePercent}
              currentPhase={activeEra ?? RankingPhase.EARLY_SIXTIES}
              phaseTransitionBanner={store.phaseTransitionBanner}
              canUndo={store.canUndo}
              isSaving={store.isSaving}
              playbackState={store.playbackState}
              mediaBySongId={store.mediaBySongId}
              lastMovements={store.lastMovements}
              top3Leaders={store.top3Leaders}
              winnerReveal={store.winnerReveal}
              onVote={store.handleVote}
              onUndo={store.handleUndo}
              onSaveCloud={store.handleSaveCloud}
              onShareActiveMatchup={store.handleShareActiveMatchup}
              onTogglePreview={store.handleTogglePreview}
              onFinishEarlyOrFinale={store.openFinaleOverlay}
              onNextMatchFromReveal={store.handleNextMatchFromReveal}
              onPlayFullSong={store.handlePlayFullSong}
              onShareWinnerReveal={store.handleShareWinnerReveal}
              onGoToStudio={() => store.setActiveTab('studio')}
            />
          )}

          {store.activeTab === 'top27' && (
            <Top27Screen
              rankedSongs={store.rankedSongs}
              activePhase={activeEra}
              completedRounds={store.completedRounds}
              sessionTitle={store.activeSessionTitle}
              catalogSummary={store.catalogSummary}
              playbackState={store.playbackState}
              mediaBySongId={store.mediaBySongId}
              savedPlaylists={store.savedPlaylists}
              youtubeExportState={store.youtubeExportState}
              latestYouTubeUrl={store.latestYouTubeUrl}
              onTogglePreview={store.handleTogglePreview}
              onPlayFullSong={store.handlePlayFullSong}
              onSaveTop27Playlist={store.handleSaveTop27Playlist}
              onShareTop27={store.handleShareTop27}
              onCopyTracklist={store.handleCopyTracklist}
              onStartYouTubeExport={store.handleStartYouTubeExport}
              onDismissYouTubeExport={store.dismissYouTubeExport}
              onRetryYouTubeExport={store.handleRetryYouTubeExport}
              onDeleteSavedPlaylist={store.handleDeleteSavedPlaylist}
              onSignOut={store.handleSignOut}
              onGoToStudio={() => store.setActiveTab('studio')}
            />
          )}
        </main>
      </div>

      {/* Compact Mobile Bottom Navigation Bar (< md) */}
      <nav
        aria-label="Mobile studio navigation"
        className="era-transition fixed inset-x-0 bottom-0 z-30 flex items-center justify-around border-t border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)]/95 px-2 py-1.5 backdrop-blur-md md:hidden"
        style={{ paddingBottom: 'max(0.375rem, env(safe-area-inset-bottom))' }}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isSelected = store.activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => store.setActiveTab(item.id)}
              className={`flex min-h-[46px] min-w-[78px] flex-col items-center justify-center gap-0.5 rounded-[var(--era-radius-sm)] px-3 py-1 text-[11px] font-bold transition cursor-pointer ${
                isSelected
                  ? 'bg-[var(--era-primary-container)] text-[var(--era-on-primary-container)]'
                  : 'text-[var(--era-muted)]'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Full-Screen Era Intro Curtains (Phases 1–5) */}
      {store.activePhaseIntroCurtain && (
        <PhaseIntroCurtainOverlay
          phase={store.activePhaseIntroCurtain}
          onFinished={store.dismissPhaseIntroCurtain}
        />
      )}

      {/* Celebratory 2027 Finale Overlay */}
      {store.showFinaleOverlay && (
        <FinaleCelebrationOverlay
          top27={store.top27}
          totalRounds={store.completedRounds}
          mediaBySongId={store.mediaBySongId}
          onShareFinale={store.handleShareTop27}
          onExploreTop27={store.exploreTop27FromFinale}
        />
      )}

      {/* Toast Snackbar */}
      {store.toastMessage && (
        <div
          role="status"
          className="animate-fade-in-up fixed bottom-20 left-1/2 z-50 -translate-x-1/2 rounded-full border border-[#E2B454]/45 bg-[#161412]/95 px-4 py-2 text-xs font-semibold text-[#FAF5E8] shadow-xl md:bottom-6"
        >
          {store.toastMessage}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
};

export default App;
