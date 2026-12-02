import React, { useEffect, useState } from 'react';
import { Download, Share, Smartphone, WifiOff, X } from 'lucide-react';
import { usePWAInstall } from '../../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  compact?: boolean;
  className?: string;
}

export const PWAInstallButton: React.FC<PWAInstallButtonProps> = ({
  compact = false,
  className = '',
}) => {
  const { showInstallButton, isIOS, triggerInstall } = usePWAInstall();
  const [showIosModal, setShowIosModal] = useState(false);

  if (!showInstallButton) return null;

  const handleClick = async () => {
    const result = await triggerInstall();
    if (result === 'ios') {
      setShowIosModal(true);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex items-center justify-center gap-2 rounded-[var(--era-radius-sm)] border border-[var(--era-outline-variant)] bg-[var(--era-surface-lowest)] px-3 py-2 text-xs font-semibold text-[var(--era-on-bg)] shadow-xs transition hover:border-[var(--era-primary)] hover:bg-[var(--era-primary-container)] hover:text-[var(--era-on-primary-container)] min-h-[40px] cursor-pointer ${className}`}
        title="Install 27 for 27 as an app"
      >
        <Download className="h-4 w-4 shrink-0" />
        {!compact && <span>{isIOS ? 'Add to Home Screen' : 'Install App'}</span>}
      </button>

      {showIosModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
          onClick={() => setShowIosModal(false)}
        >
          <div
            className="w-full max-w-sm rounded-2xl border border-[#4B4337] bg-[#1F1C18] p-6 text-[#F5EFE0] shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#513806] text-[#E2B454]">
                  <Smartphone className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-display text-lg font-bold">Install 27 for 27</h3>
                  <p className="text-xs text-[#C2B7A3]">Add to your iOS Home Screen</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIosModal(false)}
                className="flex h-9 w-9 items-center justify-center rounded-full text-[#C2B7A3] hover:bg-white/10"
                aria-label="Close install guide"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <ol className="mt-4 space-y-3 text-sm text-[#F5EFE0]/90">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E2B454] text-xs font-bold text-[#2C1D00]">
                  1
                </span>
                <span>
                  Tap the <Share className="mx-1 inline h-4 w-4 text-[#E2B454]" />{' '}
                  <strong>Share</strong> button in Safari&apos;s toolbar.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E2B454] text-xs font-bold text-[#2C1D00]">
                  2
                </span>
                <span>
                  Scroll down and tap <strong>Add to Home Screen</strong>.
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E2B454] text-xs font-bold text-[#2C1D00]">
                  3
                </span>
                <span>
                  Tap <strong>Add</strong> to launch 27 for 27 full-screen with offline support.
                </span>
              </li>
            </ol>
            <button
              type="button"
              onClick={() => setShowIosModal(false)}
              className="mt-5 w-full rounded-xl bg-[#E2B454] py-2.5 text-sm font-bold text-[#2C1D00] hover:brightness-105 cursor-pointer"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const [isOffline, setIsOffline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? !navigator.onLine : false,
  );

  useEffect(() => {
    const goOffline = () => setIsOffline(true);
    const goOnline = () => setIsOffline(false);
    window.addEventListener('offline', goOffline);
    window.addEventListener('online', goOnline);
    return () => {
      window.removeEventListener('offline', goOffline);
      window.removeEventListener('online', goOnline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-20 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-full border border-[#E2B454]/40 bg-[#161412]/95 px-4 py-2 text-xs font-semibold text-[#F5EFE0] shadow-xl md:bottom-6"
    >
      <WifiOff className="h-3.5 w-3.5 text-[#E2B454]" />
      <span>Offline mode — local catalog &amp; intro cues ready; cloud sync resumes when online</span>
    </div>
  );
};
