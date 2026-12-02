import {
  BeatlesSong,
  CatalogGroup,
  RankingPhase,
  SleevePaletteKey,
} from '../../domain/model/beatlesModels';
import { assetUrl } from '../../ui/util/assetUrl';
import { itunesMediaRepository } from './itunesPreviewService';

export enum IntroAudioCueId {
  LAUNCH = 'LAUNCH',
  PHASE_1 = 'PHASE_1',
  PHASE_2 = 'PHASE_2',
  PHASE_3 = 'PHASE_3',
  PHASE_4 = 'PHASE_4',
  PHASE_5 = 'PHASE_5',
}

export interface IntroAudioCueSpec {
  id: IntroAudioCueId;
  localAssetUrl?: string;
  songTitle: string;
  editionSubtitle: string;
  timestampBadge: string;
  startOffsetMs: number;
  durationMs: number;
  fadeOutWindowMs: number;
  fallbackToTailWindow: boolean;
  fallbackLookupSong: BeatlesSong;
}

export interface ResolvedIntroPlaybackWindow {
  seekToMs: number;
  playDurationMs: number;
  fadeOutWindowMs: number;
}

export type ResolvedIntroAudioSource =
  | { kind: 'local'; url: string }
  | { kind: 'remote'; url: string; fromDiskCache: boolean }
  | { kind: 'unavailable' };

export const LAUNCH_INTRO_CUE: IntroAudioCueSpec = {
  id: IntroAudioCueId.LAUNCH,
  localAssetUrl: assetUrl('audio/intro_launch.mp3'),
  songTitle: 'I Saw Her Standing There',
  editionSubtitle: 'Please Please Me (1963)',
  timestampBadge: '0:00 – 0:05',
  startOffsetMs: 0,
  durationMs: 5_000,
  fadeOutWindowMs: 1_500,
  fallbackToTailWindow: false,
  fallbackLookupSong: {
    id: 'intro_cue_launch_saw_her_standing_there',
    canonicalSongKey: 'i_saw_her_standing_there',
    title: 'I Saw Her Standing There',
    versionLabel: '',
    album: 'Please Please Me',
    year: 1963,
    catalogGroup: CatalogGroup.OFFICIAL_ALBUMS,
    era: "Early '60s",
    isPrimaryVersion: true,
    triviaFact: '',
    searchQuery: 'The Beatles I Saw Her Standing There',
    paletteKey: SleevePaletteKey.GOLD,
  },
};

