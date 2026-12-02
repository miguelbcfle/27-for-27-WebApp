import {
  collection,
  deleteDoc,
  doc,
  DocumentData,
  onSnapshot,
  orderBy,
  query,
  QueryDocumentSnapshot,
  serverTimestamp,
  setDoc,
  Timestamp,
  Unsubscribe,
  updateDoc,
} from 'firebase/firestore';
import { parseSessionStatus, SessionStatus } from '../../domain/model/beatlesModels';
import { auth, db } from './firebaseApp';
import { handleFirestoreError, OperationType } from './firestoreErrorHandler';
import {
  RankedTrackEntryDoc,
  RankingSessionDoc,
  sanitizeTrackEntryForFirestore,
  SavedPlaylist27Doc,
} from './firestoreModels';

function requireUserId(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) {
    throw new Error('User must be signed in with Google before accessing Firestore.');
  }
  return uid;
}

function parseNumberMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      result[key] = value;
    }
  }
  return result;
}

function parseIntMap(raw: unknown): Record<string, number> {
  if (!raw || typeof raw !== 'object') return {};
  const result: Record<string, number> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (typeof value === 'number' && Number.isFinite(value)) {
      result[key] = Math.trunc(value);
    }
  }
  return result;
}

function parseSessionSnapshot(snap: QueryDocumentSnapshot<DocumentData>): RankingSessionDoc {
  const data = snap.data({ serverTimestamps: 'estimate' });
  const pairHistory = Array.isArray(data.pairHistory)
    ? data.pairHistory.filter((item): item is string => typeof item === 'string')
    : [];
  return {
    id: snap.id,
    userId: typeof data.userId === 'string' ? data.userId : '',
    title: typeof data.title === 'string' ? data.title : '2027 Studio Session',
    includePastMasters: typeof data.includePastMasters === 'boolean' ? data.includePastMasters : true,
    includeAnthology: typeof data.includeAnthology === 'boolean' ? data.includeAnthology : false,
    includeLove: typeof data.includeLove === 'boolean' ? data.includeLove : false,
    includeLiveAtBbc: typeof data.includeLiveAtBbc === 'boolean' ? data.includeLiveAtBbc : false,
    allowDuplicates: typeof data.allowDuplicates === 'boolean' ? data.allowDuplicates : false,
    targetRounds: typeof data.targetRounds === 'number' ? Math.trunc(data.targetRounds) : 120,
    completedRounds:
      typeof data.completedRounds === 'number' ? Math.trunc(data.completedRounds) : 0,
    status: parseSessionStatus(typeof data.status === 'string' ? data.status : null),
    ratings: parseNumberMap(data.ratings),
    wins: parseIntMap(data.wins),
    losses: parseIntMap(data.losses),
    ties: parseIntMap(data.ties),
    pairHistory,
    currentPairLeftId: typeof data.currentPairLeftId === 'string' ? data.currentPairLeftId : '',
    currentPairRightId: typeof data.currentPairRightId === 'string' ? data.currentPairRightId : '',
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : null,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : null,
  };
}

