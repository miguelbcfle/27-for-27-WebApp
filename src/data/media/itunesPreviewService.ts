import {
  BeatlesSong,
  CatalogGroup,
  TrackMediaMetadata,
} from '../../domain/model/beatlesModels';

export interface ItunesTrackItem {
  artistName?: string;
  trackName?: string;
  collectionName?: string;
  previewUrl?: string;
  artworkUrl100?: string;
}

interface ItunesSearchResponse {
  resultCount?: number;
  results?: ItunesTrackItem[];
}

const NON_BEATLES_TOKENS = [
  'tribute',
  'karaoke',
  'in the style of',
  'made famous',
  'lullaby',
  'philharmonic',
  'symphony orchestra',
  'vitamin string',
  'string quartet',
  'cover band',
  'soundalike',
  'backing track',
  'piano version',
  'music box',
];

const METADATA_SUFFIX_KEYWORDS = [
  'remaster',
  'remix',
  'mix',
  'mono',
  'stereo',
  'anthology',
  'live at the bbc',
  'ed sullivan',
  'sullivan',
  'live on',
  'bbc',
  'take ',
  'takes ',
  'demo',
  'version',
  'session',
  'esher',
  'edit',
  'single',
  'naked',
  'super deluxe',
  'deluxe',
  'love',
  'speech',
  '2009',
  '2013',
  '2015',
  '2017',
  '2018',
  '2019',
  '2020',
  '2021',
  '2022',
  '2023',
  '2024',
  '2025',
  '2026',
];

const PAREN_OR_BRACKET_SUFFIX = /\s*[([]([^)\]]+)[)\]]\s*$/;
const DASH_METADATA_SUFFIX = /\s+-\s+(.+)$/;

