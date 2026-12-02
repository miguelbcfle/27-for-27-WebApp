import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  auth,
  authorizeYouTubeAccess,
  clearCachedYouTubeAccessToken,
  signInWithGoogle,
  signOutGoogle,
  testFirestoreConnection,
} from '../data/firebase/firebaseApp';
import {
  RankedTrackEntryDoc,
  RankingSessionDoc,
  SavedPlaylist27Doc,
} from '../data/firebase/firestoreModels';
import { firestoreRankingRepository } from '../data/firebase/firestoreRankingRepository';
import {
  cueForPhase,
  introAudioResolver,
} from '../data/media/eraIntroAudioCatalog';
import { itunesMediaRepository } from '../data/media/itunesPreviewService';
import { previewAudioPlayer } from '../data/media/previewAudioPlayer';
import { youtubeMusicRepository } from '../data/youtube/youtubeMusicRepository';
import {
  beatlesCatalogRepository,
  CatalogSelectionConfig,
  DEFAULT_CATALOG_CONFIG,
  getCatalogSummaryLabel,
} from '../domain/catalog/beatlesCatalogRepository';
import {
  BeatlesSong,
  DuelOutcome,
  getDisplayTitleWithVersion,
  INITIAL_PREVIEW_PLAYBACK_STATE,
  MatchWinnerRevealState,
  PreviewPlaybackState,
  RankedSong,
  RankingPhase,
  SessionStatus,
  SongVoteMovement,
  TrackMediaMetadata,
  YouTubeExportState,
  YouTubeVersionPreference,
} from '../domain/model/beatlesModels';
import {
  eloMatchmakerEngine,
  INITIAL_ELO,
  TOP_COUNT,
} from '../domain/ranking/eloMatchmakerEngine';
import {
  buildActiveMatchupShareText,
  buildFinalePlaylistShareText,
  buildMatchWinnerShareText,
  buildPlainTracklist,
  copyToClipboard,
  openExternalUrl,
  shareText,
} from '../ui/util/shareHelper';

export type AppTab = 'studio' | 'duel' | 'top27';

interface UndoSnapshot {
  ratings: Record<string, number>;
  wins: Record<string, number>;
  losses: Record<string, number>;
  ties: Record<string, number>;
  pairHistory: string[];
  completedRounds: number;
  leftSong: BeatlesSong;
  rightSong: BeatlesSong;
  lastMovements: SongVoteMovement[];
}

interface PendingYouTubeExportParams {
  title: string;
  description: string;
  privacyStatus: 'private' | 'unlisted' | 'public';
  perSongPreferences: Record<string, YouTubeVersionPreference>;
  defaultPreference: YouTubeVersionPreference;
}

const MAX_UNDO_STEPS = 20;

