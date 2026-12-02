export enum CatalogGroup {
  OFFICIAL_ALBUMS = 'OFFICIAL_ALBUMS',
  PAST_MASTERS = 'PAST_MASTERS',
  ANTHOLOGY = 'ANTHOLOGY',
  LOVE = 'LOVE',
  LIVE_AT_BBC = 'LIVE_AT_BBC',
}

export const CATALOG_GROUP_LABELS: Record<CatalogGroup, string> = {
  [CatalogGroup.OFFICIAL_ALBUMS]: '1962–1970 Studio Albums',
  [CatalogGroup.PAST_MASTERS]: 'Past Masters Singles',
  [CatalogGroup.ANTHOLOGY]: 'Anthology',
  [CatalogGroup.LOVE]: 'Love',
  [CatalogGroup.LIVE_AT_BBC]: 'Live at the BBC',
};

export enum SleevePaletteKey {
  GOLD = 'GOLD',
  CRIMSON = 'CRIMSON',
  TEAL = 'TEAL',
  FOREST = 'FOREST',
  INDIGO = 'INDIGO',
  AMBER = 'AMBER',
  PLUM = 'PLUM',
  OBSIDIAN = 'OBSIDIAN',
}

export interface BeatlesSong {
  id: string;
  canonicalSongKey: string;
  title: string;
  versionLabel: string;
  album: string;
  year: number;
  catalogGroup: CatalogGroup;
  era: string;
  isPrimaryVersion: boolean;
  triviaFact: string;
  searchQuery: string;
  paletteKey: SleevePaletteKey;
}

export function getDisplayTitleWithVersion(song: BeatlesSong): string {
  return song.versionLabel.trim().length === 0
    ? song.title
    : `${song.title} (${song.versionLabel})`;
}

export interface TrackMediaMetadata {
  songId: string;
  artworkUrl: string | null;
  previewUrl: string | null;
  isLoaded: boolean;
}

export interface PreviewPlaybackState {
  playingSongId: string | null;
  isBuffering: boolean;
  isPlaying: boolean;
  elapsedMs: number;
  durationMs: number;
  isFadingOut: boolean;
  errorMessage: string | null;
}

export const INITIAL_PREVIEW_PLAYBACK_STATE: PreviewPlaybackState = {
  playingSongId: null,
  isBuffering: false,
  isPlaying: false,
  elapsedMs: 0,
  durationMs: 25_000,
  isFadingOut: false,
  errorMessage: null,
};

export function getPreviewProgressFraction(state: PreviewPlaybackState): number {
  if (state.durationMs <= 0) return 0;
  return Math.max(0, Math.min(1, state.elapsedMs / state.durationMs));
}

export enum RankingPhase {
  EARLY_SIXTIES = 'EARLY_SIXTIES',
  BEATLEMANIA = 'BEATLEMANIA',
  PSYCHEDELIC = 'PSYCHEDELIC',
  WHITE_ALBUM = 'WHITE_ALBUM',
  LATE_SIXTIES = 'LATE_SIXTIES',
}

export interface RankingPhaseMeta {
  phase: RankingPhase;
  phaseNumber: number;
  romanNumeral: string;
  label: string;
  sideLabel: string;
  yearsLabel: string;
  subtitle: string;
}

export const RANKING_PHASES_LIST: RankingPhaseMeta[] = [
  {
    phase: RankingPhase.EARLY_SIXTIES,
    phaseNumber: 1,
    romanNumeral: 'I',
    label: "Early '60s",
    sideLabel: 'ERA I',
    yearsLabel: '1962–1963',
    subtitle: 'Monochrome Cavern & Liverpool beginnings',
  },
  {
    phase: RankingPhase.BEATLEMANIA,
    phaseNumber: 2,
    romanNumeral: 'II',
    label: 'Beatlemania',
    sideLabel: 'ERA II',
    yearsLabel: '1964–1965',
    subtitle: 'Big stadiums, TV lights & roaring crowds',
  },
  {
    phase: RankingPhase.PSYCHEDELIC,
    phaseNumber: 3,
    romanNumeral: 'III',
    label: 'Psychedelic',
    sideLabel: 'ERA III',
    yearsLabel: '1966–1967',
    subtitle: 'Sgt. Pepper & Magical Mystery Technicolor',
  },
  {
    phase: RankingPhase.WHITE_ALBUM,
    phaseNumber: 4,
    romanNumeral: 'IV',
    label: 'White Album',
    sideLabel: 'ERA IV',
    yearsLabel: '1968',
    subtitle: 'Minimalist pure white studio clarity',
  },
  {
    phase: RankingPhase.LATE_SIXTIES,
    phaseNumber: 5,
    romanNumeral: 'V',
    label: "Late '60s",
    sideLabel: 'ERA V',
    yearsLabel: '1969–1970',
    subtitle: 'Somber autumn color & Abbey Road twilight',
  },
];

