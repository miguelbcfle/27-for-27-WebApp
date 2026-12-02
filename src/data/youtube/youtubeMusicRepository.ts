import {
  BeatlesSong,
  CatalogGroup,
  getDisplayTitleWithVersion,
  RankedSong,
  YouTubeVersionPreference,
} from '../../domain/model/beatlesModels';

export interface YouTubeSearchItem {
  id?: { videoId?: string };
  snippet?: {
    title?: string;
    description?: string;
    channelTitle?: string;
    publishedAt?: string;
  };
}

interface YouTubeSearchResponse {
  items?: YouTubeSearchItem[];
}

interface YouTubePlaylistCreateResponse {
  id: string;
}

export interface YouTubeExportProgressUpdate {
  currentIndex: number;
  total: number;
  currentSongTitle: string;
  currentVersionPreference: YouTubeVersionPreference;
  addedCount: number;
  skippedTitles: string[];
}

export interface YouTubeExportCompleted {
  playlistId: string;
  playlistUrl: string;
  addedCount: number;
  skippedTitles: string[];
  resolvedVideoIds: Record<string, string>;
}

interface ScoredYouTubeCandidate {
  item: YouTubeSearchItem;
  videoId: string;
  score: number;
  isAudioArtTrack: boolean;
  detectedEditionYear: number | null;
  isMono: boolean;
}

const MIX_YEAR_BEFORE_REGEX = /\b(20\d{2})\s*(?:stereo\s*)?(?:mix|remix|edition|version|mono\s*transfer)\b/;
const MIX_YEAR_AFTER_REGEX = /\b(?:mix|remix)\s*(20\d{2})\b/;
const REMASTER_YEAR_AFTER_REGEX = /\bremaster(?:ed)?\s*(20\d{2})\b/;
const REMASTER_YEAR_BEFORE_REGEX = /\b(20\d{2})\s*remaster(?:ed)?\b/;
const RELEASED_ON_YEAR_REGEX = /released\s+on:\s*(20\d{2})/;
const MONO_WORD_REGEX = /\bmono\b/;
const NON_ALNUM_REGEX = /[^a-z0-9\s]/g;
const MULTI_SPACE_REGEX = /\s+/g;
const PAREN_BRACKET_REGEX = /\s*[([][^)\]]*[)\]]/g;
const TAKE_NUMBER_REGEX = /\btake\s*\d+\b/;

const REJECTED_KEYWORDS = [
  'karaoke',
  'tribute',
  'backing track',
  'guitar lesson',
  'piano tutorial',
  'bass cover',
  'drum cover',
  'guitar cover',
  'acoustic cover',
  'vocal cover',
  'piano cover',
  'cover by',
  'reaction',
  'lullaby',
  'music box',
  '8-bit',
  '8 bit',
  'ringtone',
  'sped up',
  'slowed',
  'reverb',
  'nightcore',
  'string quartet',
  'royal philharmonic',
  'midi',
];

const VIDEO_KEYWORDS = [
  'official music video',
  'music video',
  'official video',
  'official hd video',
  'official 4k',
  'promo film',
  'promo video',
  'promotional film',
  'lyric video',
  'lyrics video',
  'restored video',
  'official lyric',
  'hd video',
  '4k video',
];

const LIVE_CONCERT_KEYWORDS = [
  'live at',
  'live in',
  'ed sullivan',
  'hollywood bowl',
  'rooftop concert',
  'shea stadium',
  'budokan',
  'washington coliseum',
  'royal variety',
];

const INSTRUMENTAL_SONG_IDS = new Set(['flying', 'cry_for_a_shadow', 'cayenne']);

const EDITION_ALLOWED_TOKENS = new Set([
  'remastered',
  'remaster',
  'mix',
  'remix',
  'stereo',
  'mono',
  'version',
  'edition',
  'audio',
  'official',
  'hd',
  '4k',
  'single',
  'album',
  'anthology',
  '1',
  '2',
  '3',
  '4',
  'live',
  'at',
  'the',
  'bbc',
  'love',
  'transfer',
  'naked',
  'session',
  'outtake',
  'demo',
  '2009',
  '2010',
  '2013',
  '2014',
  '2015',
  '2016',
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
]);

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