export const PHASE_INTRO_CUES: Record<RankingPhase, IntroAudioCueSpec> = {
  [RankingPhase.EARLY_SIXTIES]: {
    id: IntroAudioCueId.PHASE_1,
    songTitle: 'In Spite of All the Danger',
    editionSubtitle: 'Anthology 1 (1958)',
    timestampBadge: '0:00 – 0:10',
    startOffsetMs: 0,
    durationMs: 10_000,
    fadeOutWindowMs: 2_200,
    fallbackToTailWindow: false,
    fallbackLookupSong: {
      id: 'intro_cue_phase1_in_spite_of_all_the_danger',
      canonicalSongKey: 'in_spite_of_all_the_danger',
      title: 'In Spite of All the Danger',
      versionLabel: 'Anthology 1',
      album: 'Anthology 1',
      year: 1995,
      catalogGroup: CatalogGroup.ANTHOLOGY,
      era: "Early '60s",
      isPrimaryVersion: false,
      triviaFact: '',
      searchQuery: 'The Beatles In Spite of All the Danger Anthology 1',
      paletteKey: SleevePaletteKey.OBSIDIAN,
    },
  },
  [RankingPhase.BEATLEMANIA]: {
    id: IntroAudioCueId.PHASE_2,
    songTitle: 'All My Loving',
    editionSubtitle: 'Live from The Ed Sullivan Show · Anthology 1',
    timestampBadge: '0:00 – 0:10',
    startOffsetMs: 0,
    durationMs: 10_000,
    fadeOutWindowMs: 2_200,
    fallbackToTailWindow: false,
    fallbackLookupSong: {
      id: 'intro_cue_phase2_all_my_loving_ed_sullivan',
      canonicalSongKey: 'all_my_loving',
      title: 'All My Loving',
      versionLabel: 'Live Ed Sullivan Anthology 1',
      album: 'Anthology 1',
      year: 1995,
      catalogGroup: CatalogGroup.ANTHOLOGY,
      era: 'Beatlemania',
      isPrimaryVersion: false,
      triviaFact: '',
      searchQuery: 'The Beatles All My Loving Live Ed Sullivan Anthology 1',
      paletteKey: SleevePaletteKey.INDIGO,
    },
  },
  [RankingPhase.PSYCHEDELIC]: {
    id: IntroAudioCueId.PHASE_3,
    songTitle: "Sgt. Pepper's Lonely Hearts Club Band",
    editionSubtitle: "Sgt. Pepper's Lonely Hearts Club Band (1967)",
    timestampBadge: '0:00 – 0:10',
    startOffsetMs: 0,
    durationMs: 10_000,
    fadeOutWindowMs: 2_200,
    fallbackToTailWindow: false,
    fallbackLookupSong: {
      id: 'intro_cue_phase3_sgt_peppers',
      canonicalSongKey: 'sgt_peppers_lonely_hearts_club_band',
      title: "Sgt. Pepper's Lonely Hearts Club Band",
      versionLabel: '',
      album: "Sgt. Pepper's Lonely Hearts Club Band",
      year: 1967,
      catalogGroup: CatalogGroup.OFFICIAL_ALBUMS,
      era: 'Psychedelic',
      isPrimaryVersion: true,
      triviaFact: '',
      searchQuery: "The Beatles Sgt. Pepper's Lonely Hearts Club Band",
      paletteKey: SleevePaletteKey.CRIMSON,
    },
  },
  [RankingPhase.WHITE_ALBUM]: {
    id: IntroAudioCueId.PHASE_4,
    songTitle: 'Blackbird',
    editionSubtitle: 'The Beatles (White Album, 1968)',
    timestampBadge: '0:00 – 0:10',
    startOffsetMs: 0,
    durationMs: 10_000,
    fadeOutWindowMs: 2_200,
    fallbackToTailWindow: false,
    fallbackLookupSong: {
      id: 'intro_cue_phase4_blackbird',
      canonicalSongKey: 'blackbird',
      title: 'Blackbird',
      versionLabel: '',
      album: 'The Beatles (White Album)',
      year: 1968,
      catalogGroup: CatalogGroup.OFFICIAL_ALBUMS,
      era: 'White Album',
      isPrimaryVersion: true,
      triviaFact: '',
      searchQuery: 'The Beatles Blackbird',
      paletteKey: SleevePaletteKey.OBSIDIAN,
    },
  },
  [RankingPhase.LATE_SIXTIES]: {
    id: IntroAudioCueId.PHASE_5,
    songTitle: 'The End',
    editionSubtitle: 'Abbey Road (1969)',
    timestampBadge: '1:34 – 1:50',
    startOffsetMs: 94_000,
    durationMs: 16_000,
    fadeOutWindowMs: 2_500,
    fallbackToTailWindow: true,
    fallbackLookupSong: {
      id: 'intro_cue_phase5_the_end',
      canonicalSongKey: 'the_end',
      title: 'The End',
      versionLabel: '',
      album: 'Abbey Road',
      year: 1969,
      catalogGroup: CatalogGroup.OFFICIAL_ALBUMS,
      era: "Late '60s",
      isPrimaryVersion: true,
      triviaFact: '',
      searchQuery: 'The Beatles The End Abbey Road',
      paletteKey: SleevePaletteKey.FOREST,
    },
  },
};

export function cueForPhase(phase: RankingPhase): IntroAudioCueSpec {
  return PHASE_INTRO_CUES[phase];
}