export const RANKING_PHASE_META: Record<RankingPhase, RankingPhaseMeta> = {
  [RankingPhase.EARLY_SIXTIES]: RANKING_PHASES_LIST[0],
  [RankingPhase.BEATLEMANIA]: RANKING_PHASES_LIST[1],
  [RankingPhase.PSYCHEDELIC]: RANKING_PHASES_LIST[2],
  [RankingPhase.WHITE_ALBUM]: RANKING_PHASES_LIST[3],
  [RankingPhase.LATE_SIXTIES]: RANKING_PHASES_LIST[4],
};

export enum DuelOutcome {
  LEFT_WINS = 'LEFT_WINS',
  RIGHT_WINS = 'RIGHT_WINS',
  LOVE_BOTH = 'LOVE_BOTH',
  MEHH = 'MEHH',
}

export interface RankedSong {
  rank: number;
  song: BeatlesSong;
  elo: number;
  wins: number;
  losses: number;
  ties: number;
}

export interface SongVoteMovement {
  song: BeatlesSong;
  previousRank: number;
  newRank: number;
  previousElo: number;
  newElo: number;
}

export function getRankDelta(movement: SongVoteMovement): number {
  return movement.previousRank - movement.newRank;
}

export function getEloDelta(movement: SongVoteMovement): number {
  return Math.round((movement.newElo - movement.previousElo) * 10) / 10;
}

export interface MatchWinnerRevealState {
  winnerSong: BeatlesSong;
  loserSong: BeatlesSong;
  leftMovement: SongVoteMovement;
  rightMovement: SongVoteMovement;
  outcome: DuelOutcome;
  winnerNewElo: number;
  winnerEstimatedRank: number;
  completedRounds: number;
  targetRounds: number;
  ratedSongsCount: number;
  totalCatalogCount: number;
  isFinalRoundJustCompleted: boolean;
}

export function isMutualRevealOutcome(state: MatchWinnerRevealState): boolean {
  return state.outcome === DuelOutcome.LOVE_BOTH || state.outcome === DuelOutcome.MEHH;
}

export function getRevealRemainingRounds(state: MatchWinnerRevealState): number {
  return Math.max(0, state.targetRounds - state.completedRounds);
}

export function getRevealWinnerMovement(state: MatchWinnerRevealState): SongVoteMovement {
  return state.winnerSong.id === state.leftMovement.song.id
    ? state.leftMovement
    : state.rightMovement;
}

export function getRevealLoserMovement(state: MatchWinnerRevealState): SongVoteMovement {
  return state.loserSong.id === state.rightMovement.song.id
    ? state.rightMovement
    : state.leftMovement;
}

export enum SessionStatus {
  IN_PROGRESS = 'IN_PROGRESS',
  COMPLETED = 'COMPLETED',
}

export function parseSessionStatus(raw: string | null | undefined): SessionStatus {
  return raw === SessionStatus.COMPLETED ? SessionStatus.COMPLETED : SessionStatus.IN_PROGRESS;
}

export enum YouTubeVersionPreference {
  MOST_RECENT = 'MOST_RECENT',
  REMASTERED = 'REMASTERED',
  MONO = 'MONO',
}

export const YOUTUBE_VERSION_META: Record<
  YouTubeVersionPreference,
  { label: string; shortLabel: string }
> = {
  [YouTubeVersionPreference.MOST_RECENT]: { label: 'Most Recent', shortLabel: 'Latest' },
  [YouTubeVersionPreference.REMASTERED]: { label: 'Remastered', shortLabel: 'Remaster' },
  [YouTubeVersionPreference.MONO]: { label: 'Mono', shortLabel: 'Mono' },
};

export type YouTubeExportState =
  | { kind: 'idle' }
  | { kind: 'authorizing' }
  | { kind: 'creating_playlist' }
  | {
      kind: 'adding_tracks';
      currentIndex: number;
      total: number;
      currentSongTitle: string;
      currentVersionPreference: YouTubeVersionPreference;
      addedCount: number;
      skippedTitles: string[];
    }
  | {
      kind: 'success';
      playlistId: string;
      playlistUrl: string;
      addedCount: number;
      skippedTitles: string[];
    }
  | {
      kind: 'error';
      message: string;
      canRetry: boolean;
    };
