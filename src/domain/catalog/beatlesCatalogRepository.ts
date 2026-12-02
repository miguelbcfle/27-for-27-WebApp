import { BeatlesSong, CatalogGroup } from '../model/beatlesModels';
import { BEATLES_CATALOG_ALL_SONGS } from './beatlesCatalogData';

export interface CatalogSelectionConfig {
  includePastMasters: boolean;
  includeAnthology: boolean;
  includeLove: boolean;
  includeLiveAtBbc: boolean;
  allowDuplicates: boolean;
}

export const DEFAULT_CATALOG_CONFIG: CatalogSelectionConfig = {
  includePastMasters: true,
  includeAnthology: false,
  includeLove: false,
  includeLiveAtBbc: false,
  allowDuplicates: false,
};

export function hasAnyPostBreakup(config: CatalogSelectionConfig): boolean {
  return config.includeAnthology || config.includeLove || config.includeLiveAtBbc;
}

export function getCatalogSummaryLabel(config: CatalogSelectionConfig): string {
  const parts: string[] = ['1962–1970 Albums'];
  if (config.includePastMasters) parts.push('Past Masters');
  if (config.includeAnthology) parts.push('Anthology');
  if (config.includeLove) parts.push('Love');
  if (config.includeLiveAtBbc) parts.push('Live at the BBC');
  const dupNote = hasAnyPostBreakup(config)
    ? config.allowDuplicates
      ? 'Alternates ON'
      : 'No Duplicates'
    : 'Complete Canon';
  return `${parts.join(' · ')} (${dupNote})`;
}

export class BeatlesCatalogRepository {
  readonly allSongs: readonly BeatlesSong[] = BEATLES_CATALOG_ALL_SONGS;
  private readonly songsById: Map<string, BeatlesSong>;

  constructor() {
    this.songsById = new Map(this.allSongs.map((s) => [s.id, s]));
  }

  getSongById(id: string): BeatlesSong | undefined {
    return this.songsById.get(id);
  }

  getEligibleSongs(config: CatalogSelectionConfig): BeatlesSong[] {
    const enabledGroups = new Set<CatalogGroup>([CatalogGroup.OFFICIAL_ALBUMS]);
    if (config.includePastMasters) enabledGroups.add(CatalogGroup.PAST_MASTERS);
    if (config.includeAnthology) enabledGroups.add(CatalogGroup.ANTHOLOGY);
    if (config.includeLove) enabledGroups.add(CatalogGroup.LOVE);
    if (config.includeLiveAtBbc) enabledGroups.add(CatalogGroup.LIVE_AT_BBC);

    const matchingGroupSongs = this.allSongs.filter((s) => enabledGroups.has(s.catalogGroup));

    if (config.allowDuplicates) {
      return [...matchingGroupSongs];
    }

    // Eliminate duplicate songs (demos, alternate takes, remixes, BBC versions of album tracks)
    // Keep primary version per canonicalSongKey
    const seenKeys = new Set<string>();
    const sorted = [...matchingGroupSongs].sort(
      (a, b) => Number(b.isPrimaryVersion) - Number(a.isPrimaryVersion),
    );
    const deduped: BeatlesSong[] = [];
    for (const song of sorted) {
      if (!seenKeys.has(song.canonicalSongKey)) {
        seenKeys.add(song.canonicalSongKey);
        deduped.push(song);
      }
    }
    return deduped;
  }

  countAlternateVersions(config: CatalogSelectionConfig): number {
    const withDupes = this.getEligibleSongs({ ...config, allowDuplicates: true }).length;
    const withoutDupes = this.getEligibleSongs({ ...config, allowDuplicates: false }).length;
    return Math.max(0, withDupes - withoutDupes);
  }
}

export const beatlesCatalogRepository = new BeatlesCatalogRepository();