function parsePlaylistSnapshot(snap: QueryDocumentSnapshot<DocumentData>): SavedPlaylist27Doc {
  const data = snap.data({ serverTimestamps: 'estimate' });
  const rawTracks = Array.isArray(data.tracks) ? data.tracks : [];
  const tracks: RankedTrackEntryDoc[] = rawTracks
    .filter((t): t is Record<string, unknown> => Boolean(t && typeof t === 'object'))
    .map((t, idx) => ({
      rank: typeof t.rank === 'number' ? Math.trunc(t.rank) : idx + 1,
      songId: typeof t.songId === 'string' ? t.songId : '',
      title: typeof t.title === 'string' ? t.title : '',
      album: typeof t.album === 'string' ? t.album : '',
      year: typeof t.year === 'number' ? Math.trunc(t.year) : 1965,
      elo: typeof t.elo === 'number' ? t.elo : 1500,
      wins: typeof t.wins === 'number' ? Math.trunc(t.wins) : 0,
      losses: typeof t.losses === 'number' ? Math.trunc(t.losses) : 0,
      ties: typeof t.ties === 'number' ? Math.trunc(t.ties) : 0,
      youtubeVideoId: typeof t.youtubeVideoId === 'string' ? t.youtubeVideoId : null,
    }));

  return {
    id: snap.id,
    userId: typeof data.userId === 'string' ? data.userId : '',
    sessionId: typeof data.sessionId === 'string' ? data.sessionId : '',
    title: typeof data.title === 'string' ? data.title : 'My 2027 Beatles Playlist',
    catalogSummary: typeof data.catalogSummary === 'string' ? data.catalogSummary : '',
    totalRounds: typeof data.totalRounds === 'number' ? Math.trunc(data.totalRounds) : 0,
    tracks,
    youtubePlaylistId: typeof data.youtubePlaylistId === 'string' ? data.youtubePlaylistId : null,
    youtubeMusicUrl: typeof data.youtubeMusicUrl === 'string' ? data.youtubeMusicUrl : null,
    createdAt: data.createdAt instanceof Timestamp ? data.createdAt : null,
    updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : null,
  };
}

function clampMapInts(map: Record<string, number>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [k, v] of Object.entries(map)) {
    out[k] = Math.trunc(v);
  }
  return out;
}

export class FirestoreRankingRepository {
  observeSessions(
    userId: string,
    onNext: (sessions: RankingSessionDoc[]) => void,
    onError?: (err: Error) => void,
  ): Unsubscribe {
    if (!userId || auth.currentUser?.uid !== userId) {
      onNext([]);
      return () => {};
    }
    const path = `users/${userId}/sessions`;
    const q = query(collection(db, 'users', userId, 'sessions'), orderBy('updatedAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(parseSessionSnapshot);
        onNext(docs);
      },
      (err) => {
        if (auth.currentUser?.uid === userId) {
          try {
            handleFirestoreError(err, OperationType.LIST, path);
          } catch (wrapped) {
            onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          }
        }
      },
    );
  }

  observePlaylists(
    userId: string,
    onNext: (playlists: SavedPlaylist27Doc[]) => void,
    onError?: (err: Error) => void,
  ): Unsubscribe {
    if (!userId || auth.currentUser?.uid !== userId) {
      onNext([]);
      return () => {};
    }
    const path = `users/${userId}/playlists`;
    const q = query(collection(db, 'users', userId, 'playlists'), orderBy('updatedAt', 'desc'));
    return onSnapshot(
      q,
      (snapshot) => {
        const docs = snapshot.docs.map(parsePlaylistSnapshot);
        onNext(docs);
      },
      (err) => {
        if (auth.currentUser?.uid === userId) {
          try {
            handleFirestoreError(err, OperationType.LIST, path);
          } catch (wrapped) {
            onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
          }
        }
      },
    );
  }