export function usePlaylist27Store() {
  // Launch & Auth
  const [showLaunchScreen, setShowLaunchScreen] = useState(true);
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Navigation & Overlays
  const [activeTab, setActiveTab] = useState<AppTab>('studio');
  const [activePhaseIntroCurtain, setActivePhaseIntroCurtain] = useState<RankingPhase | null>(null);
  const [showFinaleOverlay, setShowFinaleOverlay] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Catalog Setup Config
  const [config, setConfig] = useState<CatalogSelectionConfig>(DEFAULT_CATALOG_CONFIG);

  // Active Ranking Session State
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeSessionTitle, setActiveSessionTitle] = useState('My 2027 Beatles Ranking');
  const [activeConfig, setActiveConfig] = useState<CatalogSelectionConfig>(DEFAULT_CATALOG_CONFIG);
  const [eligibleSongs, setEligibleSongs] = useState<BeatlesSong[]>([]);
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [wins, setWins] = useState<Record<string, number>>({});
  const [losses, setLosses] = useState<Record<string, number>>({});
  const [ties, setTies] = useState<Record<string, number>>({});
  const [pairHistory, setPairHistory] = useState<string[]>([]);
  const [completedRounds, setCompletedRounds] = useState(0);
  const [targetRounds, setTargetRounds] = useState(120);
  const [sessionStatus, setSessionStatus] = useState<SessionStatus>(SessionStatus.IN_PROGRESS);
  const [leftSong, setLeftSong] = useState<BeatlesSong | null>(null);
  const [rightSong, setRightSong] = useState<BeatlesSong | null>(null);
  const [undoStack, setUndoStack] = useState<UndoSnapshot[]>([]);
  const [lastMovements, setLastMovements] = useState<SongVoteMovement[]>([]);
  const [winnerReveal, setWinnerReveal] = useState<MatchWinnerRevealState | null>(null);
  const [phaseTransitionBanner, setPhaseTransitionBanner] = useState<RankingPhase | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Track which phase intros have been shown for the current session
  const shownPhaseIntrosRef = useRef<Set<RankingPhase>>(new Set());
  const pendingNextPairRef = useRef<[BeatlesSong, BeatlesSong] | null>(null);
  const pendingPhaseCurtainRef = useRef<RankingPhase | null>(null);
  const autoRestoredRef = useRef(false);

  // Cloud Data
  const [savedSessions, setSavedSessions] = useState<RankingSessionDoc[]>([]);
  const [isLoadingSessions, setIsLoadingSessions] = useState(false);
  const [savedPlaylists, setSavedPlaylists] = useState<SavedPlaylist27Doc[]>([]);
  const [latestSavedPlaylistId, setLatestSavedPlaylistId] = useState<string | null>(null);
  const [latestYouTubeUrl, setLatestYouTubeUrl] = useState<string | null>(null);

  // Media & Playback
  const [mediaBySongId, setMediaBySongId] = useState<Record<string, TrackMediaMetadata>>({});
  const [playbackState, setPlaybackState] = useState<PreviewPlaybackState>(
    INITIAL_PREVIEW_PLAYBACK_STATE,
  );

  // YouTube Export
  const [youtubeExportState, setYoutubeExportState] = useState<YouTubeExportState>({
    kind: 'idle',
  });
  const lastExportParamsRef = useRef<PendingYouTubeExportParams | null>(null);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  // Subscribe to PreviewAudioPlayer
  useEffect(() => {
    const unsub = previewAudioPlayer.subscribe(setPlaybackState);
    return () => {
      unsub();
      previewAudioPlayer.stop(false);
    };
  }, []);

  // Auth listener & Firestore connection check
  useEffect(() => {
    void testFirestoreConnection();
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
      if (!firebaseUser) {
        autoRestoredRef.current = false;
        setSavedSessions([]);
        setSavedPlaylists([]);
        setActiveSessionId(null);
        setEligibleSongs([]);
        setLeftSong(null);
        setRightSong(null);
        setWinnerReveal(null);
        setShowFinaleOverlay(false);
        setActivePhaseIntroCurtain(null);
        previewAudioPlayer.stop(false);
      }
    });
    return () => unsub();
  }, []);

  // Media fetcher helper
  const prefetchSongsMedia = useCallback((songs: BeatlesSong[]) => {
    for (const song of songs) {
      const cached = itunesMediaRepository.getCached(song.id);
      if (cached) {
        setMediaBySongId((prev) => (prev[song.id] ? prev : { ...prev, [song.id]: cached }));
        continue;
      }
      void itunesMediaRepository.fetchMetadata(song).then((meta) => {
        setMediaBySongId((prev) => ({ ...prev, [song.id]: meta }));
      });
    }
  }, []);

  // Load a Firestore session into local state
  const hydrateSession = useCallback(
    (doc: RankingSessionDoc, navigateToDuel: boolean) => {
      previewAudioPlayer.stop(true);
      const sessionCfg: CatalogSelectionConfig = {
        includePastMasters: doc.includePastMasters,
        includeAnthology: doc.includeAnthology,
        includeLove: doc.includeLove,
        includeLiveAtBbc: doc.includeLiveAtBbc,
        allowDuplicates: doc.allowDuplicates,
      };
      const pool = beatlesCatalogRepository.getEligibleSongs(sessionCfg);
      const mergedRatings: Record<string, number> = {
        ...eloMatchmakerEngine.initialRatings(pool),
        ...doc.ratings,
      };

      let left = doc.currentPairLeftId
        ? pool.find((s) => s.id === doc.currentPairLeftId) ?? null
        : null;
      let right = doc.currentPairRightId
        ? pool.find((s) => s.id === doc.currentPairRightId) ?? null
        : null;

      if ((!left || !right || left.id === right.id) && pool.length >= 2) {
        const [a, b] = eloMatchmakerEngine.selectNextPair(
          pool,
          mergedRatings,
          doc.wins,
          doc.losses,
          doc.ties,
          doc.pairHistory,
          doc.completedRounds,
          doc.targetRounds,
        );
        left = a;
        right = b;
      }

      const currentPhase = eloMatchmakerEngine.determinePhase(
        doc.completedRounds,
        doc.targetRounds,
      );
      shownPhaseIntrosRef.current = new Set([currentPhase]);

      setActiveSessionId(doc.id);
      setActiveSessionTitle(doc.title);
      setActiveConfig(sessionCfg);
      setConfig(sessionCfg);
      setEligibleSongs(pool);
      setRatings(mergedRatings);
      setWins(doc.wins);
      setLosses(doc.losses);
      setTies(doc.ties);
      setPairHistory(doc.pairHistory);
      setCompletedRounds(doc.completedRounds);
      setTargetRounds(doc.targetRounds);
      setSessionStatus(doc.status);
      setLeftSong(left);
      setRightSong(right);
      setUndoStack([]);
      setLastMovements([]);
      setWinnerReveal(null);
      setPhaseTransitionBanner(null);

      if (left && right) {
        prefetchSongsMedia([left, right]);
      }

      if (navigateToDuel) {
        setActiveTab(doc.status === SessionStatus.COMPLETED ? 'top27' : 'duel');
      }
    },
    [prefetchSongsMedia],
  );

  // Firestore Real-time Subscriptions when authenticated
  useEffect(() => {
    if (!user) return;
    setIsLoadingSessions(true);
    const unsubSessions = firestoreRankingRepository.observeSessions(
      user.uid,
      (sessions) => {
        setSavedSessions(sessions);
        setIsLoadingSessions(false);
        if (!autoRestoredRef.current && sessions.length > 0) {
          autoRestoredRef.current = true;
          const latestInProgress =
            sessions.find((s) => s.status === SessionStatus.IN_PROGRESS) ?? sessions[0];
          hydrateSession(latestInProgress, false);
        }
      },
      (err) => {
        setIsLoadingSessions(false);
        showToast(`Cloud sync error: ${err.message}`);
      },
    );

    const unsubPlaylists = firestoreRankingRepository.observePlaylists(
      user.uid,
      (playlists) => {
        setSavedPlaylists(playlists);
      },
      (err) => {
        showToast(`Playlist sync error: ${err.message}`);
      },
    );

    return () => {
      unsubSessions();
      unsubPlaylists();
    };
  }, [user, hydrateSession, showToast]);

  // Derived Ranking & Era Metrics
  const rankedSongs = useMemo<RankedSong[]>(() => {
    if (eligibleSongs.length === 0) return [];
    return eloMatchmakerEngine.rankSongs(eligibleSongs, ratings, wins, losses, ties);
  }, [eligibleSongs, ratings, wins, losses, ties]);

  const top27 = useMemo(() => rankedSongs.slice(0, TOP_COUNT), [rankedSongs]);
  const top3Leaders = useMemo(() => rankedSongs.slice(0, 3), [rankedSongs]);

  const ratedSongsCount = useMemo(
    () => eloMatchmakerEngine.countRatedSongs(eligibleSongs, wins, losses, ties),
    [eligibleSongs, wins, losses, ties],
  );

  const confidencePercent = useMemo(
    () =>
      eloMatchmakerEngine.calculateTop27ConfidencePercent(
        eligibleSongs,
        completedRounds,
        targetRounds,
        wins,
        losses,
        ties,
      ),
    [eligibleSongs, completedRounds, targetRounds, wins, losses, ties],
  );

  const currentPhase = useMemo<RankingPhase | null>(() => {
    if (!activeSessionId || eligibleSongs.length === 0) return null;
    return eloMatchmakerEngine.determinePhase(completedRounds, targetRounds);
  }, [activeSessionId, eligibleSongs.length, completedRounds, targetRounds]);

  // Prefetch artwork for Top 27 when visiting Top 27 tab or Finale
  useEffect(() => {
    if ((activeTab === 'top27' || showFinaleOverlay) && top27.length > 0) {
      prefetchSongsMedia(top27.map((r) => r.song));
    }
  }, [activeTab, showFinaleOverlay, top27, prefetchSongsMedia]);

  // Pre-warm upcoming phase intro audio 3 rounds before boundary
  useEffect(() => {
    if (!activeSessionId || targetRounds <= 0) return;
    const futurePhase = eloMatchmakerEngine.determinePhase(
      Math.min(targetRounds, completedRounds + 3),
      targetRounds,
    );
    if (!shownPhaseIntrosRef.current.has(futurePhase)) {
      void introAudioResolver.prewarm(cueForPhase(futurePhase));
    }
  }, [activeSessionId, completedRounds, targetRounds]);

  // Auth Actions
  const handleGoogleSignIn = useCallback(async () => {
    setIsSigningIn(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Google Sign-In was cancelled or failed. Please try again.';
      setAuthError(msg);
    } finally {
      setIsSigningIn(false);
    }
  }, []);

  const handleSignOut = useCallback(async () => {
    previewAudioPlayer.stop(false);
    await signOutGoogle();
    setActiveTab('studio');
    showToast('Signed out of Abbey Road Studio.');
  }, [showToast]);

  // Start New Ranking Session
  const startNewSession = useCallback(async () => {
    if (!user) return;
    previewAudioPlayer.stop(true);
    const pool = beatlesCatalogRepository.getEligibleSongs(config);
    if (pool.length < 2) {
      showToast('Select at least two songs to begin ranking.');
      return;
    }

    const initRatings = eloMatchmakerEngine.initialRatings(pool);
    const calcTarget = eloMatchmakerEngine.calculateTargetRounds(pool.length);
    const [pairL, pairR] = eloMatchmakerEngine.selectNextPair(
      pool,
      initRatings,
      {},
      {},
      {},
      [],
      0,
      calcTarget,
    );

    const sessionTitle = `2027 Session · ${new Date().toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
    })}`;

    // Prewarm Phase 1 audio cue immediately
    void introAudioResolver.prewarm(cueForPhase(RankingPhase.EARLY_SIXTIES));

    setActiveConfig(config);
    setActiveSessionTitle(sessionTitle);
    setEligibleSongs(pool);
    setRatings(initRatings);
    setWins({});
    setLosses({});
    setTies({});
    setPairHistory([]);
    setCompletedRounds(0);
    setTargetRounds(calcTarget);
    setSessionStatus(SessionStatus.IN_PROGRESS);
    setLeftSong(pairL);
    setRightSong(pairR);
    setUndoStack([]);
    setLastMovements([]);
    setWinnerReveal(null);
    setPhaseTransitionBanner(null);
    setLatestSavedPlaylistId(null);
    setLatestYouTubeUrl(null);
    shownPhaseIntrosRef.current = new Set([RankingPhase.EARLY_SIXTIES]);
    prefetchSongsMedia([pairL, pairR]);

    setActiveTab('duel');
    setActivePhaseIntroCurtain(RankingPhase.EARLY_SIXTIES);

    try {
      const newId = await firestoreRankingRepository.createSession({
        userId: user.uid,
        title: sessionTitle,
        includePastMasters: config.includePastMasters,
        includeAnthology: config.includeAnthology,
        includeLove: config.includeLove,
        includeLiveAtBbc: config.includeLiveAtBbc,
        allowDuplicates: config.allowDuplicates,
        targetRounds: calcTarget,
        completedRounds: 0,
        status: SessionStatus.IN_PROGRESS,
        ratings: initRatings,
        wins: {},
        losses: {},
        ties: {},
        pairHistory: [],
        currentPairLeftId: pairL.id,
        currentPairRightId: pairR.id,
      });
      setActiveSessionId(newId);
      autoRestoredRef.current = true;
    } catch (err) {
      showToast(
        `Session started locally — cloud save failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
      );
    }
  }, [user, config, prefetchSongsMedia, showToast]);

  // Persist current session helper
  const persistSessionToCloud = useCallback(
    async (
      overrides?: Partial<{
        completedRounds: number;
        status: SessionStatus;
        ratings: Record<string, number>;
        wins: Record<string, number>;
        losses: Record<string, number>;
        ties: Record<string, number>;
        pairHistory: string[];
        leftId: string;
        rightId: string;
      }>,
      silent = true,
    ) => {
      if (!activeSessionId || !user) return;
      if (sessionStatus === SessionStatus.COMPLETED && overrides?.status !== SessionStatus.COMPLETED) {
        return;
      }
      if (!silent) setIsSaving(true);
      try {
        await firestoreRankingRepository.saveSessionProgress({
          sessionId: activeSessionId,
          completedRounds: overrides?.completedRounds ?? completedRounds,
          status: overrides?.status ?? sessionStatus,
          ratings: overrides?.ratings ?? ratings,
          wins: overrides?.wins ?? wins,
          losses: overrides?.losses ?? losses,
          ties: overrides?.ties ?? ties,
          pairHistory: overrides?.pairHistory ?? pairHistory,
          currentPairLeftId: overrides?.leftId ?? leftSong?.id ?? '',
          currentPairRightId: overrides?.rightId ?? rightSong?.id ?? '',
        });
        if (!silent) showToast('Studio progress saved to cloud.');
      } catch (err) {
        if (!silent) {
          showToast(
            `Cloud save failed: ${err instanceof Error ? err.message : 'Check connection'}`,
          );
        }
      } finally {
        if (!silent) setIsSaving(false);
      }
    },
    [
      activeSessionId,
      user,
      sessionStatus,
      completedRounds,
      ratings,
      wins,
      losses,
      ties,
      pairHistory,
      leftSong,
      rightSong,
      showToast,
    ],
  );

  // Save Top 27 snapshot to Firestore playlists collection
  const saveTop27PlaylistToCloud = useCallback(
    async (
      customRanked?: RankedSong[],
      customRounds?: number,
      silent = false,
    ): Promise<string | null> => {
      if (!user) return null;
      const list = (customRanked ?? rankedSongs).slice(0, TOP_COUNT);
      if (list.length === 0) return null;

      const entries: RankedTrackEntryDoc[] = list.map((r) => ({
        rank: r.rank,
        songId: r.song.id,
        title: getDisplayTitleWithVersion(r.song),
        album: r.song.album,
        year: r.song.year,
        elo: r.elo,
        wins: r.wins,
        losses: r.losses,
        ties: r.ties,
      }));

      try {
        const playlistId = await firestoreRankingRepository.savePlaylist27({
          userId: user.uid,
          sessionId: activeSessionId ?? 'manual',
          title: `${activeSessionTitle} — Top 27`,
          catalogSummary: getCatalogSummaryLabel(activeConfig),
          totalRounds: Math.max(1, customRounds ?? completedRounds),
          tracks: entries,
          youtubePlaylistId: null,
          youtubeMusicUrl: null,
        });
        setLatestSavedPlaylistId(playlistId);
        if (!silent) showToast('Top 27 snapshot saved to your cloud archive!');
        return playlistId;
      } catch (err) {
        if (!silent) {
          showToast(
            `Could not save playlist: ${err instanceof Error ? err.message : 'Unknown error'}`,
          );
        }
        return null;
      }
    },
    [user, rankedSongs, activeSessionId, activeSessionTitle, activeConfig, completedRounds, showToast],
  );

  // Vote on a Duel
  const handleVote = useCallback(
    (outcome: DuelOutcome) => {
      if (!leftSong || !rightSong || eligibleSongs.length < 2) return;
      previewAudioPlayer.stop(true);

      const previousRanked = eloMatchmakerEngine.rankSongs(
        eligibleSongs,
        ratings,
        wins,
        losses,
        ties,
      );
      const prevRankById = new Map(previousRanked.map((r) => [r.song.id, r.rank]));
      const prevLeftElo = ratings[leftSong.id] ?? INITIAL_ELO;
      const prevRightElo = ratings[rightSong.id] ?? INITIAL_ELO;

      // Save undo snapshot
      const snapshot: UndoSnapshot = {
        ratings,
        wins,
        losses,
        ties,
        pairHistory,
        completedRounds,
        leftSong,
        rightSong,
        lastMovements,
      };
      setUndoStack((prev) => [...prev.slice(-(MAX_UNDO_STEPS - 1)), snapshot]);

      const matchResult = eloMatchmakerEngine.recordOutcome(
        leftSong.id,
        rightSong.id,
        outcome,
        ratings,
        wins,
        losses,
        ties,
        pairHistory,
        completedRounds,
        targetRounds,
      );

      const nextCompleted = completedRounds + 1;
      const prevPhase = eloMatchmakerEngine.determinePhase(completedRounds, targetRounds);
      const nextPhase = eloMatchmakerEngine.determinePhase(nextCompleted, targetRounds);
      const isFinalRoundJustCompleted =
        completedRounds < targetRounds && nextCompleted >= targetRounds;

      const updatedRanked = eloMatchmakerEngine.rankSongs(
        eligibleSongs,
        matchResult.updatedRatings,
        matchResult.updatedWins,
        matchResult.updatedLosses,
        matchResult.updatedTies,
      );
      const newRankById = new Map(updatedRanked.map((r) => [r.song.id, r.rank]));

      const leftMovement: SongVoteMovement = {
        song: leftSong,
        previousRank: prevRankById.get(leftSong.id) ?? eligibleSongs.length,
        newRank: newRankById.get(leftSong.id) ?? eligibleSongs.length,
        previousElo: prevLeftElo,
        newElo: matchResult.updatedRatings[leftSong.id] ?? INITIAL_ELO,
      };
      const rightMovement: SongVoteMovement = {
        song: rightSong,
        previousRank: prevRankById.get(rightSong.id) ?? eligibleSongs.length,
        newRank: newRankById.get(rightSong.id) ?? eligibleSongs.length,
        previousElo: prevRightElo,
        newElo: matchResult.updatedRatings[rightSong.id] ?? INITIAL_ELO,
      };

      const winnerSong = outcome === DuelOutcome.RIGHT_WINS ? rightSong : leftSong;
      const loserSong = outcome === DuelOutcome.RIGHT_WINS ? leftSong : rightSong;

      // Pre-compute next pair and prefetch its artwork/preview immediately
      const nextPair = eloMatchmakerEngine.selectNextPair(
        eligibleSongs,
        matchResult.updatedRatings,
        matchResult.updatedWins,
        matchResult.updatedLosses,
        matchResult.updatedTies,
        matchResult.updatedPairHistory,
        nextCompleted,
        targetRounds,
      );
      pendingNextPairRef.current = nextPair;
      prefetchSongsMedia([nextPair[0], nextPair[1]]);

      if (nextPhase !== prevPhase && !shownPhaseIntrosRef.current.has(nextPhase)) {
        pendingPhaseCurtainRef.current = nextPhase;
      } else {
        pendingPhaseCurtainRef.current = null;
      }

      const nextStatus = isFinalRoundJustCompleted ? SessionStatus.COMPLETED : sessionStatus;

      setRatings(matchResult.updatedRatings);
      setWins(matchResult.updatedWins);
      setLosses(matchResult.updatedLosses);
      setTies(matchResult.updatedTies);
      setPairHistory(matchResult.updatedPairHistory);
      setCompletedRounds(nextCompleted);
      setSessionStatus(nextStatus);
      setLastMovements([leftMovement, rightMovement]);

      const ratedNow = eloMatchmakerEngine.countRatedSongs(
        eligibleSongs,
        matchResult.updatedWins,
        matchResult.updatedLosses,
        matchResult.updatedTies,
      );

      setWinnerReveal({
        winnerSong,
        loserSong,
        leftMovement,
        rightMovement,
        outcome,
        winnerNewElo: matchResult.winnerNewElo,
        winnerEstimatedRank: newRankById.get(winnerSong.id) ?? 1,
        completedRounds: nextCompleted,
        targetRounds,
        ratedSongsCount: ratedNow,
        totalCatalogCount: eligibleSongs.length,
        isFinalRoundJustCompleted,
      });

      // Background persist to Firestore
      void persistSessionToCloud(
        {
          completedRounds: nextCompleted,
          status: nextStatus,
          ratings: matchResult.updatedRatings,
          wins: matchResult.updatedWins,
          losses: matchResult.updatedLosses,
          ties: matchResult.updatedTies,
          pairHistory: matchResult.updatedPairHistory,
          leftId: nextPair[0].id,
          rightId: nextPair[1].id,
        },
        true,
      );

      if (isFinalRoundJustCompleted) {
        void saveTop27PlaylistToCloud(updatedRanked, nextCompleted, true);
      }
    },
    [
      leftSong,
      rightSong,
      eligibleSongs,
      ratings,
      wins,
      losses,
      ties,
      pairHistory,
      completedRounds,
      targetRounds,
      lastMovements,
      sessionStatus,
      prefetchSongsMedia,
      persistSessionToCloud,
      saveTop27PlaylistToCloud,
    ],
  );

  // Advance from Match Winner Reveal Overlay
  const handleNextMatchFromReveal = useCallback(() => {
    const justCompletedFinale = winnerReveal?.isFinalRoundJustCompleted ?? false;
    setWinnerReveal(null);

    if (pendingNextPairRef.current) {
      setLeftSong(pendingNextPairRef.current[0]);
      setRightSong(pendingNextPairRef.current[1]);
      pendingNextPairRef.current = null;
    }

    if (justCompletedFinale) {
      setShowFinaleOverlay(true);
      return;
    }

    const upcomingCurtain = pendingPhaseCurtainRef.current;
    pendingPhaseCurtainRef.current = null;
    if (upcomingCurtain && !shownPhaseIntrosRef.current.has(upcomingCurtain)) {
      shownPhaseIntrosRef.current.add(upcomingCurtain);
      setPhaseTransitionBanner(upcomingCurtain);
      setActivePhaseIntroCurtain(upcomingCurtain);
    } else {
      setPhaseTransitionBanner(null);
    }
  }, [winnerReveal]);

  // Undo last duel vote
  const handleUndo = useCallback(() => {
    if (undoStack.length === 0) return;
    previewAudioPlayer.stop(true);
    const previous = undoStack[undoStack.length - 1];
    setUndoStack((prev) => prev.slice(0, -1));
    setRatings(previous.ratings);
    setWins(previous.wins);
    setLosses(previous.losses);
    setTies(previous.ties);
    setPairHistory(previous.pairHistory);
    setCompletedRounds(previous.completedRounds);
    setLeftSong(previous.leftSong);
    setRightSong(previous.rightSong);
    setLastMovements(previous.lastMovements);
    setWinnerReveal(null);
    pendingNextPairRef.current = null;
    pendingPhaseCurtainRef.current = null;
    showToast('Undid last match.');

    void persistSessionToCloud(
      {
        completedRounds: previous.completedRounds,
        ratings: previous.ratings,
        wins: previous.wins,
        losses: previous.losses,
        ties: previous.ties,
        pairHistory: previous.pairHistory,
        leftId: previous.leftSong.id,
        rightId: previous.rightSong.id,
      },
      true,
    );
  }, [undoStack, persistSessionToCloud, showToast]);

  // Audio preview toggle
  const handleTogglePreview = useCallback(
    async (song: BeatlesSong) => {
      let meta = mediaBySongId[song.id] ?? itunesMediaRepository.getCached(song.id);
      if (!meta) {
        meta = await itunesMediaRepository.fetchMetadata(song);
        setMediaBySongId((prev) => ({ ...prev, [song.id]: meta! }));
      }
      previewAudioPlayer.togglePreview(song.id, meta.previewUrl);
    },
    [mediaBySongId],
  );

  // Full song in YouTube Music
  const handlePlayFullSong = useCallback((song: BeatlesSong) => {
    previewAudioPlayer.stop(true);
    openExternalUrl(youtubeMusicRepository.getFullSongYouTubeMusicUrl(song));
  }, []);

  // Sharing & Copy
  const handleShareActiveMatchup = useCallback(async () => {
    if (!leftSong || !rightSong) return;
    const text = buildActiveMatchupShareText(leftSong, rightSong, completedRounds, targetRounds);
    const res = await shareText('27 for 27 Beatles Duel', text);
    if (res === 'copied') showToast('Matchup copied to clipboard!');
  }, [leftSong, rightSong, completedRounds, targetRounds, showToast]);

  const handleShareWinnerReveal = useCallback(
    async (reveal: MatchWinnerRevealState) => {
      const text = buildMatchWinnerShareText(reveal);
      const res = await shareText('My 27 for 27 Pick', text);
      if (res === 'copied') showToast('Pick copied to clipboard!');
    },
    [showToast],
  );

  const handleShareTop27 = useCallback(async () => {
    if (top27.length === 0) return;
    const text = buildFinalePlaylistShareText(top27, completedRounds, latestYouTubeUrl);
    const res = await shareText('My 2027 Beatles Playlist (27 for 27)', text);
    if (res === 'copied') showToast('Top 27 share post copied to clipboard!');
  }, [top27, completedRounds, latestYouTubeUrl, showToast]);

  const handleCopyTracklist = useCallback(async () => {
    if (top27.length === 0) return;
    const ok = await copyToClipboard(buildPlainTracklist(top27, activeSessionTitle));
    showToast(ok ? 'Top 27 tracklist copied!' : 'Could not copy to clipboard.');
  }, [top27, activeSessionTitle, showToast]);

  // Delete session / playlist
  const handleDeleteSession = useCallback(
    async (sessionId: string) => {
      try {
        await firestoreRankingRepository.deleteSession(sessionId);
        if (activeSessionId === sessionId) {
          setActiveSessionId(null);
          setEligibleSongs([]);
          setLeftSong(null);
          setRightSong(null);
        }
        showToast('Session removed from cloud archive.');
      } catch (err) {
        showToast(
          `Could not delete session: ${err instanceof Error ? err.message : 'Unknown error'}`,
        );
      }
    },
    [activeSessionId, showToast],
  );

  const handleDeleteSavedPlaylist = useCallback(
    async (playlistId: string) => {
      try {
        await firestoreRankingRepository.deletePlaylist(playlistId);
        showToast('Saved playlist deleted.');
      } catch (err) {
        showToast(
          `Could not delete playlist: ${err instanceof Error ? err.message : 'Unknown error'}`,
        );
      }
    },
    [showToast],
  );

  // YouTube Music Audio-Only Playlist Export
  const handleStartYouTubeExport = useCallback(
    async (params: PendingYouTubeExportParams) => {
      if (top27.length === 0) return;
      lastExportParamsRef.current = params;
      previewAudioPlayer.stop(true);
      setYoutubeExportState({ kind: 'authorizing' });

      let accessToken: string;
      try {
        accessToken = await authorizeYouTubeAccess();
      } catch (err) {
        setYoutubeExportState({
          kind: 'error',
          message:
            err instanceof Error
              ? err.message
              : 'YouTube authorization was cancelled. Tap Retry to connect Google.',
          canRetry: true,
        });
        return;
      }

      setYoutubeExportState({ kind: 'creating_playlist' });

      try {
        const result = await youtubeMusicRepository.createTop27Playlist({
          accessToken,
          title: params.title,
          description: params.description,
          privacyStatus: params.privacyStatus,
          rankedTracks: top27,
          perSongPreferences: params.perSongPreferences,
          defaultPreference: params.defaultPreference,
          onProgress: (update) => {
            setYoutubeExportState({
              kind: 'adding_tracks',
              currentIndex: update.currentIndex,
              total: update.total,
              currentSongTitle: update.currentSongTitle,
              currentVersionPreference: update.currentVersionPreference,
              addedCount: update.addedCount,
              skippedTitles: update.skippedTitles,
            });
          },
        });

        setLatestYouTubeUrl(result.playlistUrl);
        setYoutubeExportState({
          kind: 'success',
          playlistId: result.playlistId,
          playlistUrl: result.playlistUrl,
          addedCount: result.addedCount,
          skippedTitles: result.skippedTitles,
        });

        // Attach YouTube playlist metadata to Firestore saved playlist
        const targetPlaylistId =
          latestSavedPlaylistId ?? (await saveTop27PlaylistToCloud(rankedSongs, completedRounds, true));
        if (targetPlaylistId) {
          const updatedEntries: RankedTrackEntryDoc[] = top27.map((r) => ({
            rank: r.rank,
            songId: r.song.id,
            title: getDisplayTitleWithVersion(r.song),
            album: r.song.album,
            year: r.song.year,
            elo: r.elo,
            wins: r.wins,
            losses: r.losses,
            ties: r.ties,
            youtubeVideoId: result.resolvedVideoIds[r.song.id] ?? null,
          }));
          void firestoreRankingRepository.attachYouTubePlaylist({
            playlistId: targetPlaylistId,
            youtubePlaylistId: result.playlistId,
            youtubeMusicUrl: result.playlistUrl,
            updatedTracks: updatedEntries,
          });
        }
      } catch (err) {
        const message =
          err instanceof Error ? err.message : 'Failed to create YouTube Music playlist.';
        if (message.includes('401') || message.toLowerCase().includes('expired')) {
          clearCachedYouTubeAccessToken();
        }
        setYoutubeExportState({
          kind: 'error',
          message,
          canRetry: true,
        });
      }
    },
    [top27, latestSavedPlaylistId, saveTop27PlaylistToCloud, rankedSongs, completedRounds],
  );

  const handleRetryYouTubeExport = useCallback(() => {
    if (lastExportParamsRef.current) {
      void handleStartYouTubeExport(lastExportParamsRef.current);
    } else {
      setYoutubeExportState({ kind: 'idle' });
    }
  }, [handleStartYouTubeExport]);

  return {
    // Launch & Auth
    showLaunchScreen,
    dismissLaunchScreen: () => setShowLaunchScreen(false),
    user,
    authReady,
    isSigningIn,
    authError,
    handleGoogleSignIn,
    handleSignOut,

    // Navigation & Overlays
    activeTab,
    setActiveTab: (tab: AppTab) => {
      previewAudioPlayer.stop(true);
      setActiveTab(tab);
    },
    activePhaseIntroCurtain,
    dismissPhaseIntroCurtain: () => setActivePhaseIntroCurtain(null),
    showFinaleOverlay,
    openFinaleOverlay: () => {
      previewAudioPlayer.stop(true);
      setShowFinaleOverlay(true);
    },
    exploreTop27FromFinale: () => {
      setShowFinaleOverlay(false);
      setActiveTab('top27');
    },
    toastMessage,

    // Studio & Sessions
    config,
    setConfig,
    activeSessionId,
    activeSessionTitle,
    activeConfig,
    catalogSummary: getCatalogSummaryLabel(activeConfig),
    savedSessions,
    isLoadingSessions,
    startNewSession,
    resumeSavedSession: (doc: RankingSessionDoc) => hydrateSession(doc, true),
    handleDeleteSession,

    // Duel State
    leftSong,
    rightSong,
    completedRounds,
    targetRounds,
    ratedSongsCount,
    totalCatalogCount: eligibleSongs.length,
    confidencePercent,
    currentPhase,
    phaseTransitionBanner,
    canUndo: undoStack.length > 0,
    isSaving,
    playbackState,
    mediaBySongId,
    lastMovements,
    top3Leaders,
    winnerReveal,
    handleVote,
    handleUndo,
    handleSaveCloud: () => void persistSessionToCloud(undefined, false),
    handleTogglePreview,
    handlePlayFullSong,
    handleNextMatchFromReveal,
    handleShareActiveMatchup,
    handleShareWinnerReveal,

    // Top 27 & Export
    rankedSongs,
    top27,
    savedPlaylists,
    latestYouTubeUrl,
    youtubeExportState,
    handleSaveTop27Playlist: () => void saveTop27PlaylistToCloud(undefined, undefined, false),
    handleShareTop27,
    handleCopyTracklist,
    handleStartYouTubeExport,
    dismissYouTubeExport: () => setYoutubeExportState({ kind: 'idle' }),
    handleRetryYouTubeExport,
    handleDeleteSavedPlaylist,
  };
}
