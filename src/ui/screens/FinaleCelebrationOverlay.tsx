import React from 'react';
import { Award, Disc3, Share2, Sparkles } from 'lucide-react';
import {
  getDisplayTitleWithVersion,
  RankedSong,
  TrackMediaMetadata,
} from '../../domain/model/beatlesModels';
import {
  AlbumCoverArtwork,
  NewYear2027FireworksCanvas,
  SpinningVinylDisc,
} from '../components/VinylVisuals';

interface FinaleCelebrationOverlayProps {
  top27: RankedSong[];
  totalRounds: number;
  mediaBySongId: Record<string, TrackMediaMetadata>;
  onShareFinale: () => void;
  onExploreTop27: () => void;
}

export const FinaleCelebrationOverlay: React.FC<FinaleCelebrationOverlayProps> = ({
  top27,
  totalRounds,
  mediaBySongId,
  onShareFinale,
  onExploreTop27,
}) => {
  const champion = top27[0];
  const top5 = top27.slice(0, 5);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-[#161412]/96 p-4 text-[#F5EFE0]">
      <NewYear2027FireworksCanvas />

      <div className="animate-fade-in-up relative z-10 my-auto w-full max-w-lg rounded-3xl border border-[#E2B454]/45 bg-[#1F1C18]/92 p-6 text-center shadow-2xl backdrop-blur-md sm:p-8">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-[#513806] px-3.5 py-1 font-mono-counter text-[11px] font-bold tracking-[0.2em] text-[#FBE6B5] uppercase">
          <Sparkles className="h-3.5 w-3.5 text-[#E2B454]" />
          2027 MASTER PRESSED
        </div>

        <h1 className="mt-3 font-display text-3xl font-extrabold tracking-tight text-[#FAF5E8] sm:text-4xl">
          Happy 2027!
        </h1>
        <p className="mt-1 text-xs text-[#C2B7A3] sm:text-sm">
          Your definitive Top 27 Beatles playlist is locked in after{' '}
          <strong className="font-mono-counter text-[#E2B454]">{totalRounds}</strong> head-to-head
          duels.
        </p>

        {/* #1 Champion Showcase */}
        {champion && (
          <div className="mt-5 rounded-2xl border border-[#E2B454]/40 bg-[#29241E]/90 p-4">
            <div className="flex items-center justify-center gap-1.5 text-xs font-bold tracking-wider text-[#E2B454] uppercase">
              <Award className="h-4 w-4" />
              Your #1 Beatles Song for 2027
            </div>
            <div className="mt-3 flex items-center justify-center gap-4">
              <div className="w-24 shrink-0 sm:w-28">
                <AlbumCoverArtwork
                  song={champion.song}
                  artworkUrl={mediaBySongId[champion.song.id]?.artworkUrl}
                  showPlayControls={false}
                />
              </div>
              <SpinningVinylDisc size={84} isSpinning isGoldEdition centerLabel="#1" />
            </div>
            <h2 className="mt-3 font-display text-2xl font-bold text-[#FAF5E8]">
              {getDisplayTitleWithVersion(champion.song)}
            </h2>
            <p className="mt-0.5 text-xs text-[#C2B7A3]">
              {champion.song.album} ({champion.song.year}) ·{' '}
              <span className="font-mono-counter text-[#E2B454]">
                {Math.round(champion.elo)} Elo
              </span>
            </p>
          </div>
        )}

        {/* Top 5 Highlights */}
        <div className="mt-4 space-y-1.5 text-left">
          {top5.map((entry) => (
            <div
              key={entry.song.id}
              className="flex items-center justify-between gap-2 rounded-xl bg-white/5 px-3 py-2 text-xs"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="font-mono-counter font-bold text-[#E2B454]">#{entry.rank}</span>
                <span className="truncate font-semibold text-[#FAF5E8]">
                  {getDisplayTitleWithVersion(entry.song)}
                </span>
              </div>
              <span className="shrink-0 text-[11px] text-[#C2B7A3]">{entry.song.year}</span>
            </div>
          ))}
        </div>

        {/* Actions */}
        <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
          <button
            type="button"
            onClick={onShareFinale}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#E2B454]/60 bg-[#29241E] px-4 py-2.5 text-xs font-bold text-[#FBE6B5] transition hover:bg-[#342D25] cursor-pointer"
          >
            <Share2 className="h-4 w-4" />
            Share My 2027 Playlist
          </button>
          <button
            type="button"
            onClick={onExploreTop27}
            className="inline-flex min-h-[48px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#E2B454] px-4 py-2.5 text-xs font-extrabold text-[#2C1D00] shadow-lg transition hover:brightness-105 cursor-pointer"
          >
            <Disc3 className="h-4 w-4" />
            View Full Top 27 &amp; Export
          </button>
        </div>
      </div>
    </div>
  );
};
