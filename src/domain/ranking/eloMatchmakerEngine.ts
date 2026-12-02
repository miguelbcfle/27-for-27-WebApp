import {
  BeatlesSong,
  DuelOutcome,
  RankedSong,
  RankingPhase,
} from '../model/beatlesModels';

export interface EloMatchResult {
  updatedRatings: Record<string, number>;
  updatedWins: Record<string, number>;
  updatedLosses: Record<string, number>;
  updatedTies: Record<string, number>;
  updatedPairHistory: string[];
  winnerNewElo: number;
}

export const INITIAL_ELO = 1500.0;
export const TOP_COUNT = 27;
export const MAX_HISTORY_SIZE = 320;

export class EloMatchmakerEngine {
  private readonly random: () => number;

  constructor(random: () => number = Math.random) {
    this.random = random;
  }

  private randomRange(min: number, max: number): number {
    return min + this.random() * (max - min);
  }

  private shuffle<T>(items: readonly T[]): T[] {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i -= 1) {
      const j = Math.floor(this.random() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  initialRatings(songs: readonly BeatlesSong[]): Record<string, number> {
    const ratings: Record<string, number> = {};
    for (const song of songs) {
      ratings[song.id] = INITIAL_ELO;
    }
    return ratings;
  }

  /**
   * Automatically determines the total rounds purely from the filtered catalog pool size:
   * - Opening sweep: ceil(N / 2.0) rounds guarantees 100% of eligible songs appear at least once.
   * - Refinement Swiss bracket: max(64, round(N * 0.40)) rounds cleanly locks in the Top 27.
   */
  calculateTargetRounds(eligibleSongCount: number): number {
    if (eligibleSongCount <= 2) return 1;
    const fullCoverageSweep = Math.ceil(eligibleSongCount / 2.0);
    const refinementRounds = Math.max(64, Math.round(eligibleSongCount * 0.4));
    return fullCoverageSweep + refinementRounds;
  }

  countRatedSongs(
    songs: readonly BeatlesSong[],
    wins: Record<string, number>,
    losses: Record<string, number>,
    ties: Record<string, number>,
  ): number {
    let count = 0;
    for (const s of songs) {
      const total = (wins[s.id] ?? 0) + (losses[s.id] ?? 0) + (ties[s.id] ?? 0);
      if (total > 0) count += 1;
    }
    return count;
  }

  determinePhase(completedRounds: number, targetRounds: number): RankingPhase {
    const safeTarget = Math.max(1, targetRounds);
    const progress = completedRounds / safeTarget;
    if (progress < 0.2) return RankingPhase.EARLY_SIXTIES;
    if (progress < 0.4) return RankingPhase.BEATLEMANIA;
    if (progress < 0.6) return RankingPhase.PSYCHEDELIC;
    if (progress < 0.8) return RankingPhase.WHITE_ALBUM;
    return RankingPhase.LATE_SIXTIES;
  }

  calculateTop27ConfidencePercent(
    songs: readonly BeatlesSong[],
    completedRounds: number,
    targetRounds: number,
    wins: Record<string, number>,
    losses: Record<string, number>,
    ties: Record<string, number>,
  ): number {
    if (songs.length === 0) return 0;
    const coverageFactor = Math.max(
      0,
      Math.min(1, this.countRatedSongs(songs, wins, losses, ties) / songs.length),
    );
    const roundFactor = Math.max(
      0,
      Math.min(1, completedRounds / Math.max(1, targetRounds)),
    );
    const top27Matches = songs
      .map((s) => (wins[s.id] ?? 0) + (losses[s.id] ?? 0) + (ties[s.id] ?? 0))
      .sort((a, b) => b - a)
      .slice(0, TOP_COUNT);
    const avgTopMatches =
      top27Matches.length === 0
        ? 0
        : top27Matches.reduce((acc, v) => acc + v, 0) / top27Matches.length;
    const depthFactor = Math.max(0, Math.min(1, avgTopMatches / 6));
    const score = Math.round((coverageFactor * 0.4 + roundFactor * 0.4 + depthFactor * 0.2) * 100);
    return Math.max(0, Math.min(100, score));
  }

  rankSongs(
    songs: readonly BeatlesSong[],
    ratings: Record<string, number>,
    wins: Record<string, number>,
    losses: Record<string, number>,
    ties: Record<string, number>,
  ): RankedSong[] {
    const sorted = [...songs].sort((a, b) => {
      const rA = ratings[a.id] ?? INITIAL_ELO;
      const rB = ratings[b.id] ?? INITIAL_ELO;
      if (rB !== rA) return rB - rA;

      const wA = wins[a.id] ?? 0;
      const wB = wins[b.id] ?? 0;
      if (wB !== wA) return wB - wA;

      const lA = losses[a.id] ?? 0;
      const lB = losses[b.id] ?? 0;
      if (lA !== lB) return lA - lB;

      const mA = wA + lA + (ties[a.id] ?? 0);
      const mB = wB + lB + (ties[b.id] ?? 0);
      if (mB !== mA) return mB - mA;

      return a.title.localeCompare(b.title);
    });

    return sorted.map((song, index) => ({
      rank: index + 1,
      song,
      elo: ratings[song.id] ?? INITIAL_ELO,
      wins: wins[song.id] ?? 0,
      losses: losses[song.id] ?? 0,
      ties: ties[song.id] ?? 0,
    }));
  }

  recordOutcome(
    leftId: string,
    rightId: string,
    outcome: DuelOutcome,
    ratings: Record<string, number>,
    wins: Record<string, number>,
    losses: Record<string, number>,
    ties: Record<string, number>,
    pairHistory: readonly string[],
    completedRounds: number,
    targetRounds: number,
  ): EloMatchResult {
    const leftRating = ratings[leftId] ?? INITIAL_ELO;
    const rightRating = ratings[rightId] ?? INITIAL_ELO;

    const progress = Math.max(0, Math.min(1, completedRounds / Math.max(1, targetRounds)));

    // Smoothly taper rating swings as the session progresses with gentler late-stage loss dampening:
    const winnerK = 36.0 - 22.0 * progress;
    const loserK = 4.0 + 32.0 * Math.pow(1.0 - progress, 1.6);

    let newLeftRating = leftRating;
    let newRightRating = rightRating;

    if (outcome === DuelOutcome.LEFT_WINS || outcome === DuelOutcome.RIGHT_WINS) {
      const expectedLeft = 1.0 / (1.0 + Math.pow(10.0, (rightRating - leftRating) / 400.0));
      const expectedRight = 1.0 - expectedLeft;
      const leftWon = outcome === DuelOutcome.LEFT_WINS;
      const leftDelta = leftWon
        ? winnerK * (1.0 - expectedLeft)
        : loserK * (0.0 - expectedLeft);
      const rightDelta = !leftWon
        ? winnerK * (1.0 - expectedRight)
        : loserK * (0.0 - expectedRight);
      newLeftRating = Math.round((leftRating + leftDelta) * 10.0) / 10.0;
      newRightRating = Math.round((rightRating + rightDelta) * 10.0) / 10.0;
    } else if (outcome === DuelOutcome.LOVE_BOTH) {
      const values = Object.values(ratings);
      const fieldBaseline =
        values.length > 0
          ? values.reduce((acc, v) => acc + v, 0) / values.length
          : INITIAL_ELO;
      const expectedLeftVsField =
        1.0 / (1.0 + Math.pow(10.0, (fieldBaseline - leftRating) / 400.0));
      const expectedRightVsField =
        1.0 / (1.0 + Math.pow(10.0, (fieldBaseline - rightRating) / 400.0));
      const leftBoost = Math.max(1.0, winnerK * 0.85 * (1.0 - expectedLeftVsField));
      const rightBoost = Math.max(1.0, winnerK * 0.85 * (1.0 - expectedRightVsField));
      newLeftRating = Math.round((leftRating + leftBoost) * 10.0) / 10.0;
      newRightRating = Math.round((rightRating + rightBoost) * 10.0) / 10.0;
    } else {
      // MEHH
      const values = Object.values(ratings);
      const fieldBaseline =
        values.length > 0
          ? values.reduce((acc, v) => acc + v, 0) / values.length
          : INITIAL_ELO;
      const expectedLeftVsField =
        1.0 / (1.0 + Math.pow(10.0, (fieldBaseline - leftRating) / 400.0));
      const expectedRightVsField =
        1.0 / (1.0 + Math.pow(10.0, (fieldBaseline - rightRating) / 400.0));
      const leftDrop = Math.min(-1.0, winnerK * 0.85 * (0.0 - expectedLeftVsField));
      const rightDrop = Math.min(-1.0, winnerK * 0.85 * (0.0 - expectedRightVsField));
      newLeftRating = Math.round((leftRating + leftDrop) * 10.0) / 10.0;
      newRightRating = Math.round((rightRating + rightDrop) * 10.0) / 10.0;
    }

    const updatedRatings: Record<string, number> = {
      ...ratings,
      [leftId]: newLeftRating,
      [rightId]: newRightRating,
    };
    const updatedWins: Record<string, number> = { ...wins };
    const updatedLosses: Record<string, number> = { ...losses };
    const updatedTies: Record<string, number> = { ...ties };

    switch (outcome) {
      case DuelOutcome.LEFT_WINS:
        updatedWins[leftId] = (updatedWins[leftId] ?? 0) + 1;
        updatedLosses[rightId] = (updatedLosses[rightId] ?? 0) + 1;
        break;
      case DuelOutcome.RIGHT_WINS:
        updatedWins[rightId] = (updatedWins[rightId] ?? 0) + 1;
        updatedLosses[leftId] = (updatedLosses[leftId] ?? 0) + 1;
        break;
      case DuelOutcome.LOVE_BOTH:
        updatedWins[leftId] = (updatedWins[leftId] ?? 0) + 1;
        updatedWins[rightId] = (updatedWins[rightId] ?? 0) + 1;
        break;
      case DuelOutcome.MEHH:
        updatedLosses[leftId] = (updatedLosses[leftId] ?? 0) + 1;
        updatedLosses[rightId] = (updatedLosses[rightId] ?? 0) + 1;
        break;
    }

    const pairKey = this.canonicalPairKey(leftId, rightId);
    const updatedPairHistory = [...pairHistory, pairKey].slice(-MAX_HISTORY_SIZE);

    const winnerNewElo =
      outcome === DuelOutcome.LEFT_WINS
        ? newLeftRating
        : outcome === DuelOutcome.RIGHT_WINS
          ? newRightRating
          : Math.max(newLeftRating, newRightRating);

    return {
      updatedRatings,
      updatedWins,
      updatedLosses,
      updatedTies,
      updatedPairHistory,
      winnerNewElo,
    };
  }

  selectNextPair(
    songs: readonly BeatlesSong[],
    ratings: Record<string, number>,
    wins: Record<string, number>,
    losses: Record<string, number>,
    ties: Record<string, number>,
    pairHistory: readonly string[],
    completedRounds: number,
    targetRounds: number,
  ): [BeatlesSong, BeatlesSong] {
    if (songs.length < 2) {
      throw new Error('At least two songs are required for a duel.');
    }

    const matchCounts: Record<string, number> = {};
    for (const s of songs) {
      matchCounts[s.id] = (wins[s.id] ?? 0) + (losses[s.id] ?? 0) + (ties[s.id] ?? 0);
    }
    const recentSet = new Set(pairHistory.slice(-80));

    // 100% CATALOG COVERAGE SWEEP FIRST
    const unseen = songs.filter((s) => (matchCounts[s.id] ?? 0) === 0);
    if (unseen.length >= 2) {
      const shuffledUnseen = this.shuffle(unseen);
      const anchor = shuffledUnseen[0];
      let bestOpponent = shuffledUnseen[1];
      let bestScore = Number.POSITIVE_INFINITY;
      for (let i = 1; i < shuffledUnseen.length; i += 1) {
        const candidate = shuffledUnseen[i];
        const sameAlbumNudge = candidate.album === anchor.album ? 40.0 : 0.0;
        const score = sameAlbumNudge + this.randomRange(0, 25);
        if (score < bestScore) {
          bestScore = score;
          bestOpponent = candidate;
        }
      }
      return this.random() < 0.5 ? [anchor, bestOpponent] : [bestOpponent, anchor];
    }

    if (unseen.length === 1) {
      const anchor = unseen[0];
      const anchorRating = ratings[anchor.id] ?? INITIAL_ELO;
      let bestOpponent = songs.find((s) => s.id !== anchor.id) ?? songs[0];
      let bestScore = Number.POSITIVE_INFINITY;
      for (const candidate of songs) {
        if (candidate.id === anchor.id) continue;
        const pairKey = this.canonicalPairKey(anchor.id, candidate.id);
        const repeatPenalty = recentSet.has(pairKey) ? 5000.0 : 0.0;
        const playPenalty = (matchCounts[candidate.id] ?? 0) * 60.0;
        const ratingDiff = Math.abs((ratings[candidate.id] ?? INITIAL_ELO) - anchorRating);
        const sameAlbumNudge = candidate.album === anchor.album ? 25.0 : 0.0;
        const score =
          repeatPenalty + playPenalty + ratingDiff + sameAlbumNudge + this.randomRange(0, 20);
        if (score < bestScore) {
          bestScore = score;
          bestOpponent = candidate;
        }
      }
      return this.random() < 0.5 ? [anchor, bestOpponent] : [bestOpponent, anchor];
    }

    // SWISS ELO REFINEMENT FOR TOP 27
    const ranked = this.rankSongs(songs, ratings, wins, losses, ties).map((r) => r.song);
    const progress = completedRounds / Math.max(1, targetRounds);

    let poolSize: number;
    if (progress < 0.72) {
      poolSize = Math.min(ranked.length, Math.max(TOP_COUNT + 20, Math.floor(ranked.length * 0.55)));
    } else if (progress < 0.88) {
      poolSize = Math.min(ranked.length, TOP_COUNT + 15);
    } else {
      poolSize = Math.min(ranked.length, TOP_COUNT + 4);
    }
    const candidatePool = ranked.slice(0, poolSize);

    const sortedByNeed = this.shuffle(candidatePool).sort(
      (a, b) => (matchCounts[a.id] ?? 0) - (matchCounts[b.id] ?? 0),
    );
    const anchorCandidates = sortedByNeed.slice(0, Math.min(5, sortedByNeed.length));
    const anchor = anchorCandidates[Math.floor(this.random() * anchorCandidates.length)];
    const anchorRating = ratings[anchor.id] ?? INITIAL_ELO;

    let bestOpponent = songs.find((s) => s.id !== anchor.id) ?? songs[0];
    let bestScore = Number.POSITIVE_INFINITY;
    for (const candidate of candidatePool) {
      if (candidate.id === anchor.id) continue;
      const pairKey = this.canonicalPairKey(anchor.id, candidate.id);
      const repeatPenalty = recentSet.has(pairKey) ? 5000.0 : 0.0;
      const ratingDiff = Math.abs((ratings[candidate.id] ?? INITIAL_ELO) - anchorRating);
      const playPenalty = (matchCounts[candidate.id] ?? 0) * 14.0;
      const sameAlbumNudge = candidate.album === anchor.album ? 25.0 : 0.0;
      const jitter = this.randomRange(0, 35);
      const score = repeatPenalty + ratingDiff + playPenalty + sameAlbumNudge + jitter;
      if (score < bestScore) {
        bestScore = score;
        bestOpponent = candidate;
      }
    }

    return this.random() < 0.5 ? [anchor, bestOpponent] : [bestOpponent, anchor];
  }

  canonicalPairKey(a: string, b: string): string {
    return a <= b ? `${a}|${b}` : `${b}|${a}`;
  }
}

export const eloMatchmakerEngine = new EloMatchmakerEngine();
