import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  LaulsUtilityBar,
  type LaulsDialogMode,
  type LaulsLocale,
  type LaulsUtilityBarHandle,
} from './components/LaulsUtilityBar';

const STORY_HEIGHT = '780vh';
const LazyLogisticsScrollStory = React.lazy(() =>
  import('./components/LogisticsScrollStory').then((module) => ({
    default: module.LogisticsScrollStory,
  }))
);

type StoryNavigationRequest =
  | { type: 'section'; value: string }
  | { type: 'progress'; value: number };

const STORY_NAVIGATION_EVENT = 'lauls:story-navigation';

interface InitialStorySceneProps {
  locale: LaulsLocale;
  utilityBarRef: React.RefObject<LaulsUtilityBarHandle | null>;
  onLocaleChange: (locale: LaulsLocale) => void;
  onNavigateHome: () => void;
  onNavigateSection: (sectionId: string) => void;
  onOpenDialog: (mode: LaulsDialogMode, trigger?: HTMLElement | null) => void;
  onJumpToProgress: (progress: number) => void;
}

const INITIAL_CHAPTERS = [
  { title: 'Warehouse intro', progress: 0.01 },
  { title: 'Logistics overview', progress: 0.22 },
  { title: 'Loading and transport', progress: 0.44 },
  { title: 'Steel coil yard', progress: 0.72 },
];

function InitialStoryScene({
  locale,
  utilityBarRef,
  onLocaleChange,
  onNavigateHome,
  onNavigateSection,
  onOpenDialog,
  onJumpToProgress,
}: InitialStorySceneProps) {
  return (
    <main id="top" className="relative w-full bg-slate-950 text-slate-100">
      <LaulsUtilityBar
        ref={utilityBarRef}
        locale={locale}
        onLocaleChange={onLocaleChange}
        onNavigateSection={onNavigateSection}
        onNavigateHome={onNavigateHome}
      />

      <div className="relative w-full" style={{ height: STORY_HEIGHT }}>
        <div className="sticky top-0 left-0 h-screen w-full overflow-hidden select-none">
          <img
            src="/assets/optimized/environment/Isometric_Industrial_Logistics_Complex_0759c874-w960-0ba2919062.avif"
            srcSet="/assets/optimized/environment/Isometric_Industrial_Logistics_Complex_0759c874-w960-0ba2919062.avif 960w, /assets/optimized/environment/Isometric_Industrial_Logistics_Complex_0759c874-w1280-be58b5ccaa.avif 1280w, /assets/optimized/environment/Isometric_Industrial_Logistics_Complex_0759c874-w1941-544a8918c7.avif 1941w"
            sizes="100vw"
            width={1941}
            height={810}
            fetchPriority="high"
            decoding="async"
            alt=""
            className="absolute inset-0 block h-full w-full object-cover"
          />

          <aside
            aria-label="About Lauls Private Limited"
            className="pointer-events-auto absolute bottom-12 left-4 right-4 z-20 sm:bottom-auto sm:left-6 sm:right-auto sm:top-[54%] sm:-translate-y-1/2 lg:left-8 sm:w-[min(400px,calc(100vw-3rem))]"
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
                  onClick={() => onNavigateSection('logistics-ecosystem')}
                  className="lauls-ev-pill inline-flex min-h-[2.5rem] items-center rounded-full bg-[#006bd6] px-4.5 py-2 text-[0.875rem] font-normal text-white shadow-[0_6px_18px_rgba(0,107,214,0.24)] transition-all hover:bg-[#0058b3]"
                >
                  Services overview
                </button>
                <button
                  type="button"
                  onClick={(event) => onOpenDialog('freight', event.currentTarget)}
                  className="lauls-ev-pill inline-flex min-h-[2.5rem] items-center rounded-full bg-[#03237a] px-4.5 py-2 text-[0.875rem] font-normal text-white shadow-[0_6px_18px_rgba(3,35,122,0.24)] transition-all hover:bg-[#02195a]"
                >
                  For the freight request
                </button>
              </div>
            </div>
          </aside>

          <nav
            aria-label="Logistics story progress"
            className="pointer-events-auto absolute bottom-4 left-1/2 z-20 w-[min(320px,80vw)] -translate-x-1/2"
          >
            <div className="relative flex items-center justify-between">
              <div className="pointer-events-none absolute inset-x-3 top-1/2 h-[2px] -translate-y-1/2 rounded-full bg-white/50" />
              {INITIAL_CHAPTERS.map((chapter, index) => (
                <button
                  key={chapter.title}
                  type="button"
                  onClick={() => onJumpToProgress(chapter.progress)}
                  aria-label={'Jump to ' + chapter.title}
                  aria-current={index === 0 ? 'step' : undefined}
                  className={
                    'group relative z-10 flex h-6 w-6 items-center justify-center rounded-full'
                  }
                >
                  <span
                    className={
                      'block h-2.5 w-2.5 rounded-full border transition-all ' +
                      (index === 0
                        ? 'scale-125 border-white bg-[#006bd6] shadow-[0_0_0_3px_rgba(0,107,214,0.3)]'
                        : 'border-white/95 bg-white/80 group-hover:scale-110 group-hover:bg-white')
                    }
                  />
                </button>
              ))}
            </div>
          </nav>
        </div>
      </div>
    </main>
  );
}

