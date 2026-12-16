import React from 'react';

interface LaulsLoadingOverlayProps {
  progress: number;
  fadingOut: boolean;
  hadAssetError: boolean;
}

export const LaulsLoadingOverlay: React.FC<LaulsLoadingOverlayProps> = ({
  progress,
  fadingOut,
}) => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Loading your experience"
    className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#06152e] px-6 text-white transition-opacity duration-500 motion-reduce:transition-none ${
      fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
    }`}
  >
    <div className="flex w-full max-w-[400px] flex-col items-center text-center">
      <img
        src="/assets/lauls-limited-logo.png"
        alt="Lauls Limited"
        width={1760}
        height={272}
        className="h-auto w-[min(280px,74vw)] select-none"
      />

      <div
        role="progressbar"
        aria-label="Loading your experience"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(progress)}
        className="mt-7 h-1.5 w-full overflow-hidden rounded-full bg-white/15"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-[#0098f7] via-[#006bd6] to-[#38bdf8] transition-[width] duration-300 ease-out motion-reduce:transition-none"
          style={{ width: `${progress}%` }}
        />
      </div>

      <p className="mt-4 text-[1.05rem] font-normal tracking-tight text-slate-200">
        Loading your experience
      </p>
    </div>
  </div>
);
