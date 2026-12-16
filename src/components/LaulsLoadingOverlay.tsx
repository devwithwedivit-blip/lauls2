import React from 'react';

interface LaulsLoadingOverlayProps {
  progress: number;
  fadingOut: boolean;
  hadAssetError: boolean;
}

export const LaulsLoadingOverlay: React.FC<LaulsLoadingOverlayProps> = ({
  progress,
  fadingOut,
  hadAssetError,
}) => (
  <div
    role="status"
    aria-live="polite"
    aria-label="Loading the LAULS logistics story"
    className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#06152e] px-6 text-white transition-opacity duration-500 motion-reduce:transition-none ${
      fadingOut ? 'pointer-events-none opacity-0' : 'opacity-100'
    }`}
  >
    <div className="w-full max-w-[430px]">
      <div className="inline-flex items-center border-b-[3px] border-[#16a34a] pb-2 text-[2rem] font-black italic leading-none tracking-tight">
        <span className="text-white">LAULS</span>
      </div>

      <p className="mt-8 text-[0.7rem] font-semibold uppercase tracking-[0.18em] text-sky-300">
        Industrial Logistics · 3D Story
      </p>
      <h1 className="mt-2 text-[clamp(1.65rem,1.25rem+1.6vw,2.15rem)] font-medium leading-tight tracking-tight text-white">
        Preparing your journey
      </h1>
      <p className="mt-2 text-[0.9rem] leading-relaxed text-slate-300">
        Loading the logistics yards, rail assets, and 3D scene.
      </p>

      <div
        role="progressbar"
        aria-label="Loading logistics scene"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="mt-8 h-2 overflow-hidden rounded-full bg-white/15"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-sky-400 via-[#006bd6] to-[#16a34a] transition-[width] duration-300 ease-out motion-reduce:transition-none"
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-4 text-[0.75rem]">
        <span className="text-slate-400">
          {hadAssetError
            ? 'Continuing with available scene assets'
            : 'Loading environments, 3D assets, and animation'}
        </span>
        <span className="shrink-0 font-mono tabular-nums text-sky-200">
          {Math.round(progress)}%
        </span>
      </div>
    </div>
  </div>
);
