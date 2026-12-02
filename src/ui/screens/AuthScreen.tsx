import React from 'react';
import { Cloud, Disc3, Loader2, ShieldCheck } from 'lucide-react';
import { PWAInstallButton } from '../components/PWAComponents';
import { SpinningVinylDisc } from '../components/VinylVisuals';
import { assetUrl } from '../util/assetUrl';

interface AuthScreenProps {
  isSigningIn: boolean;
  errorMessage: string | null;
  onGoogleSignIn: () => void;
}

export const AuthScreen: React.FC<AuthScreenProps> = ({
  isSigningIn,
  errorMessage,
  onGoogleSignIn,
}) => {
  return (
    <div className="relative flex min-h-screen w-full items-center justify-center overflow-hidden bg-[#161412] px-4 py-8 text-[#F5EFE0]">
      {/* Atmospheric Abbey Road Studio Hero Backdrop */}
      <img
        src={assetUrl('images/img_studio_hero.jpg')}
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-35"
      />
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#161412]/70 via-[#161412]/80 to-[#161412]" />

      {/* Top-right Install App button when installable */}
      <div className="absolute right-4 top-4 z-20">
        <PWAInstallButton className="!border-[#4B4337] !bg-[#1F1C18]/90 !text-[#F5EFE0] hover:!border-[#E2B454]" />
      </div>

      {/* Main Collector's Card */}
      <div className="relative z-10 w-full max-w-md rounded-3xl border border-[#4B4337] bg-[#1F1C18]/92 p-7 text-center shadow-2xl backdrop-blur-md sm:p-9">
        <div className="mx-auto flex justify-center">
          <SpinningVinylDisc size={86} isSpinning isGoldEdition centerLabel="27" />
        </div>

        <p className="mt-5 font-mono-counter text-[11px] font-semibold tracking-[0.26em] text-[#E2B454] uppercase">
          ABBEY ROAD STUDIO EDITION
        </p>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tight text-[#FAF5E8]">
          27 for 27
        </h1>
        <p className="mt-1.5 text-sm font-medium text-[#C2B7A3]">
          Your 2027 Beatles Studio Ranker
        </p>

        <p className="mt-4 text-xs leading-relaxed text-[#C2B7A3]/90 sm:text-sm">
          Duel head-to-head across 5 iconic Beatles eras with 25-second audio previews, save your
          progress to the cloud, and press your Top 27 directly to YouTube Music.
        </p>

        {errorMessage && (
          <div className="mt-4 rounded-xl border border-[#EA8D80]/40 bg-[#6B2219]/60 px-3.5 py-2.5 text-left text-xs text-[#FDE8E5]">
            {errorMessage}
          </div>
        )}

        <button
          type="button"
          disabled={isSigningIn}
          onClick={onGoogleSignIn}
          className="mt-6 flex min-h-[52px] w-full items-center justify-center gap-3 rounded-xl bg-[#FAF5E8] px-5 py-3 text-sm font-bold text-[#1D1B18] shadow-lg transition hover:bg-white active:scale-[0.99] disabled:opacity-65 cursor-pointer"
        >
          {isSigningIn ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin text-[#B68322]" />
              <span>Signing in with Google…</span>
            </>
          ) : (
            <>
              <svg viewBox="0 0 24 24" className="h-5 w-5 shrink-0" aria-hidden="true">
                <path
                  fill="#4285F4"
                  d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65Z"
                />
                <path
                  fill="#34A853"
                  d="M12 24c3.24 0 5.95-1.07 7.93-2.9l-3.87-3a7.17 7.17 0 0 1-10.67-3.76H1.4v3.09A12 12 0 0 0 12 24Z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.39 14.34a7.2 7.2 0 0 1 0-4.68V6.57H1.4a12 12 0 0 0 0 10.86l3.99-3.09Z"
                />
                <path
                  fill="#EA4335"
                  d="M12 4.75c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.4 6.57l3.99 3.09A7.16 7.16 0 0 1 12 4.75Z"
                />
              </svg>
              <span>Sign in with Google</span>
            </>
          )}
        </button>

        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-[11px] text-[#C2B7A3]">
          <span className="inline-flex items-center gap-1.5">
            <Cloud className="h-3.5 w-3.5 text-[#E2B454]" />
            Firestore Cloud Sync
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Disc3 className="h-3.5 w-3.5 text-[#E2B454]" />
            319 Beatles Tracks
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[#E2B454]" />
            Private Archive
          </span>
        </div>
      </div>
    </div>
  );
};