export const YouTubeTrackMatcher = {
  decodeHtmlEntities(input: string): string {
    if (!input.includes('&')) return input;
    return input
      .replace(/&amp;/g, '&')
      .replace(/&#39;/g, "'")
      .replace(/&apos;/g, "'")
      .replace(/&quot;/g, '"')
      .replace(/&lt;/g, '<')
      .replace(/&gt;/g, '>');
  },

  normalizeBasic(text: string): string {
    const cleaned = this.decodeHtmlEntities(text)
      .toLowerCase()
      .replace(/’/g, "'")
      .replace(/‘/g, "'")
      .replace(/'/g, '')
      .replace(/&/g, ' and ');
    return cleaned.replace(NON_ALNUM_REGEX, ' ').replace(MULTI_SPACE_REGEX, ' ').trim();
  },

  extractMixYear(titleLower: string): number | null {
    const m1 = MIX_YEAR_BEFORE_REGEX.exec(titleLower);
    if (m1?.[1]) return parseInt(m1[1], 10);
    const m2 = MIX_YEAR_AFTER_REGEX.exec(titleLower);
    if (m2?.[1]) return parseInt(m2[1], 10);
    return null;
  },

  extractRemasterYear(titleLower: string): number | null {
    const r1 = REMASTER_YEAR_AFTER_REGEX.exec(titleLower);
    if (r1?.[1]) return parseInt(r1[1], 10);
    const r2 = REMASTER_YEAR_BEFORE_REGEX.exec(titleLower);
    if (r2?.[1]) return parseInt(r2[1], 10);
    return null;
  },

  extractReleaseOrPublishYear(descLower: string, publishedAt?: string): number | null {
    const rel = RELEASED_ON_YEAR_REGEX.exec(descLower);
    if (rel?.[1]) return parseInt(rel[1], 10);
    if (publishedAt && publishedAt.length >= 4) {
      const parsed = parseInt(publishedAt.slice(0, 4), 10);
      if (Number.isFinite(parsed)) return parsed;
    }
    return null;
  },

  stripArtistAndVersionSuffix(rawTitle: string): string {
    let text = rawTitle.trim();
    text = text.replace(/^(?:the\s+)?(?:beatles|quarrymen)\s*[-–—:]\s*/i, '');
    text = text.replace(
      /\s*[-–—]\s*(?:remaster(?:ed)?|20\d{2}|19\d{2}|mono|stereo|mix|remix|anthology|live|bbc|official|audio|single|album|version|take|demo|love).*$/i,
      '',
    );
    text = text.replace(
      /\s*[([](?:[^)\]]*(?:remaster|mix|remix|mono|stereo|20\d{2}|19\d{2}|anthology|bbc|official|audio|video|version|take\s*\d+|demo|session|naked|love|single|edit|hd|4k)[^)\]]*)[)\]]/gi,
      '',
    );
    return text.trim();
  },

  isOnlyEditionTokens(remainder: string): boolean {
    if (!remainder.trim()) return true;
    const tokens = remainder.split(' ').filter((t) => t.length > 0);
    return tokens.length > 0 && tokens.every((t) => EDITION_ALLOWED_TOKENS.has(t));
  },

  isAuthenticBeatlesCandidate(
    channelLower: string,
    descLower: string,
    titleLower: string,
    isAudioArtTrack: boolean,
  ): boolean {
    const authenticChannel =
      channelLower === 'the beatles' ||
      channelLower === 'the beatles - topic' ||
      channelLower === 'the beatles – topic' ||
      channelLower === 'thebeatles' ||
      channelLower === 'thebeatlesvevo' ||
      channelLower.startsWith('the beatles ') ||
      channelLower.includes('quarrymen') ||
      (channelLower.includes('tony sheridan') &&
        (channelLower.includes('beatles') || descLower.includes('beatles')));

    if (authenticChannel) return true;

    if (isAudioArtTrack) {
      const officialRightsHolder =
        descLower.includes('calderstone') ||
        descLower.includes('apple corps') ||
        descLower.includes('universal music group') ||
        descLower.includes('emi');
      const mentionsBeatles =
        descLower.includes('the beatles') ||
        descLower.includes('quarrymen') ||
        titleLower.includes('the beatles');
      if (officialRightsHolder && mentionsBeatles) return true;
    }
    return false;
  },

  matchesSongTitle(song: BeatlesSong, rawVideoTitle: string): boolean {
    const expectedRaw = song.title;
    const expectedNorm = this.normalizeBasic(expectedRaw);
    if (!expectedNorm) return false;

    const cleanedCandidate = this.stripArtistAndVersionSuffix(rawVideoTitle);
    const candidateNorm = this.normalizeBasic(cleanedCandidate);
    const fullTitleLower = rawVideoTitle.toLowerCase();
    const expectedLower = expectedRaw.toLowerCase();

    const expectsReprise = expectedLower.includes('reprise');
    const candidateHasReprise = fullTitleLower.includes('reprise');
    if (expectsReprise !== candidateHasReprise) return false;

    if (
      expectedNorm === 'revolution' &&
      (candidateNorm.includes('revolution 1') || candidateNorm.includes('revolution 9'))
    ) {
      return false;
    }
    if (expectedNorm === 'revolution 1' && !candidateNorm.includes('revolution 1')) return false;
    if (expectedNorm === 'revolution 9' && !candidateNorm.includes('revolution 9')) return false;

    const expectsMashup = expectedRaw.includes('/');
    const candidateIsMashup = cleanedCandidate.includes('/');
    if (!expectsMashup && candidateIsMashup) return false;

    if (candidateNorm === expectedNorm) return true;

    const expectedNoParens = this.normalizeBasic(expectedRaw.replace(PAREN_BRACKET_REGEX, ''));
    if (expectedNoParens.length >= 4 && candidateNorm === expectedNoParens) return true;

    if (candidateNorm.startsWith(`${expectedNorm} `)) {
      const remainder = candidateNorm.slice(expectedNorm.length + 1).trim();
      if (this.isOnlyEditionTokens(remainder)) return true;
    }

    const withoutLeadingArtist = candidateNorm
      .replace(/^the beatles /, '')
      .replace(/^beatles /, '')
      .trim();
    if (withoutLeadingArtist === expectedNorm) return true;
    if (withoutLeadingArtist.startsWith(`${expectedNorm} `)) {
      const remainder = withoutLeadingArtist.slice(expectedNorm.length + 1).trim();
      if (this.isOnlyEditionTokens(remainder)) return true;
    }

    return false;
  },

  scoreCandidate(
    song: BeatlesSong,
    item: YouTubeSearchItem,
    preference: YouTubeVersionPreference,
  ): ScoredYouTubeCandidate | null {
    const videoId = item.id?.videoId?.trim() ?? '';
    if (!videoId || !item.snippet) return null;

    const rawTitle = this.decodeHtmlEntities(item.snippet.title ?? '').trim();
    const rawDesc = this.decodeHtmlEntities(item.snippet.description ?? '').trim();
    const rawChannel = this.decodeHtmlEntities(item.snippet.channelTitle ?? '').trim();
    if (!rawTitle) return null;

    const titleLower = rawTitle.toLowerCase();
    const descLower = rawDesc.toLowerCase();
    const channelLower = rawChannel.toLowerCase();
    const combinedText = `${titleLower} ${descLower} ${channelLower}`;

    if (REJECTED_KEYWORDS.some((kw) => combinedText.includes(kw))) return null;
    if (!INSTRUMENTAL_SONG_IDS.has(song.id) && titleLower.includes('instrumental')) return null;

    const isProvidedAudio =
      descLower.includes('provided to youtube by') ||
      descLower.includes('auto-generated by youtube');
    const isTopicChannel = channelLower.endsWith('- topic') || channelLower.endsWith('– topic');
    const isAudioArtTrack = isProvidedAudio || isTopicChannel;

    if (!this.isAuthenticBeatlesCandidate(channelLower, descLower, titleLower, isAudioArtTrack)) {
      return null;
    }
    if (!this.matchesSongTitle(song, rawTitle)) return null;

    const isVideoVersion =
      VIDEO_KEYWORDS.some((kw) => titleLower.includes(kw) || descLower.includes(kw)) ||
      channelLower.includes('vevo');

    let score = 0;

    if (isProvidedAudio) score += 170;
    if (isTopicChannel) score += 50;
    if (isVideoVersion) score -= 180;
    if (!isAudioArtTrack && (channelLower === 'the beatles' || channelLower === 'thebeatles')) {
      score -= 80;
    }

    if (
      song.catalogGroup !== CatalogGroup.LIVE_AT_BBC &&
      !song.title.toLowerCase().includes('live')
    ) {
      if (LIVE_CONCERT_KEYWORDS.some((kw) => titleLower.includes(kw))) score -= 110;
      if (titleLower.includes('live at the bbc') || titleLower.includes('bbc session')) {
        score -= 85;
      }
    }
    if (song.catalogGroup !== CatalogGroup.ANTHOLOGY) {
      if (
        titleLower.includes('anthology') ||
        titleLower.includes('esher demo') ||
        titleLower.includes('outtake') ||
        TAKE_NUMBER_REGEX.test(titleLower)
      ) {
        score -= 80;
      }
    }
    if (song.catalogGroup !== CatalogGroup.LOVE && titleLower.includes('love version')) {
      score -= 60;
    }

    switch (song.catalogGroup) {
      case CatalogGroup.ANTHOLOGY:
        if (titleLower.includes('anthology') || descLower.includes('anthology')) score += 85;
        break;
      case CatalogGroup.LOVE:
        if (titleLower.includes('love') || descLower.includes('love')) score += 85;
        break;
      case CatalogGroup.LIVE_AT_BBC:
        if (titleLower.includes('bbc') || descLower.includes('bbc')) score += 85;
        break;
      case CatalogGroup.OFFICIAL_ALBUMS:
      case CatalogGroup.PAST_MASTERS: {
        const normAlbum = this.normalizeBasic(song.album);
        if (normAlbum.length >= 4 && this.normalizeBasic(rawDesc).includes(normAlbum)) {
          score += 18;
        }
        break;
      }
    }

    const mixYear = this.extractMixYear(titleLower);
    const remasterYear = this.extractRemasterYear(titleLower);
    const isMono =
      MONO_WORD_REGEX.test(titleLower) ||
      descLower.includes('(mono)') ||
      descLower.includes('in mono') ||
      descLower.includes('mono remaster');
    const isNaked = titleLower.includes('naked');
    const hasRemasterWord = titleLower.includes('remaster');
    const publishedYear = this.extractReleaseOrPublishYear(descLower, item.snippet.publishedAt);
    const editionYears = [mixYear, remasterYear].filter((y): y is number => y !== null);
    const detectedEditionYear = editionYears.length > 0 ? Math.max(...editionYears) : null;

    switch (preference) {
      case YouTubeVersionPreference.MOST_RECENT:
        if (mixYear !== null) {
          score += 100 + clamp(mixYear - 2010, 0, 25) * 6;
        } else if (remasterYear !== null && remasterYear >= 2015) {
          score += 85 + clamp(remasterYear - 2010, 0, 25) * 5;
        } else if (remasterYear === 2009 || hasRemasterWord) {
          score += 30;
        }
        if (publishedYear !== null) {
          score += clamp(publishedYear - 2000, 0, 30);
        }
        if (isMono) score -= 40;
        if (isNaked) score -= 25;
        break;

      case YouTubeVersionPreference.REMASTERED:
        if (remasterYear === 2009 && !isMono) {
          score += 145;
        } else if (hasRemasterWord && mixYear === null && !isMono) {
          score += 120;
        } else if (remasterYear !== null && !isMono) {
          score += 95;
        } else if (mixYear !== null && !isMono) {
          score += 25;
        }
        if (isMono) score -= 45;
        if (isNaked) score -= 30;
        break;

      case YouTubeVersionPreference.MONO:
        if (isMono) {
          score += 160;
          if (detectedEditionYear !== null) {
            score += clamp(detectedEditionYear - 2000, 0, 30);
          } else if (publishedYear !== null) {
            score += Math.floor(clamp(publishedYear - 2000, 0, 30) / 2);
          }
        } else if (mixYear !== null) {
          score += 25 + clamp(mixYear - 2010, 0, 25) * 2;
        } else if (hasRemasterWord) {
          score += 20;
        }
        if (isNaked) score -= 25;
        break;
    }

    if (score < 0) return null;

    return {
      item,
      videoId,
      score,
      isAudioArtTrack,
      detectedEditionYear,
      isMono,
    };
  },

  selectBestMatch(
    song: BeatlesSong,
    candidates: YouTubeSearchItem[],
    preference: YouTubeVersionPreference,
  ): ScoredYouTubeCandidate | null {
    const seen = new Set<string>();
    let best: ScoredYouTubeCandidate | null = null;
    for (const item of candidates) {
      const vid = item.id?.videoId;
      if (!vid || seen.has(vid)) continue;
      seen.add(vid);
      const scored = this.scoreCandidate(song, item, preference);
      if (scored && (!best || scored.score > best.score)) {
        best = scored;
      }
    }
    return best;
  },

  hasPost2014Mix(song: BeatlesSong, candidates: YouTubeSearchItem[]): boolean {
    return candidates.some((item) => {
      const scored = this.scoreCandidate(song, item, YouTubeVersionPreference.MOST_RECENT);
      return Boolean(scored && scored.isAudioArtTrack && (scored.detectedEditionYear ?? 0) >= 2015);
    });
  },

  hasExactPreferenceAudioMatch(
    song: BeatlesSong,
    candidates: YouTubeSearchItem[],
    preference: YouTubeVersionPreference,
  ): boolean {
    const scoredList = candidates
      .map((item) => this.scoreCandidate(song, item, preference))
      .filter((s): s is ScoredYouTubeCandidate => Boolean(s && s.isAudioArtTrack));
    if (scoredList.length === 0) return false;
    switch (preference) {
      case YouTubeVersionPreference.MOST_RECENT:
        return scoredList.some((s) => (s.detectedEditionYear ?? 0) >= 2015);
      case YouTubeVersionPreference.REMASTERED:
        return scoredList.some((s) => {
          const t = this.decodeHtmlEntities(s.item.snippet?.title ?? '').toLowerCase();
          return t.includes('remaster') && !s.isMono;
        });
      case YouTubeVersionPreference.MONO:
        return scoredList.some((s) => s.isMono);
    }
  },
};

