import {
  BeatlesSong,
  DuelOutcome,
  getDisplayTitleWithVersion,
  getRevealRemainingRounds,
  MatchWinnerRevealState,
  RankedSong,
} from '../../domain/model/beatlesModels';

function getAppShareUrl(): string {
  if (typeof window !== 'undefined' && window.location?.origin) {
    const cleanPath = (window.location.pathname || '/').replace(/index\.html$/, '');
    return `${window.location.origin}${cleanPath}`;
  }
  return 'https://ais-pre-ibttblprdu6j7gfmyhcyoq-494223715200.us-west2.run.app';
}

export function buildMatchWinnerShareText(reveal: MatchWinnerRevealState): string {
  const appUrl = getAppShareUrl();
  const remaining = getRevealRemainingRounds(reveal);
  const progressLine = `${reveal.completedRounds} matches done · ${remaining} left to lock in my Top 27 for 2027!`;

  if (reveal.outcome === DuelOutcome.LOVE_BOTH) {
    return [
      'Impossible Beatles matchup in 27 for 27 — I hit Love Both!!! on:',
      `❤️ "${getDisplayTitleWithVersion(reveal.leftMovement.song)}" (${reveal.leftMovement.song.album}) & "${getDisplayTitleWithVersion(reveal.rightMovement.song)}" (${reveal.rightMovement.song.album})`,
      '',
      progressLine,
      `Build your 2027 Beatles playlist: ${appUrl}`,
    ].join('\n');
  }

  if (reveal.outcome === DuelOutcome.MEHH) {
    return [
      'In 27 for 27, I called "Mehh" on both tracks:',
      `"${getDisplayTitleWithVersion(reveal.leftMovement.song)}" (${reveal.leftMovement.song.album}) & "${getDisplayTitleWithVersion(reveal.rightMovement.song)}" (${reveal.rightMovement.song.album})`,
      '',
      progressLine,
      `Build your 2027 Beatles playlist: ${appUrl}`,
    ].join('\n');
  }

  return [
    'In 27 for 27 - Your 2027 Beatles Studio Ranker, I picked:',
    `🏆 "${getDisplayTitleWithVersion(reveal.winnerSong)}" (${reveal.winnerSong.album}, ${reveal.winnerSong.year})`,
    `over "${getDisplayTitleWithVersion(reveal.loserSong)}" (${reveal.loserSong.album})`,
    '',
    progressLine,
    `Rank your own Top 27 for 2027: ${appUrl}`,
  ].join('\n');
}

export function buildActiveMatchupShareText(
  left: BeatlesSong,
  right: BeatlesSong,
  completedRounds: number,
  targetRounds: number,
): string {
  const appUrl = getAppShareUrl();
  const remaining = Math.max(0, targetRounds - completedRounds);
  return [
    'Tough Beatles duel in 27 for 27! Which one would you pick for your 2027 playlist?',
    `🎵 "${getDisplayTitleWithVersion(left)}" (${left.album})`,
    '   vs.',
    `🎵 "${getDisplayTitleWithVersion(right)}" (${right.album})`,
    '',
    `${completedRounds} matches done · ${remaining} left to finish my Top 27 for 2027!`,
    `Try 27 for 27: ${appUrl}`,
  ].join('\n');
}

export function buildFinalePlaylistShareText(
  top27: RankedSong[],
  totalRounds: number,
  youtubePlaylistUrl?: string | null,
): string {
  const appUrl = getAppShareUrl();
  const top5 = top27.slice(0, 5);
  const lines: string[] = [
    `🎉 My 27 for 27 Beatles Playlist for 2027 is officially pressed after ${totalRounds} head-to-head matches!`,
    '',
    ...top5.map(
      (entry) =>
        `#${entry.rank} ${getDisplayTitleWithVersion(entry.song)} (${entry.song.album})`,
    ),
  ];
  if (top27.length > 5) {
    lines.push(`…plus ${top27.length - 5} more classics in my full Top 27!`);
  }
  if (youtubePlaylistUrl && youtubePlaylistUrl.trim().length > 0) {
    lines.push('', `Listen on YouTube Music: ${youtubePlaylistUrl}`);
  }
  lines.push('', `Discover your own Top 27 for 2027: ${appUrl}`);
  return lines.join('\n');
}

export function buildPlainTracklist(top27: RankedSong[], title: string): string {
  const lines: string[] = [`${title} — 27 for 27`, ''];
  for (const entry of top27) {
    const num = String(entry.rank).padStart(2, '0');
    lines.push(
      `${num}. ${getDisplayTitleWithVersion(entry.song)} — ${entry.song.album} (${entry.song.year})`,
    );
  }
  return lines.join('\n');
}

export async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }
  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

export async function shareText(
  title: string,
  text: string,
): Promise<'shared' | 'copied' | 'failed'> {
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'shared';
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        return 'shared';
      }
      // Fall through to clipboard copy
    }
  }
  const copied = await copyToClipboard(text);
  return copied ? 'copied' : 'failed';
}

export function openExternalUrl(url: string): void {
  const a = document.createElement('a');
  a.href = url;
  a.target = '_blank';
  a.rel = 'noopener noreferrer';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}
