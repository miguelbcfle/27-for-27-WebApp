import { Timestamp } from 'firebase/firestore';
import { SessionStatus } from '../../domain/model/beatlesModels';

export interface RankingSessionDoc {
  id: string;
  userId: string;
  title: string;
  includePastMasters: boolean;
  includeAnthology: boolean;
  includeLove: boolean;
  includeLiveAtBbc: boolean;
  allowDuplicates: boolean;
  targetRounds: number;
  completedRounds: number;
  status: SessionStatus;
  ratings: Record<string, number>;
  wins: Record<string, number>;
  losses: Record<string, number>;
  ties: Record<string, number>;
  pairHistory: string[];
  currentPairLeftId: string;
  currentPairRightId: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface RankedTrackEntryDoc {
  rank: number;
  songId: string;
  title: string;
  album: string;
  year: number;
  elo: number;
  wins: number;
  losses: number;
  ties: number;
  youtubeVideoId?: string | null;
}

export interface SavedPlaylist27Doc {
  id: string;
  userId: string;
  sessionId: string;
  title: string;
  catalogSummary: string;
  totalRounds: number;
  tracks: RankedTrackEntryDoc[];
  youtubePlaylistId?: string | null;
  youtubeMusicUrl?: string | null;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export function sanitizeTrackEntryForFirestore(track: RankedTrackEntryDoc): Record<string, unknown> {
  const out: Record<string, unknown> = {
    rank: Math.round(track.rank),
    songId: track.songId.slice(0, 128),
    title: track.title.slice(0, 160),
    album: track.album.slice(0, 160),
    year: Math.round(track.year),
    elo: track.elo,
    wins: Math.round(track.wins),
    losses: Math.round(track.losses),
    ties: Math.round(track.ties),
  };
  if (track.youtubeVideoId && track.youtubeVideoId.trim().length > 0) {
    out.youtubeVideoId = track.youtubeVideoId.trim().slice(0, 64);
  }
  return out;
}
