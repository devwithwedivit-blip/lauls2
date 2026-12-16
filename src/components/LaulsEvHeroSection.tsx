import React from 'react';
import { ArrowRight, ArrowUp } from 'lucide-react';
import { OptimizedImage } from './OptimizedImage';
import type { LaulsDialogMode, LaulsLocale } from './LaulsUtilityBar';

interface LaulsEvHeroSectionProps {
  locale: LaulsLocale;
  onOpenDialog: (mode: LaulsDialogMode, triggerEl?: HTMLElement | null) => void;
  onBackToStory?: () => void;
  children?: React.ReactNode;
}

export const LaulsEvHeroSection: React.FC<LaulsEvHeroSectionProps> = ({
  locale,
  onOpenDialog,
  onBackToStory,
  children,
}) => {
  return (
    <div className="relative w-full bg-white text-slate-950">
      <section
        id="lauls-ev-home"
        aria-label="Lauls Limited Official Overview"
        data-testid="lauls-ev-section"
        className="relative w-full min-h-screen scroll-mt-24 bg-white text-slate-950 flex flex-col justify-between overflow-x-clip pt-16 sm:pt-20"
      >
        {/* Main Hero Canvas */}
        <div className="relative mx-auto flex w-full max-w-[1480px] flex-1 flex-col justify-between px-6 sm:px-10 lg:px-14 pt-2 sm:pt-4 pb-12 lg:pb-16">
          {/* Hero Truck & Sky-Blue Vector Ribbon */}
          <div className="relative w-full">
            <OptimizedImage
              asset="/assets/lauls-ev-truck-hero.png"
              alt="SANY LAULS heavy-duty electric flatbed truck carrying two steel coils"
              width={1787}
              height={740}
              sizes="(max-width: 767px) 100vw, 1480px"
              loading="lazy"
              className="block w-full h-auto max-h-[60vh] object-contain object-right-top select-none pointer-events-none"
            />
          </div>

          {/* Lower Editorial Headline + Dual Pill CTAs & LAULS Copy */}
          <div className="relative z-10 mt-4 lg:-mt-20 xl:-mt-28 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
            <div className="lg:col-span-7">
              <h2 className="lauls-ev-display-title text-slate-950 font-normal tracking-[-0.03em]">
                <span className="block">Your cargo.</span>
                <span className="block">Our mission.</span>
                <span className="block">
                  Welcome to <span className="font-semibold text-[#03237a]">Lauls Limited</span>
                </span>
              </h2>
            </div>

            <div className="lg:col-span-5 lg:pt-24 space-y-5">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={(e) => onOpenDialog('tracking', e.currentTarget)}
                  className="lauls-ev-pill inline-flex min-h-[2.875rem] items-center gap-3 rounded-full bg-[#006bd6] hover:bg-[#0058b3] pl-5 pr-2 py-1.5 text-[0.9375rem] font-medium text-white shadow-[0_8px_22px_rgba(0,107,214,0.24)] cursor-pointer transition-all"
                >
                  <span>Shipment tracking</span>
                  <span
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/20"
                    aria-hidden="true"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </button>

                <button
                  type="button"
                  onClick={(e) => onOpenDialog('freight', e.currentTarget)}
                  className="lauls-ev-pill inline-flex min-h-[2.875rem] items-center gap-3 rounded-full bg-[#03237a] hover:bg-[#02195a] pl-5 pr-2 py-1.5 text-[0.9375rem] font-medium text-white shadow-[0_8px_22px_rgba(3,35,122,0.24)] cursor-pointer transition-all"
                >
                  <span>Freight request</span>
                  <span
                    className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/20"
                    aria-hidden="true"
                  >
                    <ArrowRight className="w-4 h-4" />
                  </span>
                </button>
              </div>

              <p
                lang={locale === 'HI' ? 'hi' : undefined}
                className="max-w-[54ch] text-[1rem] leading-[1.6] text-slate-800 text-pretty"
              >
                {locale === 'EN'
                  ? 'Since 1933, Lauls has stood for strength and dependability in steel logistics and heavy freight. With 12 national distribution hubs, 400+ owned commercial vehicles, 25 MW captive solar power, and 35 zero-emission 55T electric trucks, we move over 1,000,000 MT annually toward a 100% diesel-free fleet by 2027.'
                  : '1933 से लॉल्स (Lauls) स्टील लॉजिस्टिक्स और भारी माल परिवहन में भरोसे और क्षमता का प्रतीक रहा है। 12 राष्ट्रीय हब, 400+ भारी वाहनों, 25 MW सौर ऊर्जा और 35 शून्य-उत्सर्जन 55T इलेक्ट्रिक ट्रकों के साथ हम 2027 तक 100% डीजल-मुक्त बेड़े की ओर अग्रसर हैं।'}
              </p>

              {onBackToStory && (
                <div>
                  <button
                    type="button"
                    onClick={onBackToStory}
                    className="inline-flex items-center gap-1.5 text-[0.85rem] font-medium text-slate-600 hover:text-[#03237a] underline underline-offset-4 cursor-pointer transition-colors"
                  >
                    <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Replay 3D Yard Loading Story</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {children}
    </div>
  );
};
