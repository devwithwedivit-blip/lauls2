import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  computeEnvironmentImageRect,
  computeStage4EnvironmentImageRect,
} from '../world/isoProjection';
import {
  STORY_CHAPTERS,
  buildIsoCameraState,
  evaluateStoryAtProgress,
  type StoryChapter,
} from '../world/storyTimeline';
import { renderIsoMap2D } from '../world/renderIsoMap2D';
import type { TruckLayerController } from '../world/createTruckLayer';
import {
  ENVIRONMENT_MEDIA_KEY,
  STAGE4_MEDIA_KEY,
} from '../utils/optimizedMediaKeys';
import { getRenderPixelRatio } from '../utils/renderPixelRatio';
import { loadResponsiveImage } from '../utils/responsiveImage';
import {
  YardHotspotOverlay,
  type YardHotspotOverlayHandle,
} from './YardHotspotOverlay';
import {
  LaulsUtilityBar,
  type LaulsDialogMode,
  type LaulsLocale,
  type LaulsUtilityBarHandle,
} from './LaulsUtilityBar';

const LazyLaulsEvHeroSection = React.lazy(() =>
  import('./LaulsEvHeroSection').then((module) => ({ default: module.LaulsEvHeroSection }))
);
const LazyLogisticsEcosystemSection = React.lazy(() =>
  import('./LogisticsEcosystemSection').then((module) => ({ default: module.LogisticsEcosystemSection }))
);
const LazyDistributionSection = React.lazy(() =>
  import('./DistributionSection').then((module) => ({ default: module.DistributionSection }))
);
const LazyProductsSection = React.lazy(() =>
  import('./ProductsSection').then((module) => ({ default: module.ProductsSection }))
);
const LazyValuesSection = React.lazy(() =>
  import('./ValuesSection').then((module) => ({ default: module.ValuesSection }))
);
const LazyGlobeSection = React.lazy(() =>
  import('./LaulsGlobeSection').then((module) => ({ default: module.LaulsGlobeSection }))
);
const LazyLeadershipSection = React.lazy(() =>
  import('./LaulsLeadershipSection').then((module) => ({ default: module.LaulsLeadershipSection }))
);
const LazyContactUsSection = React.lazy(() =>
  import('./ContactUsSection').then((module) => ({ default: module.ContactUsSection }))
);