class YouTubeHttpError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export class YouTubeMusicRepository {
  private readonly baseUrl = 'https://www.googleapis.com/youtube/v3';

  private async ytFetch<T>(
    endpoint: string,
    accessToken: string,
    init?: RequestInit,
  ): Promise<T> {
    const res = await fetch(`${this.baseUrl}${endpoint}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
        ...(init?.headers ?? {}),
      },
    });
    if (!res.ok) {
      const bodyText = await res.text().catch(() => '');
      throw new YouTubeHttpError(res.status, bodyText || `HTTP ${res.status}`);
    }
    return (await res.json()) as T;
  }

  private async searchVideo(
    accessToken: string,
    query: string,
    maxResults: number,
  ): Promise<YouTubeSearchItem[]> {
    const params = new URLSearchParams({
      part: 'snippet',
      type: 'video',
      videoCategoryId: '10',
      maxResults: String(maxResults),
      q: query,
    });
    const res = await this.ytFetch<YouTubeSearchResponse>(
      `/search?${params.toString()}`,
      accessToken,
    );
    return res.items ?? [];
  }

  private buildPrimaryAudioQuery(
    song: BeatlesSong,
    preference: YouTubeVersionPreference,
  ): string {
    const cleanTitle = song.title;
    switch (song.catalogGroup) {
      case CatalogGroup.ANTHOLOGY:
        return `The Beatles ${cleanTitle} Anthology "Provided to YouTube"`;
      case CatalogGroup.LOVE:
        return `The Beatles ${cleanTitle} Love "Provided to YouTube"`;
      case CatalogGroup.LIVE_AT_BBC:
        return `The Beatles ${cleanTitle} BBC "Provided to YouTube"`;
      case CatalogGroup.OFFICIAL_ALBUMS:
      case CatalogGroup.PAST_MASTERS:
        switch (preference) {
          case YouTubeVersionPreference.MOST_RECENT:
            return `The Beatles ${cleanTitle} "Provided to YouTube"`;
          case YouTubeVersionPreference.REMASTERED:
            return `The Beatles ${cleanTitle} Remastered 2009 "Provided to YouTube"`;
          case YouTubeVersionPreference.MONO:
            return `The Beatles ${cleanTitle} Mono "Provided to YouTube"`;
        }
    }
  }

  private async resolveBestAudioVideoId(
    accessToken: string,
    song: BeatlesSong,
    preference: YouTubeVersionPreference,
  ): Promise<string | null> {
    const cleanTitle = song.title;
    const primaryQuery = this.buildPrimaryAudioQuery(song, preference);
    const combinedCandidates: YouTubeSearchItem[] = [
      ...(await this.searchVideo(accessToken, primaryQuery, 15)),
    ];

    const isPostBreakup =
      song.catalogGroup === CatalogGroup.ANTHOLOGY ||
      song.catalogGroup === CatalogGroup.LOVE ||
      song.catalogGroup === CatalogGroup.LIVE_AT_BBC;

    let needsFollowUp = false;
    if (isPostBreakup) {
      needsFollowUp =
        YouTubeTrackMatcher.selectBestMatch(song, combinedCandidates, preference)
          ?.isAudioArtTrack !== true;
    } else if (preference === YouTubeVersionPreference.MOST_RECENT) {
      needsFollowUp = !YouTubeTrackMatcher.hasPost2014Mix(song, combinedCandidates);
    } else {
      needsFollowUp = !YouTubeTrackMatcher.hasExactPreferenceAudioMatch(
        song,
        combinedCandidates,
        preference,
      );
    }

    if (needsFollowUp) {
      const secondaryQuery =
        preference === YouTubeVersionPreference.MOST_RECENT && !isPostBreakup
          ? `The Beatles ${cleanTitle} mix "Provided to YouTube"`
          : `The Beatles ${cleanTitle} "Provided to YouTube"`;
      if (secondaryQuery !== primaryQuery) {
        combinedCandidates.push(...(await this.searchVideo(accessToken, secondaryQuery, 12)));
      }
    }

    let best = YouTubeTrackMatcher.selectBestMatch(song, combinedCandidates, preference);
    if (!best) {
      combinedCandidates.push(
        ...(await this.searchVideo(accessToken, `${song.searchQuery} audio`, 10)),
      );
      best = YouTubeTrackMatcher.selectBestMatch(song, combinedCandidates, preference);
    }
    return best?.videoId ?? null;
  }

  async createTop27Playlist(params: {
    accessToken: string;
    title: string;
    description: string;
    privacyStatus: 'private' | 'unlisted' | 'public';
    rankedTracks: RankedSong[];
    perSongPreferences: Record<string, YouTubeVersionPreference>;
    defaultPreference: YouTubeVersionPreference;
    onProgress: (update: YouTubeExportProgressUpdate) => void;
  }): Promise<YouTubeExportCompleted> {
    try {
      const playlistResponse = await this.ytFetch<YouTubePlaylistCreateResponse>(
        '/playlists?part=snippet,status',
        params.accessToken,
        {
          method: 'POST',
          body: JSON.stringify({
            snippet: {
              title: params.title.trim() || 'My 2027 Beatles Playlist (27 for 27)',
              description:
                params.description.trim() ||
                'My Top 27 Beatles songs for 2027, ranked head-to-head in 27 for 27.',
            },
            status: { privacyStatus: params.privacyStatus },
          }),
        },
      );

      const playlistId = playlistResponse.id;
      const total = params.rankedTracks.length;
      let addedCount = 0;
      const skipped: string[] = [];
      const resolvedVideoIds: Record<string, string> = {};

      for (let i = 0; i < total; i += 1) {
        const ranked = params.rankedTracks[i];
        const pref = params.perSongPreferences[ranked.song.id] ?? params.defaultPreference;
        params.onProgress({
          currentIndex: i + 1,
          total,
          currentSongTitle: getDisplayTitleWithVersion(ranked.song),
          currentVersionPreference: pref,
          addedCount,
          skippedTitles: [...skipped],
        });

        try {
          const videoId = await this.resolveBestAudioVideoId(params.accessToken, ranked.song, pref);
          if (videoId) {
            await this.ytFetch('/playlistItems?part=snippet', params.accessToken, {
              method: 'POST',
              body: JSON.stringify({
                snippet: {
                  playlistId,
                  resourceId: {
                    kind: 'youtube#video',
                    videoId,
                  },
                },
              }),
            });
            resolvedVideoIds[ranked.song.id] = videoId;
            addedCount += 1;
          } else {
            skipped.push(getDisplayTitleWithVersion(ranked.song));
          }
        } catch (trackErr) {
          if (trackErr instanceof YouTubeHttpError && (trackErr.status === 401 || trackErr.status === 403)) {
            throw trackErr;
          }
          skipped.push(getDisplayTitleWithVersion(ranked.song));
        }
      }

      return {
        playlistId,
        playlistUrl: `https://music.youtube.com/playlist?list=${playlistId}`,
        addedCount,
        skippedTitles: skipped,
        resolvedVideoIds,
      };
    } catch (err) {
      if (err instanceof YouTubeHttpError) {
        if (err.status === 401) {
          throw new Error('YouTube session expired. Please retry to re-authorize.');
        }
        if (err.status === 403) {
          throw new Error(
            'YouTube Data API v3 access is forbidden or quota exceeded on this Google Cloud project. Enable YouTube Data API v3 in Cloud Console or use the one-tap YouTube Music track links below.',
          );
        }
        throw new Error(`YouTube API returned HTTP ${err.status}. Please try again.`);
      }
      throw err;
    }
  }

  getFullSongYouTubeMusicUrl(song: BeatlesSong): string {
    return `https://music.youtube.com/search?q=${encodeURIComponent(song.searchQuery)}`;
  }
}

export const youtubeMusicRepository = new YouTubeMusicRepository();