export function computeIntroPlaybackWindow(
  cue: IntroAudioCueSpec,
  trackDurationMs: number,
  isLocalClip: boolean,
): ResolvedIntroPlaybackWindow {
  let seekMs = 0;
  let playDurationMs = cue.durationMs;

  if (cue.startOffsetMs > 0) {
    if (trackDurationMs >= cue.startOffsetMs + 4_000) {
      seekMs = cue.startOffsetMs;
      playDurationMs = Math.min(cue.durationMs, trackDurationMs - cue.startOffsetMs);
    } else if (isLocalClip && trackDurationMs > 0) {
      seekMs = 0;
      playDurationMs = Math.min(cue.durationMs, trackDurationMs);
    } else if (cue.fallbackToTailWindow && trackDurationMs > cue.durationMs) {
      seekMs = Math.max(0, trackDurationMs - cue.durationMs);
      playDurationMs = cue.durationMs;
    } else {
      seekMs = 0;
      playDurationMs =
        trackDurationMs > 0 ? Math.min(cue.durationMs, trackDurationMs) : cue.durationMs;
    }
  } else {
    seekMs = 0;
    playDurationMs =
      trackDurationMs > 0 ? Math.min(cue.durationMs, trackDurationMs) : cue.durationMs;
  }

  const safeDuration = Math.max(1_000, playDurationMs);
  const safeFade = Math.max(500, Math.min(cue.fadeOutWindowMs, Math.floor(safeDuration / 2)));

  return {
    seekToMs: seekMs,
    playDurationMs: safeDuration,
    fadeOutWindowMs: safeFade,
  };
}

const INTRO_CACHE_PREFIX = 'beatles27_intro_url_';
const INTRO_TTL_MS = 24 * 60 * 60 * 1000;

class IntroAudioResolverImpl {
  private readonly memCache = new Map<IntroAudioCueId, string>();

  invalidateCachedUrl(cue: IntroAudioCueSpec): void {
    this.memCache.delete(cue.id);
    try {
      localStorage.removeItem(`${INTRO_CACHE_PREFIX}${cue.id}`);
    } catch {
      // Ignore storage errors
    }
  }

  private readDiskUrl(cue: IntroAudioCueSpec): string | null {
    try {
      const raw = localStorage.getItem(`${INTRO_CACHE_PREFIX}${cue.id}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as { url?: string; savedAt?: number };
      if (!parsed.url || typeof parsed.savedAt !== 'number') return null;
      if (Date.now() - parsed.savedAt > INTRO_TTL_MS) return null;
      return parsed.url;
    } catch {
      return null;
    }
  }

  private writeDiskUrl(cue: IntroAudioCueSpec, url: string): void {
    try {
      localStorage.setItem(
        `${INTRO_CACHE_PREFIX}${cue.id}`,
        JSON.stringify({ url, savedAt: Date.now() }),
      );
    } catch {
      // Ignore storage errors
    }
  }

  async resolve(
    cue: IntroAudioCueSpec,
    forceRefresh = false,
  ): Promise<ResolvedIntroAudioSource> {
    if (cue.localAssetUrl) {
      return { kind: 'local', url: cue.localAssetUrl };
    }
    if (!forceRefresh) {
      const mem = this.memCache.get(cue.id);
      if (mem) return { kind: 'remote', url: mem, fromDiskCache: false };
      const disk = this.readDiskUrl(cue);
      if (disk) {
        this.memCache.set(cue.id, disk);
        return { kind: 'remote', url: disk, fromDiskCache: true };
      }
    }

    const metadata = await itunesMediaRepository.fetchMetadata(cue.fallbackLookupSong);
    if (metadata.previewUrl) {
      this.memCache.set(cue.id, metadata.previewUrl);
      this.writeDiskUrl(cue, metadata.previewUrl);
      return { kind: 'remote', url: metadata.previewUrl, fromDiskCache: false };
    }
    return { kind: 'unavailable' };
  }

  async prewarm(cue: IntroAudioCueSpec): Promise<void> {
    if (cue.localAssetUrl) return;
    if (this.memCache.has(cue.id)) return;
    if (this.readDiskUrl(cue)) return;
    try {
      await this.resolve(cue);
    } catch {
      // Silent prewarm failure
    }
  }
}

export const introAudioResolver = new IntroAudioResolverImpl();