const DeferredFooter: React.FC<{
  forceMount?: boolean;
  children: React.ReactNode;
}> = ({ forceMount = false, children }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [shouldMount, setShouldMount] = useState(forceMount);

  useEffect(() => {
    if (forceMount) {
      setShouldMount(true);
    }
  }, [forceMount]);

  useEffect(() => {
    if (shouldMount) return;
    const container = containerRef.current;
    if (!container || typeof IntersectionObserver === 'undefined') {
      setShouldMount(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) return;
        setShouldMount(true);
        observer.disconnect();
      },
      { rootMargin: '1200px 0px' }
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, [shouldMount]);

  return (
    <div
      ref={containerRef}
      className={shouldMount ? undefined : 'min-h-screen bg-white'}
      style={shouldMount ? undefined : { containIntrinsicSize: 'auto 1000px' }}
    >
      {shouldMount ? children : null}
    </div>
  );
};
function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

export const LogisticsScrollStory: React.FC<{ initialLocale?: LaulsLocale }> = ({
  initialLocale = 'EN',
}) => {
  const runwayRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvas2dRef = useRef<HTMLCanvasElement>(null);
  const threeMountRef = useRef<HTMLDivElement>(null);

  const truckLayerRef = useRef<TruckLayerController | null>(null);
  const hotspotOverlayRef = useRef<YardHotspotOverlayHandle | null>(null);
  const utilityBarRef = useRef<LaulsUtilityBarHandle | null>(null);
  const envImageRef = useRef<HTMLImageElement | null>(null);
  const stage4ImageRef = useRef<HTMLImageElement | null>(null);
  const truck3DReadyRef = useRef(false);
  const reducedMotionRef = useRef(false);

  const targetProgressRef = useRef(0);
  const smoothProgressRef = useRef(0);
  const lastUiBucketRef = useRef(-1);
  const lastChapterIdRef = useRef(STORY_CHAPTERS[0].id);

  const [is3DTruckReady, setIs3DTruckReady] = useState(false);
  const [activeChapter, setActiveChapter] = useState<StoryChapter>(STORY_CHAPTERS[0]);
  const [displayProgressPct, setDisplayProgressPct] = useState(0);
  const [locale, setLocale] = useState<LaulsLocale>(initialLocale);
  const [forceMountLower, setForceMountLower] = useState(false);

  const scrollToProgress = useCallback((p: number) => {
    const runway = runwayRef.current;
    if (!runway) return;
    const clamped = clamp01(p);
    const maxScroll = Math.max(1, runway.scrollHeight - window.innerHeight);
    const targetTop = runway.offsetTop + clamped * maxScroll;
    window.scrollTo({
      top: targetTop,
      behavior: reducedMotionRef.current ? 'auto' : 'smooth',
    });
  }, []);

  const navigateToSection = useCallback((sectionId: string) => {
    setForceMountLower(true);
    const behavior = reducedMotionRef.current ? 'auto' : 'smooth';
    let attempts = 0;
    const tryScroll = () => {
      const target = document.getElementById(sectionId);
      if (target) {
        target.scrollIntoView({ behavior });
        return;
      }
      if (attempts < 40) {
        attempts += 1;
        window.setTimeout(tryScroll, 50);
      }
    };
    requestAnimationFrame(tryScroll);
  }, []);

  const openUtilityDialog = useCallback(
    (mode: LaulsDialogMode, triggerEl?: HTMLElement | null) => {
      utilityBarRef.current?.openDialog(mode, triggerEl);
    },
    []
  );

  useEffect(() => {
    const handleStoryNavigation = (event: Event) => {
      const detail = (event as CustomEvent<
        | { type: 'section'; value: string }
        | { type: 'progress'; value: number }
      >).detail;
      if (detail?.type === 'section') navigateToSection(detail.value);
      if (detail?.type === 'progress') scrollToProgress(detail.value);
    };
    window.addEventListener('lauls:story-navigation', handleStoryNavigation);
    return () => window.removeEventListener('lauls:story-navigation', handleStoryNavigation);
  }, [navigateToSection, scrollToProgress]);

  useEffect(() => {
    const stage = stageRef.current;
    const canvas2d = canvas2dRef.current;
    const threeMount = threeMountRef.current;
    if (!stage || !canvas2d || !threeMount) return;

    const ctx2d = canvas2d.getContext('2d');
    if (!ctx2d) return;

    // 1. Reduced-motion preference listener
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const syncReducedMotion = () => {
      reducedMotionRef.current = mq.matches;
      truckLayerRef.current?.setReducedMotion(mq.matches);
    };
    syncReducedMotion();
    mq.addEventListener('change', syncReducedMotion);

    // 2. Viewport sizing state
    let viewW = Math.max(1, stage.clientWidth);
    let viewH = Math.max(1, stage.clientHeight);
    let dpr = getRenderPixelRatio();

    const configure2DCanvas = (w: number, h: number) => {
      viewW = Math.max(1, Math.floor(w));
      viewH = Math.max(1, Math.floor(h));
      dpr = getRenderPixelRatio();
      canvas2d.width = Math.floor(viewW * dpr);
      canvas2d.height = Math.floor(viewH * dpr);
      canvas2d.style.width = `${viewW}px`;
      canvas2d.style.height = `${viewH}px`;
    };
    configure2DCanvas(viewW, viewH);

    const paint2D = (
      frame: ReturnType<typeof evaluateStoryAtProgress>,
      isoCam: ReturnType<typeof buildIsoCameraState>
    ) => {
      ctx2d.save();
      ctx2d.setTransform(dpr, 0, 0, dpr, 0, 0);
      renderIsoMap2D(ctx2d, frame, isoCam, {
        environmentImage: envImageRef.current,
        stage4Image: stage4ImageRef.current,
        show2DFallbackTruck: !truck3DReadyRef.current,
      });
      ctx2d.restore();
    };

    // 3. Render both synchronized layers for a given scroll progress
    const renderAtProgress = (p: number) => {
      const frame = evaluateStoryAtProgress(p, 0, reducedMotionRef.current);
      const isoCam = buildIsoCameraState(frame, viewW, viewH);

      if (!truck3DReadyRef.current) {
        paint2D(frame, isoCam);
      }

      truckLayerRef.current?.syncFrame(frame, isoCam);
      const runway = runwayRef.current;
      const pastRunway = runway
        ? window.scrollY >
          runway.offsetTop + Math.max(1, runway.scrollHeight - window.innerHeight) + 12
        : false;
      const isYard1 = frame.activeLocation === 'yard1';
      hotspotOverlayRef.current?.syncFrame({
        activeLocation: frame.activeLocation,
        envRect: isYard1
          ? computeEnvironmentImageRect(isoCam)
          : computeStage4EnvironmentImageRect(isoCam),
        viewportWidth: viewW,
        viewportHeight: viewH,
        visible:
          !pastRunway &&
          (isYard1
            ? frame.camera.stage4TransitionAlpha < 0.35
            : frame.camera.stage4TransitionAlpha >= 0.45),
      });

      stage.dataset.storyProgress = p.toFixed(4);
      stage.dataset.storyPhase = frame.phase;
      stage.dataset.storyLocation = frame.activeLocation;
      stage.dataset.stage4Phase = frame.stage4.subPhase;
      stage.dataset.truck3dReady = truck3DReadyRef.current ? 'true' : 'false';

      const pct = Math.round(p * 100);
      if (pct !== lastUiBucketRef.current) {
        lastUiBucketRef.current = pct;
        setDisplayProgressPct(pct);
      }
      if (frame.chapter.id !== lastChapterIdRef.current) {
        lastChapterIdRef.current = frame.chapter.id;
        setActiveChapter(frame.chapter);
      }
    };

    // 4. Load the first scene's responsive environment while the 2D scene paints immediately.
    let unmounted = false;
    let stage4LoadStarted = false;
    let stage4LoadingImage: HTMLImageElement | null = null;
    let envLoadingImage: HTMLImageElement | null = null;
    let truckLayerIdleCallbackId: number | null = null;
    let truckLayerScrollIdleTimerId: number | null = null;
    let truckLayerLoadStarted = false;
    let stageIsVisible = true;
    const repaintCurrent = () => {
      if (unmounted) return;
      renderAtProgress(smoothProgressRef.current);
    };

    void loadResponsiveImage(ENVIRONMENT_MEDIA_KEY, {
      sizes: '100vw',
      fetchPriority: 'high',
      onImageCreated: (image) => {
        envLoadingImage = image;
      },
    }).then(
      (image) => {
        if (unmounted) return;
        envImageRef.current = image;
        repaintCurrent();
      },
      () => {
        if (unmounted) return;
        repaintCurrent();
      }
    );

    const startStage4Load = (priority: 'high' | 'low') => {
      if (stage4LoadStarted) {
        if (stage4LoadingImage && !stage4LoadingImage.complete) {
          stage4LoadingImage.fetchPriority = priority;
        }
        return;
      }

      stage4LoadStarted = true;
      void loadResponsiveImage(STAGE4_MEDIA_KEY, {
        sizes: '200vw',
        fetchPriority: priority,
        onImageCreated: (image) => {
          stage4LoadingImage = image;
        },
      }).then(
        (image) => {
          if (unmounted) return;
          stage4ImageRef.current = image;
          repaintCurrent();
        },
        () => {
          if (unmounted) return;
          repaintCurrent();
        }
      );
    };

    const updateRendererVisibility = () => {
      truckLayerRef.current?.setPaused(!stageIsVisible || document.hidden);
    };
    const visibilityObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver(([entry]) => {
            stageIsVisible = entry.isIntersecting;
            updateRendererVisibility();
          })
        : null;
    visibilityObserver?.observe(stage);
    document.addEventListener('visibilitychange', updateRendererVisibility);

    // 5. Load the procedural Three.js chunk after the first 2D frame is visible.
    let truckLayer: TruckLayerController | null = null;
    const startTruckLayer = () => {
      if (unmounted) return;
      void import('../world/createTruckLayer').then(async ({ createTruckLayer }) => {
        if (unmounted) return;
        let createdTruckLayer: TruckLayerController;
        try {
          createdTruckLayer = await createTruckLayer({
            container: threeMount,
            onBeforeRender: (frame, isoCam) => {
              paint2D(frame, isoCam);
            },
            onTruckReady: () => {
              if (!truck3DReadyRef.current) {
                truck3DReadyRef.current = true;
                setIs3DTruckReady(true);
                const frame = evaluateStoryAtProgress(
                  smoothProgressRef.current,
                  0,
                  reducedMotionRef.current
                );
                paint2D(frame, buildIsoCameraState(frame, viewW, viewH));
              }
            },
          });
        } catch {
          // Keep the responsive 2D scene available if WebGL is unavailable.
          return;
        }
        if (unmounted) {
          createdTruckLayer.dispose();
          return;
        }
        truckLayer = createdTruckLayer;
        truckLayerRef.current = truckLayer;
        truckLayer.setReducedMotion(reducedMotionRef.current);
        truckLayer.setPaused(!stageIsVisible || document.hidden);
        const frame = evaluateStoryAtProgress(
          smoothProgressRef.current,
          0,
          reducedMotionRef.current
        );
        truckLayer.syncFrame(frame, buildIsoCameraState(frame, viewW, viewH));
      }).catch(() => {
        // Keep the responsive 2D scene available if the 3D chunk fails to load.
      });
    };

    const scheduleTruckLayer = () => {
      if (unmounted || truckLayerLoadStarted || targetProgressRef.current <= 0.005) return;

      // Wait until scrolling settles before downloading and building the Three.js scene.
      // The canvas already paints a complete 2D fallback, so first paint and idle visits
      // do not pay for WebGL, model construction, or its animation loop.
      if (truckLayerScrollIdleTimerId !== null) {
        window.clearTimeout(truckLayerScrollIdleTimerId);
      }
      const idleWindow = window as Window & {
        requestIdleCallback?: (callback: IdleRequestCallback, options?: IdleRequestOptions) => number;
        cancelIdleCallback?: (id: number) => void;
      };
      if (truckLayerIdleCallbackId !== null) {
        idleWindow.cancelIdleCallback?.(truckLayerIdleCallbackId);
        truckLayerIdleCallbackId = null;
      }

      truckLayerScrollIdleTimerId = window.setTimeout(() => {
        truckLayerScrollIdleTimerId = null;
        const startWhenIdle = () => {
          truckLayerIdleCallbackId = null;
          if (unmounted || truckLayerLoadStarted) return;
          truckLayerLoadStarted = true;
          startTruckLayer();
        };
        if (idleWindow.requestIdleCallback) {
          truckLayerIdleCallbackId = idleWindow.requestIdleCallback(startWhenIdle);
        } else {
          startWhenIdle();
        }
      }, 800);
    };

    // 6. Scroll progress calculation & smooth damping loop
    let rafId = 0;
    let lastTime = performance.now();

    const computeScrollProgress = (): number => {
      const runway = runwayRef.current;
      if (!runway) return 0;
      const maxScroll = Math.max(1, runway.scrollHeight - window.innerHeight);
      const scrolled = window.scrollY - runway.offsetTop;
      return clamp01(scrolled / maxScroll);
    };

    const tick = (now: number) => {
      rafId = 0;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      const target = targetProgressRef.current;
      const current = smoothProgressRef.current;

      if (reducedMotionRef.current || Math.abs(target - current) < 0.00035) {
        smoothProgressRef.current = target;
        renderAtProgress(target);
        return;
      }

      const alpha = 1 - Math.exp(-14 * dt);
      smoothProgressRef.current = current + (target - current) * alpha;
      renderAtProgress(smoothProgressRef.current);
      rafId = requestAnimationFrame(tick);
    };

    const scheduleTick = () => {
      if (rafId === 0) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    };

    let lastPastRunway = false;
    const isPastRunway = (): boolean => {
      const runway = runwayRef.current;
      if (!runway) return false;
      return (
        window.scrollY >
        runway.offsetTop + Math.max(1, runway.scrollHeight - window.innerHeight) + 12
      );
    };

    const handleScroll = () => {
      targetProgressRef.current = computeScrollProgress();
      scheduleTruckLayer();
      if (targetProgressRef.current >= 0.28) {
        startStage4Load('high');
      }
      const nowPast = isPastRunway();
      if (reducedMotionRef.current || nowPast !== lastPastRunway) {
        lastPastRunway = nowPast;
        smoothProgressRef.current = targetProgressRef.current;
        renderAtProgress(smoothProgressRef.current);
      } else {
        scheduleTick();
      }
    };

    const handleResize = () => {
      configure2DCanvas(stage.clientWidth, stage.clientHeight);
      truckLayerRef.current?.resize(viewW, viewH);
      targetProgressRef.current = computeScrollProgress();
      renderAtProgress(smoothProgressRef.current);
    };

    const resizeObserver = new ResizeObserver(() => {
      handleResize();
    });
    resizeObserver.observe(stage);

    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize);

    const initialP = computeScrollProgress();
    targetProgressRef.current = initialP;
    smoothProgressRef.current = initialP;
    renderAtProgress(initialP);
    if (initialP > 0.005) scheduleTruckLayer();

    return () => {
      unmounted = true;
      if (truckLayerIdleCallbackId !== null) {
        const idleWindow = window as Window & { cancelIdleCallback?: (id: number) => void };
        idleWindow.cancelIdleCallback?.(truckLayerIdleCallbackId);
      }
      if (truckLayerScrollIdleTimerId !== null) {
        window.clearTimeout(truckLayerScrollIdleTimerId);
      }
      if (envLoadingImage && !envLoadingImage.complete) {
        envLoadingImage.onload = null;
        envLoadingImage.onerror = null;
        envLoadingImage.srcset = '';
        envLoadingImage.src = '';
      }
      if (stage4LoadingImage && !stage4LoadingImage.complete) {
        stage4LoadingImage.onload = null;
        stage4LoadingImage.onerror = null;
        stage4LoadingImage.srcset = '';
        stage4LoadingImage.src = '';
      }
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      visibilityObserver?.disconnect();
      document.removeEventListener('visibilitychange', updateRendererVisibility);
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
      mq.removeEventListener('change', syncReducedMotion);
      truckLayer?.dispose();
      truckLayerRef.current = null;
      truck3DReadyRef.current = false;
    };
  }, []);

  return (
    <main className="relative w-full bg-slate-950 text-slate-100">
      {/* Emons-style White & Blue Segmented Utility Bar */}
      <LaulsUtilityBar
        ref={utilityBarRef}
        locale={locale}
        onLocaleChange={setLocale}
        onNavigateSection={navigateToSection}
        onNavigateHome={() => scrollToProgress(0)}
      />

      <div
        ref={runwayRef}
        className="relative w-full"
        style={{ height: '780vh' }}
        data-testid="scroll-runway"
      >
        <div
          ref={stageRef}
          className="sticky top-0 left-0 w-full h-screen overflow-hidden select-none"
          data-testid="logistics-stage"
          data-story-progress="0.0000"
          data-story-phase="warehouseIntro"
          data-story-location="yard1"
          data-stage4-phase="traveling"
          data-truck-3d-ready={is3DTruckReady ? 'true' : 'false'}
        >
          {/* Layer 1: Unmodified LAULS Isometric Industrial Yard Environment */}
          <canvas
            ref={canvas2dRef}
            data-testid="iso-map-canvas"
            className="absolute inset-0 block w-full h-full"
            aria-label="Lauls Limited isometric industrial logistics yard"
          />

          {/* Layer 2: Synchronized Three.js Overlay (Tower Crane + Steel Coil + SANY Truck) */}
          <div
            ref={threeMountRef}
            data-testid="three-overlay"
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* Layer 3: Interactive lauls.in Location 1 & Stage 4 Expandable Information Hotspots */}
          <YardHotspotOverlay ref={hotspotOverlayRef} />

          {/* Stagnant White & Blue Lauls Pvt Ltd Card (matches Emons editorial panel) */}
          <aside
            aria-label="About Lauls Private Limited"
            className="absolute left-4 right-4 sm:right-auto sm:left-6 lg:left-8 bottom-12 sm:bottom-auto sm:top-[54%] sm:-translate-y-1/2 z-20 sm:w-[min(400px,calc(100vw-3rem))] pointer-events-auto"
          >
            <div className="rounded-xl border border-white/45 bg-white/35 p-6 text-slate-950 shadow-[0_20px_50px_rgba(2,6,23,0.18)] backdrop-blur-[3px] sm:p-7">
              <h1 className="text-[clamp(1.6rem,1.1rem+1.5vw,2.35rem)] font-normal leading-[1.08] tracking-[-0.025em] text-slate-950 [text-wrap:balance]">
                {locale === 'EN'
                  ? 'Lauls Pvt Ltd – your trusted partner for steel & logistics'
                  : 'लॉल्स प्रा. लि. – स्टील और औद्योगिक लॉजिस्टिक्स में आपका विश्वसनीय भागीदार'}
              </h1>
              <p
                lang={locale === 'HI' ? 'hi' : undefined}
                className="mt-4 text-[0.9375rem] leading-[1.58] text-slate-800 [text-wrap:pretty]"
              >
                {locale === 'EN'
                  ? 'Lauls Private Limited is your partner for heavy steel, rail, and multi-modal logistics — established in 1933. Across 12 national hubs, 400+ commercial vehicles, 55T electric trucks, and 25 MW captive solar power, we deliver over 1,000,000 MT reliably and sustainably.'
                  : '1933 में स्थापित लॉल्स प्राइवेट लिमिटेड स्टील, रेलवे और मल्टी-मोडल लॉजिस्टिक्स में आपका भरोसेमंद साझेदार है। 12 राष्ट्रीय हब, 400+ वाहन, 55T इलेक्ट्रिक ट्रक और 25 MW सौर ऊर्जा के साथ हम 10 लाख MT से अधिक का सुरक्षित परिवहन करते हैं।'}
              </p>
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => navigateToSection('logistics-ecosystem')}
                  className="lauls-ev-pill inline-flex min-h-[2.5rem] items-center rounded-full bg-[#006bd6] hover:bg-[#0058b3] px-4.5 py-2 text-[0.875rem] font-normal text-white shadow-[0_6px_18px_rgba(0,107,214,0.24)] cursor-pointer transition-all"
                >
                  Services overview
                </button>
                <button
                  type="button"
                  onClick={(e) => openUtilityDialog('freight', e.currentTarget)}
                  className="lauls-ev-pill inline-flex min-h-[2.5rem] items-center rounded-full bg-[#03237a] hover:bg-[#02195a] px-4.5 py-2 text-[0.875rem] font-normal text-white shadow-[0_6px_18px_rgba(3,35,122,0.24)] cursor-pointer transition-all"
                >
                  For the freight request
                </button>
              </div>
            </div>
          </aside>

          {/* Minimal Bottom 4-Stage Progress Rail (matching Emons bottom dot indicator) */}
          <nav
            aria-label="Logistics story progress"
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 w-[min(320px,80vw)] pointer-events-auto"
          >
            <div className="relative flex items-center justify-between">
              <div className="pointer-events-none absolute inset-x-3 top-1/2 -translate-y-1/2 h-[2px] rounded-full bg-white/50" />
              <div
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-[2px] rounded-full bg-[#006bd6] transition-[width] duration-150 ease-out"
                style={{
                  width: `clamp(0px, calc(${displayProgressPct}% - 12px), calc(100% - 24px))`,
                }}
              />
              {STORY_CHAPTERS.map((ch) => {
                const isActive = ch.id === activeChapter.id;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => scrollToProgress(ch.jumpProgress)}
                    aria-label={`Jump to ${ch.title}`}
                    aria-current={isActive ? 'step' : undefined}
                    className="relative z-10 flex h-6 w-6 items-center justify-center rounded-full cursor-pointer group"
                  >
                    <span
                      className={`block h-2.5 w-2.5 rounded-full border transition-all ${
                        isActive
                          ? 'scale-125 border-white bg-[#006bd6] shadow-[0_0_0_3px_rgba(0,107,214,0.3)]'
                          : 'border-white/95 bg-white/80 group-hover:scale-110 group-hover:bg-white'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </nav>
        </div>
      </div>

      {/* Lower LAULS editorial sections */}
      <DeferredFooter forceMount={forceMountLower}>
        <React.Suspense fallback={<div className="min-h-screen bg-white" />}>
          <LazyLaulsEvHeroSection
            locale={locale}
            onOpenDialog={openUtilityDialog}
            onBackToStory={() => scrollToProgress(0)}
          >
            <LazyLogisticsEcosystemSection onNavigateSection={navigateToSection} />
            <LazyDistributionSection />
            <LazyProductsSection onNavigateSection={navigateToSection} />
            <LazyValuesSection />
            <LazyGlobeSection />
            <LazyLeadershipSection />
            <LazyContactUsSection />
          </LazyLaulsEvHeroSection>
        </React.Suspense>
      </DeferredFooter>
    </main>
  );
};