export default function App() {
  const utilityBarRef = useRef<LaulsUtilityBarHandle>(null);
  const pendingNavigationRef = useRef<StoryNavigationRequest | null>(null);
  const [locale, setLocale] = useState<LaulsLocale>('EN');
  const [storyActive, setStoryActive] = useState(true);

  useEffect(() => {
    // Fetch the procedural 3D scene alongside the story code so the truck, crane,
    // and coil can start building as soon as the story mounts.
    void import('./world/createTruckLayer').catch(() => {});
  }, []);

  const activateStory = useCallback(() => {
    setStoryActive(true);
  }, []);

  const navigateToSection = useCallback((sectionId: string) => {
    pendingNavigationRef.current = { type: 'section', value: sectionId };
    activateStory();
  }, [activateStory]);

  const navigateToProgress = useCallback((progress: number) => {
    pendingNavigationRef.current = { type: 'progress', value: progress };
    activateStory();
  }, [activateStory]);

  const navigateHome = useCallback(() => {
    if (storyActive) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    pendingNavigationRef.current = { type: 'progress', value: 0 };
    activateStory();
  }, [activateStory, storyActive]);

  const openUtilityDialog = useCallback(
    (mode: LaulsDialogMode, trigger?: HTMLElement | null) => {
      utilityBarRef.current?.openDialog(mode, trigger);
    },
    []
  );

  useEffect(() => {
    if (storyActive) return;

    const activateOnScroll = () => activateStory();
    const activateOnKey = (event: KeyboardEvent) => {
      if (['ArrowDown', 'PageDown', ' '].includes(event.key)) activateStory();
    };

    window.addEventListener('scroll', activateOnScroll, { passive: true, once: true });
    window.addEventListener('wheel', activateOnScroll, { passive: true, once: true });
    window.addEventListener('touchstart', activateOnScroll, { passive: true, once: true });
    window.addEventListener('keydown', activateOnKey, { once: true });

    if (window.location.hash && window.location.hash !== '#top') {
      activateStory();
    }

    return () => {
      window.removeEventListener('scroll', activateOnScroll);
      window.removeEventListener('wheel', activateOnScroll);
      window.removeEventListener('touchstart', activateOnScroll);
      window.removeEventListener('keydown', activateOnKey);
    };
  }, [activateStory, storyActive]);

  useEffect(() => {
    if (!storyActive || !pendingNavigationRef.current) return;

    let attempts = 0;
    let firstFrame = 0;
    let secondFrame = 0;
    let timer = 0;

    const deliverNavigation = () => {
      if (!document.querySelector('[data-testid="scroll-runway"]')) {
        if (attempts++ < 200) timer = window.setTimeout(deliverNavigation, 50);
        return;
      }

      const navigation = pendingNavigationRef.current;
      pendingNavigationRef.current = null;
      if (navigation) {
        window.dispatchEvent(
          new CustomEvent(STORY_NAVIGATION_EVENT, { detail: navigation })
        );
      }
    };

    firstFrame = requestAnimationFrame(() => {
      secondFrame = requestAnimationFrame(deliverNavigation);
    });

    return () => {
      cancelAnimationFrame(firstFrame);
      cancelAnimationFrame(secondFrame);
      window.clearTimeout(timer);
    };
  }, [storyActive]);

  const scene = (
    <InitialStoryScene
      locale={locale}
      utilityBarRef={utilityBarRef}
      onLocaleChange={setLocale}
      onNavigateHome={navigateHome}
      onNavigateSection={navigateToSection}
      onOpenDialog={openUtilityDialog}
      onJumpToProgress={navigateToProgress}
    />
  );

  if (!storyActive) return scene;

  return (
    <React.Suspense fallback={scene}>
      <LazyLogisticsScrollStory initialLocale={locale} />
    </React.Suspense>
  );
}