  async createSession(session: Omit<RankingSessionDoc, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
    const uid = requireUserId();
    const docRef = doc(collection(db, 'users', uid, 'sessions'));
    const path = docRef.path;
    try {
      const safeTitle = (session.title.trim() || '2027 Studio Session').slice(0, 120);
      await setDoc(docRef, {
        userId: uid,
        title: safeTitle,
        includePastMasters: session.includePastMasters,
        includeAnthology: session.includeAnthology,
        includeLove: session.includeLove,
        includeLiveAtBbc: session.includeLiveAtBbc,
        allowDuplicates: session.allowDuplicates,
        targetRounds: Math.max(20, Math.min(300, Math.trunc(session.targetRounds))),
        completedRounds: Math.max(0, Math.min(500, Math.trunc(session.completedRounds))),
        status: SessionStatus.IN_PROGRESS,
        ratings: session.ratings,
        wins: clampMapInts(session.wins),
        losses: clampMapInts(session.losses),
        ties: clampMapInts(session.ties),
        pairHistory: session.pairHistory.slice(-260),
        currentPairLeftId: session.currentPairLeftId.slice(0, 128),
        currentPairRightId: session.currentPairRightId.slice(0, 128),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async saveSessionProgress(params: {
    sessionId: string;
    completedRounds: number;
    status: SessionStatus;
    ratings: Record<string, number>;
    wins: Record<string, number>;
    losses: Record<string, number>;
    ties: Record<string, number>;
    pairHistory: string[];
    currentPairLeftId: string;
    currentPairRightId: string;
  }): Promise<void> {
    const uid = requireUserId();
    const docRef = doc(db, 'users', uid, 'sessions', params.sessionId);
    const path = docRef.path;
    try {
      await updateDoc(docRef, {
        completedRounds: Math.max(0, Math.min(500, Math.trunc(params.completedRounds))),
        status: params.status,
        ratings: params.ratings,
        wins: clampMapInts(params.wins),
        losses: clampMapInts(params.losses),
        ties: clampMapInts(params.ties),
        pairHistory: params.pairHistory.slice(-260),
        currentPairLeftId: params.currentPairLeftId.slice(0, 128),
        currentPairRightId: params.currentPairRightId.slice(0, 128),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async deleteSession(sessionId: string): Promise<void> {
    const uid = requireUserId();
    const docRef = doc(db, 'users', uid, 'sessions', sessionId);
    const path = docRef.path;
    try {
      await deleteDoc(docRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }

  async savePlaylist27(
    playlist: Omit<SavedPlaylist27Doc, 'id' | 'createdAt' | 'updatedAt'>,
  ): Promise<string> {
    const uid = requireUserId();
    if (playlist.tracks.length === 0) {
      throw new Error('Playlist must have at least one track.');
    }
    const docRef = doc(collection(db, 'users', uid, 'playlists'));
    const path = docRef.path;
    try {
      const payload: Record<string, unknown> = {
        userId: uid,
        sessionId: (playlist.sessionId.trim() || 'manual').slice(0, 128),
        title: (playlist.title.trim() || 'My 2027 Beatles Playlist').slice(0, 120),
        catalogSummary: (playlist.catalogSummary.trim() || '1962–1970 Albums').slice(0, 200),
        totalRounds: Math.max(1, Math.min(500, Math.trunc(playlist.totalRounds))),
        tracks: playlist.tracks.slice(0, 27).map(sanitizeTrackEntryForFirestore),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (playlist.youtubePlaylistId && playlist.youtubePlaylistId.trim().length > 0) {
        payload.youtubePlaylistId = playlist.youtubePlaylistId.trim().slice(0, 128);
      }
      if (playlist.youtubeMusicUrl && playlist.youtubeMusicUrl.trim().length > 0) {
        payload.youtubeMusicUrl = playlist.youtubeMusicUrl.trim().slice(0, 300);
      }
      await setDoc(docRef, payload);
      return docRef.id;
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, path);
    }
  }

  async attachYouTubePlaylist(params: {
    playlistId: string;
    youtubePlaylistId: string;
    youtubeMusicUrl: string;
    updatedTracks: RankedTrackEntryDoc[];
  }): Promise<void> {
    const uid = requireUserId();
    const docRef = doc(db, 'users', uid, 'playlists', params.playlistId);
    const path = docRef.path;
    try {
      await updateDoc(docRef, {
        youtubePlaylistId: params.youtubePlaylistId.slice(0, 128),
        youtubeMusicUrl: params.youtubeMusicUrl.slice(0, 300),
        tracks: params.updatedTracks.slice(0, 27).map(sanitizeTrackEntryForFirestore),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, path);
    }
  }

  async deletePlaylist(playlistId: string): Promise<void> {
    const uid = requireUserId();
    const docRef = doc(db, 'users', uid, 'playlists', playlistId);
    const path = docRef.path;
    try {
      await deleteDoc(docRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, path);
    }
  }
}

export const firestoreRankingRepository = new FirestoreRankingRepository();
