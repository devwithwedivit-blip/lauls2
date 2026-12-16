import React, { useEffect, useId, useRef } from 'react';

interface LottieAnimation {
  setSpeed: (speed: number) => void;
  destroy: () => void;
}

interface LottieRuntime {
  loadAnimation: (options: {
    container: HTMLElement;
    renderer: 'svg';
    loop: boolean;
    autoplay: boolean;
    path: string;
  }) => LottieAnimation;
}

let lottieRuntimePromise: Promise<LottieRuntime> | null = null;

const getLottieRuntime = (): Promise<LottieRuntime> => {
  const loadedRuntime = (window as Window & { lottie?: LottieRuntime }).lottie;
  if (loadedRuntime) return Promise.resolve(loadedRuntime);
  if (lottieRuntimePromise) return lottieRuntimePromise;

  lottieRuntimePromise = new Promise<LottieRuntime>((resolve, reject) => {
    const script = document.createElement('script');
    script.src = '/assets/lottie.min.js';
    script.async = true;
    script.onload = () => {
      const runtime = (window as Window & { lottie?: LottieRuntime }).lottie;
      if (runtime) resolve(runtime);
      else reject(new Error('The Lauls globe animation could not be loaded.'));
    };
    script.onerror = () => reject(new Error('The Lauls globe animation could not be loaded.'));
    document.head.appendChild(script);
  }).catch((error: unknown) => {
    lottieRuntimePromise = null;
    throw error;
  });

  return lottieRuntimePromise;
};

interface Metric {
  value: number;
  from?: number;
  suffix: string;
  comma?: boolean;
  label: string;
}

const METRICS: readonly Metric[] = [
  { value: 1933, from: 1900, suffix: '', label: 'Founded' },
  { value: 1_000_000, suffix: '+ MT', comma: true, label: 'Annual steel logistics' },
  { value: 12, suffix: '', label: 'National distribution hubs' },
  { value: 400, suffix: '+', label: 'Owned commercial vehicles' },
  { value: 35, suffix: '+', label: 'Zero-emission 55T EVs' },
  { value: 25, suffix: ' MW', label: 'Captive solar power' },
] as const;

const formatMetric = (value: number, useComma: boolean) =>
  useComma ? Math.round(value).toLocaleString('en-US') : Math.round(value).toString();

export const LaulsGlobeSection: React.FC = () => {
  const uid = useId().replace(/:/g, '');
  const sectionRef = useRef<HTMLElement | null>(null);
  const globeStageRef = useRef<HTMLDivElement | null>(null);
  const animationContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const container = animationContainerRef.current;
    if (!container) return;

    let cancelled = false;
    let animation: LottieAnimation | null = null;

    getLottieRuntime()
      .then((runtime) => {
        if (cancelled) return;
        animation = runtime.loadAnimation({
          container,
          renderer: 'svg',
          loop: true,
          autoplay: !window.matchMedia('(prefers-reduced-motion: reduce)').matches,
          path: '/assets/lauls-planet-lottie.json',
        });
        animation.setSpeed(0.75);
      })
      .catch(() => {
        // The static globe image remains visible if the animation cannot load.
      });

    return () => {
      cancelled = true;
      animation?.destroy();
    };
  }, []);

  useEffect(() => {
    const stage = globeStageRef.current;
    if (!stage || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const handlePointerMove = (event: PointerEvent) => {
      const nx = (event.clientX / window.innerWidth - 0.5) * 2;
      const ny = (event.clientY / window.innerHeight - 0.5) * 2;
      stage.style.transform = `translate3d(${nx * -7}px, ${ny * -7}px, 0)`;
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    return () => window.removeEventListener('pointermove', handlePointerMove);
  }, []);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const metricElements = Array.from(
      section.querySelectorAll<HTMLElement>('[data-metric-target]')
    );
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let animationFrame = 0;

    const animateMetrics = () => {
      const start = performance.now();
      const duration = reducedMotion ? 0 : 1200;

      const tick = (now: number) => {
        const progress = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);

        metricElements.forEach((element) => {
          const target = Number(element.dataset.metricTarget);
          const from = Number(element.dataset.metricFrom ?? 0);
          const value = from + (target - from) * eased;
          const suffix = element.dataset.metricSuffix ?? '';
          const useComma = element.dataset.metricComma === 'true';
          element.textContent = `${formatMetric(value, useComma)}${suffix}`;
        });

        if (progress < 1) animationFrame = requestAnimationFrame(tick);
      };

      animationFrame = requestAnimationFrame(tick);
    };

    if (typeof IntersectionObserver === 'undefined') {
      animateMetrics();
      return () => cancelAnimationFrame(animationFrame);
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        observer.disconnect();
        animateMetrics();
      },
      { threshold: 0.2 }
    );
    observer.observe(section);

    return () => {
      observer.disconnect();
      cancelAnimationFrame(animationFrame);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      id="lauls-globe"
      aria-labelledby={`lauls-globe-heading-${uid}`}
      className="relative w-full overflow-hidden border-t border-slate-200 bg-[#f4f4f4] text-[#0a1628]"
    >
      <div className="mx-auto max-w-[1480px] px-6 py-14 sm:px-10 sm:py-20 lg:px-14">
        <header className="mx-auto max-w-[760px] text-center">
          <p className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#006bd6]">
            LAULS.IN · Global &amp; Industrial Scale
          </p>
          <h2
            id={`lauls-globe-heading-${uid}`}
            className="mt-2 text-[clamp(1.85rem,1.25rem+2.2vw,3.1rem)] font-medium leading-[1.1] tracking-[-0.025em] text-slate-950 [text-wrap:balance]"
          >
            Built to move industry forward.
          </h2>
        </header>

        <div className="relative mx-auto mt-6 grid min-h-[29rem] w-full max-w-[1220px] place-items-center sm:mt-8 sm:min-h-[40rem] lg:min-h-[48rem]">
          <div
            ref={globeStageRef}
            className="pointer-events-none absolute left-1/2 top-1/2 aspect-square w-[min(106vw,760px)] -translate-x-1/2 -translate-y-1/2 transition-transform duration-300 ease-out sm:w-[min(86vw,760px)]"
          >
            <img
              src="/assets/planet.webp"
              alt=""
              className="absolute inset-0 h-full w-full select-none object-contain"
              loading="lazy"
              decoding="async"
            />
            <div
              ref={animationContainerRef}
              className="absolute inset-0 z-[1] h-full w-full"
              aria-hidden="true"
            />
          </div>

          <div className="relative z-10 grid w-full grid-cols-2 items-center gap-x-3 gap-y-8 text-center sm:gap-x-8 sm:gap-y-12 md:grid-cols-3 md:gap-x-12">
            {METRICS.map(({ value, from, suffix, comma, label }) => (
              <div key={label} className="flex min-w-0 flex-col items-center">
                <p
                  className="whitespace-nowrap text-[clamp(1.65rem,5.8vw,4.1rem)] font-normal leading-[1.05] tracking-[-0.025em] text-[#0a1628] [text-shadow:0_1px_18px_rgba(244,244,244,0.72)] sm:text-[clamp(2rem,4.4vw,4.1rem)]"
                  data-metric-target={value}
                  data-metric-from={from}
                  data-metric-suffix={suffix}
                  data-metric-comma={comma}
                >
                  {formatMetric(value, Boolean(comma))}{suffix}
                </p>
                <p className="mt-1 max-w-[15ch] text-[0.78rem] font-medium leading-[1.25] text-[#253a5a] sm:mt-2 sm:max-w-none sm:text-[0.95rem]">
                  {label}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