export const ItunesTrackMatcher = {
  normalize(input: string): string {
    return input
      .toLowerCase()
      .replace(/é/g, 'e')
      .replace(/ü/g, 'u')
      .replace(/ö/g, 'o')
      .replace(/ä/g, 'a')
      .replace(/&/g, ' and ')
      .replace(/'/g, '')
      .replace(/’/g, '')
      .replace(/\./g, '')
      .replace(/-/g, ' ')
      .replace(/\//g, ' ')
      .replace(/[^a-z0-9 ]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  },

  isAuthenticBeatlesArtist(artistName?: string, collectionName?: string): boolean {
    if (!artistName) return false;
    const artist = this.normalize(artistName);
    const collection = this.normalize(collectionName ?? '');
    if (NON_BEATLES_TOKENS.some((tok) => artist.includes(tok) || collection.includes(tok))) {
      return false;
    }
    return (
      artist === 'the beatles' ||
      artist === 'beatles' ||
      artist.startsWith('the beatles ') ||
      artist.includes('the beatles') ||
      artist.includes('quarrymen') ||
      (artist.includes('tony sheridan') &&
        (artist.includes('beat') ||
          collection.includes('anthology') ||
          collection.includes('beatles')))
    );
  },

  isMetadataAnnotation(text: string): boolean {
    const lower = text.toLowerCase();
    if (
      lower.includes('reprise') ||
      lower.includes("she's so heavy") ||
      lower.includes('shes so heavy') ||
      lower.includes('this bird has flown') ||
      lower.includes('go to him') ||
      lower.includes('look up the number') ||
      lower.includes("that's what i want") ||
      lower.includes('thats what i want')
    ) {
      return false;
    }
    return METADATA_SUFFIX_KEYWORDS.some((kw) => lower.includes(kw));
  },

  stripMetadataSuffixes(rawTitle: string): string {
    let current = rawTitle.trim();
    for (let i = 0; i < 4; i += 1) {
      let changed = false;
      const parenMatch = PAREN_OR_BRACKET_SUFFIX.exec(current);
      if (parenMatch && this.isMetadataAnnotation(parenMatch[1])) {
        current = current.slice(0, parenMatch.index).trim();
        changed = true;
      }
      const dashMatch = DASH_METADATA_SUFFIX.exec(current);
      if (dashMatch && this.isMetadataAnnotation(dashMatch[1])) {
        current = current.slice(0, dashMatch.index).trim();
        changed = true;
      }
      if (!changed) break;
    }
    return current;
  },

  stripAllParentheticals(raw: string): string {
    return raw.replace(/\s*[([][^)\]]*[)\]]/g, ' ').trim();
  },

  matchesTitle(songTitle: string, candidateTrackName?: string): boolean {
    if (!candidateTrackName || candidateTrackName.trim().length === 0) return false;

    const targetHasSlash = songTitle.includes('/');
    const candidateCleanRaw = this.stripMetadataSuffixes(candidateTrackName);
    const candidateHasSlash = candidateCleanRaw.includes('/');
    if (targetHasSlash !== candidateHasSlash) return false;

    const targetNorm = this.normalize(this.stripMetadataSuffixes(songTitle));
    const candidateNorm = this.normalize(candidateCleanRaw);
    if (!targetNorm || !candidateNorm) return false;

    const targetIsReprise = targetNorm.includes('reprise');
    const candidateIsReprise = candidateNorm.includes('reprise');
    if (targetIsReprise !== candidateIsReprise) return false;

    if (candidateNorm === targetNorm) return true;

    const targetCore = this.normalize(this.stripAllParentheticals(songTitle));
    const candidateCore = this.normalize(this.stripAllParentheticals(candidateCleanRaw));
    if (targetCore.length > 0 && candidateCore === targetCore) {
      if (!targetIsReprise && !candidateIsReprise) return true;
    }
    return false;
  },

  selectBestMatch(song: BeatlesSong, candidates: ItunesTrackItem[]): ItunesTrackItem | null {
    const verified = candidates.filter(
      (item) =>
        this.isAuthenticBeatlesArtist(item.artistName, item.collectionName) &&
        this.matchesTitle(song.title, item.trackName),
    );
    if (verified.length === 0) return null;

    const targetAlbumNorm = this.normalize(song.album)
      .replace('white album', '')
      .replace('on air', '')
      .trim();
    const targetVersionNorm = this.normalize(song.versionLabel);

    let bestItem: ItunesTrackItem = verified[0];
    let bestScore = Number.NEGATIVE_INFINITY;

    for (const item of verified) {
      let score = 0;
      const trackLower = (item.trackName ?? '').toLowerCase();
      const albumNorm = this.normalize(item.collectionName ?? '');

      if (
        this.normalize(this.stripMetadataSuffixes(item.trackName ?? '')) ===
        this.normalize(this.stripMetadataSuffixes(song.title))
      ) {
        score += 40;
      }

      if (
        targetAlbumNorm.length > 0 &&
        (albumNorm.includes(targetAlbumNorm) || targetAlbumNorm.includes(albumNorm))
      ) {
        score += 65;
      }

      const isAnthologyTrack =
        albumNorm.includes('anthology') ||
        trackLower.includes('anthology') ||
        trackLower.includes('take ');
      const isBbcTrack =
        albumNorm.includes('bbc') ||
        trackLower.includes('bbc') ||
        trackLower.includes('live at the bbc');
      const isLoveTrack =
        albumNorm === 'love' || albumNorm.startsWith('love ') || albumNorm.includes('love ');
      const isPastMasters = albumNorm.includes('past masters');

      switch (song.catalogGroup) {
        case CatalogGroup.OFFICIAL_ALBUMS:
          if (isAnthologyTrack) score -= 50;
          if (isBbcTrack) score -= 50;
          if (isLoveTrack) score -= 45;
          if (trackLower.includes('remaster') || trackLower.includes('mix')) score += 15;
          if (albumNorm.includes('super deluxe') || albumNorm.includes('deluxe')) score -= 5;
          break;
        case CatalogGroup.PAST_MASTERS:
          if (isPastMasters) score += 60;
          if (isAnthologyTrack) score -= 45;
          if (isBbcTrack) score -= 45;
          if (isLoveTrack) score -= 40;
          break;
        case CatalogGroup.ANTHOLOGY:
          score += isAnthologyTrack ? 65 : -25;
          break;
        case CatalogGroup.LIVE_AT_BBC:
          score += isBbcTrack ? 65 : -25;
          break;
        case CatalogGroup.LOVE:
          score += isLoveTrack ? 65 : -25;
          break;
      }

      if (targetVersionNorm.length > 0) {
        const versionWords = targetVersionNorm.split(' ').filter((w) => w.length >= 3);
        const matchedWords = versionWords.filter(
          (w) => this.normalize(trackLower).includes(w) || albumNorm.includes(w),
        ).length;
        score += matchedWords * 12;
      }

      if (item.previewUrl && item.previewUrl.trim().length > 0) score += 30;
      if (item.artworkUrl100 && item.artworkUrl100.trim().length > 0) score += 10;

      if (score > bestScore) {
        bestScore = score;
        bestItem = item;
      }
    }

    return bestItem;
  },
};

const STORAGE_PREFIX = 'beatles27_itunes_v1_';
const CACHE_TTL_MS = 24 * 60 * 60 * 1000;

interface CachedEntry {
  savedAt: number;
  metadata: TrackMediaMetadata;
}

function searchItunesJsonp(term: string, limit = 25): Promise<ItunesTrackItem[]> {
  return new Promise((resolve) => {
    const callbackName = `__itunesCb_${Date.now()}_${Math.floor(Math.random() * 100_000)}`;
    const script = document.createElement('script');
    const win = window as unknown as Record<string, unknown>;
    let settled = false;

    const cleanup = () => {
      if (settled) return;
      settled = true;
      delete win[callbackName];
      script.remove();
    };

    const timeout = window.setTimeout(() => {
      cleanup();
      resolve([]);
    }, 8000);

    win[callbackName] = (data: ItunesSearchResponse) => {
      window.clearTimeout(timeout);
      cleanup();
      resolve(Array.isArray(data?.results) ? data.results : []);
    };

    const params = new URLSearchParams({
      term,
      media: 'music',
      entity: 'song',
      limit: String(limit),
      callback: callbackName,
    });
    script.src = `https://itunes.apple.com/search?${params.toString()}`;
    script.async = true;
    script.onerror = () => {
      window.clearTimeout(timeout);
      cleanup();
      resolve([]);
    };
    document.head.appendChild(script);
  });
}

export class ItunesMediaRepository {
  private readonly cache = new Map<string, TrackMediaMetadata>();
  private readonly inflight = new Map<string, Promise<TrackMediaMetadata>>();

  getCached(songId: string): TrackMediaMetadata | undefined {
    const mem = this.cache.get(songId);
    if (mem) return mem;
    const disk = this.readDiskCache(songId);
    if (disk) {
      this.cache.set(songId, disk);
      return disk;
    }
    return undefined;
  }

  private readDiskCache(songId: string): TrackMediaMetadata | null {
    try {
      const raw = localStorage.getItem(`${STORAGE_PREFIX}${songId}`);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as CachedEntry;
      if (!parsed || typeof parsed.savedAt !== 'number') return null;
      if (Date.now() - parsed.savedAt > CACHE_TTL_MS) return null;
      return parsed.metadata;
    } catch {
      return null;
    }
  }

  private writeDiskCache(songId: string, metadata: TrackMediaMetadata): void {
    try {
      const entry: CachedEntry = { savedAt: Date.now(), metadata };
      localStorage.setItem(`${STORAGE_PREFIX}${songId}`, JSON.stringify(entry));
    } catch {
      // Ignore storage quota errors
    }
  }

  async fetchMetadata(song: BeatlesSong): Promise<TrackMediaMetadata> {
    const existing = this.getCached(song.id);
    if (existing) return existing;

    const pending = this.inflight.get(song.id);
    if (pending) return pending;

    const work = this.performFetch(song).finally(() => {
      this.inflight.delete(song.id);
    });
    this.inflight.set(song.id, work);
    return work;
  }

  private async performFetch(song: BeatlesSong): Promise<TrackMediaMetadata> {
    const candidates: ItunesTrackItem[] = [];

    // Pass 1: Clean title-focused query
    candidates.push(...(await this.safeSearch(`The Beatles ${song.title}`)));

    // Pass 2: Collection hint for post-breakup / Past Masters or alternate takes
    const collectionHint =
      song.catalogGroup === CatalogGroup.ANTHOLOGY
        ? 'Anthology'
        : song.catalogGroup === CatalogGroup.LIVE_AT_BBC
          ? 'BBC'
          : song.catalogGroup === CatalogGroup.LOVE
            ? 'Love'
            : song.catalogGroup === CatalogGroup.PAST_MASTERS
              ? 'Past Masters'
              : '';

    const initialMatch = ItunesTrackMatcher.selectBestMatch(song, candidates);
    if (collectionHint.length > 0 && (!initialMatch || !song.isPrimaryVersion)) {
      candidates.push(...(await this.safeSearch(`The Beatles ${song.title} ${collectionHint}`)));
    }

    // Pass 3: Quarrymen / early Hamburg cuts
    if (!ItunesTrackMatcher.selectBestMatch(song, candidates)) {
      candidates.push(...(await this.safeSearch(song.title)));
    }

    const best = ItunesTrackMatcher.selectBestMatch(song, candidates);
    const resolved: TrackMediaMetadata = best
      ? {
          songId: song.id,
          artworkUrl:
            best.artworkUrl100
              ?.replace('100x100bb', '600x600bb')
              .replace('100x100', '600x600') ?? null,
          previewUrl: best.previewUrl ?? null,
          isLoaded: true,
        }
      : {
          songId: song.id,
          artworkUrl: null,
          previewUrl: null,
          isLoaded: true,
        };

    this.cache.set(song.id, resolved);
    if (resolved.artworkUrl || resolved.previewUrl) {
      this.writeDiskCache(song.id, resolved);
    }
    return resolved;
  }

  private async safeSearch(term: string): Promise<ItunesTrackItem[]> {
    const params = new URLSearchParams({
      term,
      media: 'music',
      entity: 'song',
      limit: '25',
    });
    try {
      const res = await fetch(`https://itunes.apple.com/search?${params.toString()}`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = (await res.json()) as ItunesSearchResponse;
      return Array.isArray(data.results) ? data.results : [];
    } catch {
      // Fallback to JSONP if browser/network blocks CORS on iTunes Search API
      return searchItunesJsonp(term, 25);
    }
  }
}

export const itunesMediaRepository = new ItunesMediaRepository();
