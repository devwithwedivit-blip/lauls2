import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ExternalLink,
  Leaf,
  X,
} from 'lucide-react';
import {
  ECOSYSTEM_SERVICES,
  type EcosystemServiceItem,
} from '../world/ecosystemServices';
import { OptimizedImage } from './OptimizedImage';

const HASH_PREFIX = '#ecosystem/';

export const LogisticsEcosystemSection: React.FC<{
  onNavigateSection: (sectionId: string) => void;
}> = ({ onNavigateSection }) => {
  const uid = useId().replace(/:/g, '');
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const dialogScrollRef = useRef<HTMLDivElement | null>(null);

  const [activeId, setActiveId] = useState<string | null>(null);

  const activeIndex = activeId
    ? ECOSYSTEM_SERVICES.findIndex((item) => item.id === activeId)
    : -1;
  const activeService: EcosystemServiceItem | null =
    activeIndex >= 0 ? ECOSYSTEM_SERVICES[activeIndex] : null;

  const openServicePage = useCallback((serviceId: string) => {
    setActiveId(serviceId);

    const targetHash = `${HASH_PREFIX}${serviceId}`;
    if (window.location.hash !== targetHash) {
      window.history.pushState({ ecosystemId: serviceId }, '', targetHash);
    }

    requestAnimationFrame(() => {
      const dlg = dialogRef.current;
      if (dlg && !dlg.open) {
        dlg.showModal();
      }
      if (dialogScrollRef.current) {
        dialogScrollRef.current.scrollTop = 0;
      }
    });
  }, []);

  const closeServicePage = useCallback(() => {
    const dlg = dialogRef.current;
    if (dlg?.open) {
      dlg.close();
    }
  }, []);

  const switchService = useCallback((serviceId: string) => {
    setActiveId(serviceId);
    const targetHash = `${HASH_PREFIX}${serviceId}`;
    if (window.location.hash !== targetHash) {
      window.history.replaceState({ ecosystemId: serviceId }, '', targetHash);
    }
    if (dialogScrollRef.current) {
      dialogScrollRef.current.scrollTop = 0;
    }
  }, []);

  // Sync dialog close events, browser back/hash navigation, and progressive closedby fallback.
  useEffect(() => {
    const dlg = dialogRef.current;
    if (!dlg) return;

    const handleDialogClose = () => {
      setActiveId(null);
      if (window.location.hash.startsWith(HASH_PREFIX)) {
        window.history.replaceState(
          null,
          '',
          `${window.location.pathname}${window.location.search}`
        );
      }
    };

    const handleHashOrPop = () => {
      const hash = window.location.hash;
      if (hash.startsWith(HASH_PREFIX)) {
        const slug = hash.slice(HASH_PREFIX.length);
        const exists = ECOSYSTEM_SERVICES.some((s) => s.id === slug);
        if (exists) {
          setActiveId(slug);
          if (!dlg.open) {
            dlg.showModal();
          }
          return;
        }
      }
      if (dlg.open) {
        dlg.close();
      }
      setActiveId(null);
    };

    // Progressive fallback for browsers lacking <dialog closedby="any"> (per Modern Web Guidance)
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dlg.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };
    const onPointerDown = (e: PointerEvent) => {
      if (!('closedBy' in HTMLDialogElement.prototype)) {
        pressedOutside = isOutside(e);
      }
    };
    const onPointerUp = (e: PointerEvent) => {
      if (!('closedBy' in HTMLDialogElement.prototype) && pressedOutside && isOutside(e)) {
        dlg.close();
      }
      pressedOutside = false;
    };

    dlg.addEventListener('close', handleDialogClose);
    dlg.addEventListener('pointerdown', onPointerDown);
    dlg.addEventListener('pointerup', onPointerUp);
    window.addEventListener('hashchange', handleHashOrPop);
    window.addEventListener('popstate', handleHashOrPop);

    if (window.location.hash.startsWith(HASH_PREFIX)) {
      handleHashOrPop();
    }

    return () => {
      dlg.removeEventListener('close', handleDialogClose);
      dlg.removeEventListener('pointerdown', onPointerDown);
      dlg.removeEventListener('pointerup', onPointerUp);
      window.removeEventListener('hashchange', handleHashOrPop);
      window.removeEventListener('popstate', handleHashOrPop);
    };
  }, []);

  const prevService =
    activeIndex >= 0
      ? ECOSYSTEM_SERVICES[
          (activeIndex - 1 + ECOSYSTEM_SERVICES.length) % ECOSYSTEM_SERVICES.length
        ]
      : null;
  const nextService =
    activeIndex >= 0
      ? ECOSYSTEM_SERVICES[(activeIndex + 1) % ECOSYSTEM_SERVICES.length]
      : null;

  return (
    <section
      id="logistics-ecosystem"
      aria-labelledby={`ecosystem-heading-${uid}`}
      data-testid="logistics-ecosystem-section"
      className="relative w-full scroll-mt-20 bg-white text-slate-950 border-t border-slate-200"
    >
      {/* Section Header */}
      <div className="mx-auto max-w-[1480px] px-6 sm:px-10 lg:px-14 pt-14 sm:pt-18 pb-10 sm:pb-12">
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-4">
          <div>
            <p className="text-[0.75rem] font-semibold uppercase tracking-[0.14em] text-[#006bd6]">
              LAULS.IN · Multi-Modal Capabilities
            </p>
            <h2
              id={`ecosystem-heading-${uid}`}
              className="mt-2 text-[clamp(1.85rem,1.25rem+2.2vw,3.1rem)] font-medium tracking-[-0.025em] leading-[1.1] text-slate-950 [text-wrap:balance]"
            >
              Our Logistics Ecosystem
            </h2>
          </div>
          <p className="max-w-[52ch] text-[0.95rem] leading-[1.55] text-slate-600 [text-wrap:pretty]">
            Select any capability below to open its full operational profile from Lauls’ integrated steel, rail, warehousing, and zero-emission EV network.
          </p>
        </div>
      </div>

      {/* 4x2 Ecosystem Grid */}
      <div className="mx-auto max-w-[1480px] px-6 sm:px-10 lg:px-14 pb-16 sm:pb-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border-t border-l border-slate-200">
          {ECOSYSTEM_SERVICES.map((service) => {
            const isSelected = activeId === service.id;

            return (
              <article
                key={service.id}
                data-active={isSelected ? 'true' : 'false'}
                className="lauls-eco-card relative flex min-h-[18.5rem] sm:min-h-[20.5rem] flex-col justify-between border-r border-b border-slate-200 bg-white p-6 sm:p-7"
              >
                <OptimizedImage
                  asset={service.imageUrl}
                  alt=""
                  width={service.imageWidth}
                  height={service.imageHeight}
                  sizes="(max-width: 639px) 80vw, (max-width: 1023px) 40vw, 24vw"
                  loading="lazy"
                  className="mx-auto my-auto block max-h-[11.5rem] w-full object-contain select-none pointer-events-none transition-transform duration-200 ease-out"
                />

                <h3 className="mt-5 flex items-center justify-between gap-2 text-[1.125rem] font-medium tracking-tight leading-snug">
                  <button
                    type="button"
                    onClick={() => openServicePage(service.id)}
                    aria-label={`Open ${service.title} information page`}
                    className="lauls-eco-card-btn text-left cursor-pointer"
                  >
                    {service.title}
                  </button>
                  <ArrowRight
                    className="lauls-eco-card-arrow h-4 w-4 shrink-0"
                    aria-hidden="true"
                  />
                </h3>
              </article>
            );
          })}
        </div>
      </div>

      {/* Full Information Page Modal Dialog for Each Ecosystem Tile */}
      <dialog
        ref={dialogRef}
        aria-labelledby={`eco-page-title-${uid}`}
        {...({ closedby: 'any' } as React.DialogHTMLAttributes<HTMLDialogElement>)}
        className="lauls-eco-dialog m-0 h-[100dvh] w-[100vw] max-h-none max-w-none border-0 bg-white p-0 text-slate-950"
      >
        {activeService && (
          <div
            ref={dialogScrollRef}
            className="flex h-full w-full flex-col overflow-y-auto bg-white"
          >
            {/* Top Sticky Information Page Bar */}
            <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
              <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-8 py-3.5">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={closeServicePage}
                    className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white hover:border-[#006bd6] hover:text-[#006bd6] px-4 py-2 text-[0.875rem] font-medium text-slate-800 cursor-pointer transition-colors"
                  >
                    <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">Back to Our Logistics Ecosystem</span>
                  </button>
                  <span className="hidden md:inline-flex items-center gap-1 text-[0.875rem] font-bold italic text-[#03237a]">
                    LAULS <span className="text-[#16a34a]">EV</span>
                  </span>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <a
                    href="#lauls-contact"
                    onClick={(event) => {
                      event.preventDefault();
                      closeServicePage();
                      onNavigateSection('lauls-contact');
                    }}
                    className="hidden sm:inline-flex items-center gap-1.5 rounded-full bg-[#006bd6] hover:bg-[#0058b3] px-4 py-2 text-[0.85rem] font-medium text-white transition-colors"
                  >
                    <span>Contact Lauls</span>
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                  <button
                    type="button"
                    onClick={closeServicePage}
                    aria-label="Close information page"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* LAULS Blue Hero Banner */}
            <div className="w-full bg-gradient-to-br from-[#006bd6] via-[#0056b3] to-[#03237a] text-white">
              <div className="mx-auto grid max-w-[1320px] grid-cols-1 lg:grid-cols-12 items-center gap-8 px-6 sm:px-10 py-10 sm:py-14">
                <div className="lg:col-span-7 space-y-4">
                  <div className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/25 px-3.5 py-1 text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-white">
                    <span>{activeService.category}</span>
                  </div>
                  <h1
                    id={`eco-page-title-${uid}`}
                    className="text-[clamp(2rem,1.3rem+2.5vw,3.5rem)] font-semibold tracking-[-0.025em] leading-[1.08] [text-wrap:balance]"
                  >
                    {activeService.title}
                  </h1>
                  <p className="max-w-[54ch] text-[1.05rem] leading-[1.55] text-sky-100 [text-wrap:pretty]">
                    {activeService.tagline}
                  </p>
                </div>

                <div className="lg:col-span-5 flex items-center justify-center">
                  <OptimizedImage
                    asset={activeService.imageUrl}
                    alt={`LAULS ${activeService.title} division illustration`}
                    width={activeService.imageWidth}
                    height={activeService.imageHeight}
                    sizes="(max-width: 1023px) 80vw, 34vw"
                    loading="lazy"
                    className="block max-h-[15.5rem] w-full max-w-[440px] object-contain drop-shadow-[0_20px_35px_rgba(2,6,23,0.38)] select-none"
                  />
                </div>
              </div>
            </div>

            {/* Detailed Information Body */}
            <div className="mx-auto w-full max-w-[1320px] flex-1 px-6 sm:px-10 py-10 sm:py-14">
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
                {/* Left Editorial Column */}
                <div className="lg:col-span-7 space-y-8">
                  <div>
                    <h2 className="text-[1.35rem] font-semibold text-slate-950 tracking-tight">
                      Operational Overview
                    </h2>
                    <p className="mt-3 max-w-[65ch] text-[1rem] leading-[1.65] text-slate-700 [text-wrap:pretty]">
                      {activeService.overview}
                    </p>
                  </div>

                  <div>
                    <h2 className="text-[1.35rem] font-semibold text-slate-950 tracking-tight">
                      Core Capabilities &amp; Infrastructure
                    </h2>
                    <ul role="list" className="mt-4 space-y-3">
                      {activeService.capabilities.map((cap) => (
                        <li
                          key={cap}
                          className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/60 px-4 py-3 text-[0.95rem] leading-[1.5] text-slate-800"
                        >
                          <CheckCircle2
                            className="mt-0.5 h-5 w-5 shrink-0 text-[#006bd6]"
                            aria-hidden="true"
                          />
                          <span>{cap}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50/75 p-5 sm:p-6">
                    <div className="inline-flex items-center gap-2 text-[0.8rem] font-semibold uppercase tracking-[0.1em] text-emerald-800">
                      <Leaf className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>Sustainability &amp; Green Transition</span>
                    </div>
                    <p className="mt-2 text-[0.95rem] leading-[1.6] text-emerald-950 [text-wrap:pretty]">
                      {activeService.sustainabilityNote}
                    </p>
                  </div>
                </div>

                {/* Right Metrics Sidebar */}
                <aside className="lg:col-span-5 space-y-6">
                  <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <div className="border-b border-slate-100 bg-slate-50/70 px-5 py-3.5 text-[0.8rem] font-semibold uppercase tracking-[0.1em] text-slate-500">
                      At a glance · LAULS.IN
                    </div>
                    <dl className="divide-y divide-slate-100 m-0">
                      {activeService.metrics.map((m) => (
                        <div
                          key={m.label}
                          className="flex items-baseline justify-between gap-4 px-5 py-3.5"
                        >
                          <dt className="text-[0.9rem] text-slate-500">{m.label}</dt>
                          <dd className="m-0 text-right text-[0.95rem] font-semibold tabular-nums text-slate-950">
                            {m.value}
                          </dd>
                        </div>
                      ))}
                    </dl>
                  </div>

                  <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-5 sm:p-6 space-y-3">
                    <div className="text-[0.8rem] font-semibold uppercase tracking-[0.1em] text-[#03237a]">
                      Lauls Private Limited · Est. 1933
                    </div>
                    <p className="text-[0.9rem] leading-[1.55] text-slate-700">
                      Headquartered at 33-B, NIT, Faridabad, Haryana, supporting Tata Steel, Indian Railways, automotive, and infrastructure corridors nationwide.
                    </p>
                    <div className="pt-1 flex flex-wrap gap-3">
                      <a
                        href="#lauls-contact"
                        onClick={(event) => {
                          event.preventDefault();
                          closeServicePage();
                          onNavigateSection('lauls-contact');
                        }}
                        className="inline-flex items-center gap-2 rounded-full bg-[#03237a] hover:bg-[#02195a] px-5 py-2.5 text-[0.875rem] font-medium text-white transition-colors"
                      >
                        <span>Contact Lauls</span>
                        <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      </a>
                      <button
                        type="button"
                        onClick={closeServicePage}
                        className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white hover:bg-slate-100 px-5 py-2.5 text-[0.875rem] font-medium text-slate-800 cursor-pointer transition-colors"
                      >
                        <span>All Ecosystem Divisions</span>
                      </button>
                    </div>
                  </div>
                </aside>
              </div>
            </div>

            {/* Bottom Division Switcher Bar */}
            <div className="border-t border-slate-200 bg-slate-50/80">
              <div className="mx-auto max-w-[1320px] px-6 sm:px-10 py-6 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {prevService && (
                    <button
                      type="button"
                      onClick={() => switchService(prevService.id)}
                      className="inline-flex items-center gap-2 rounded-full border border-slate-300 bg-white hover:border-[#006bd6] hover:text-[#006bd6] px-4 py-2 text-[0.875rem] font-medium text-slate-800 cursor-pointer transition-colors"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      <span>Previous: {prevService.title}</span>
                    </button>
                  )}
                  {nextService && (
                    <button
                      type="button"
                      onClick={() => switchService(nextService.id)}
                      className="inline-flex items-center gap-2 rounded-full bg-[#006bd6] hover:bg-[#0058b3] px-4 py-2 text-[0.875rem] font-medium text-white cursor-pointer transition-colors ml-auto"
                    >
                      <span>Next: {nextService.title}</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                </div>

                <nav aria-label="Switch ecosystem division" className="flex flex-wrap gap-2">
                  {ECOSYSTEM_SERVICES.map((item) => {
                    const isCurrent = item.id === activeService.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => switchService(item.id)}
                        aria-current={isCurrent ? 'page' : undefined}
                        className={`rounded-full px-3.5 py-1.5 text-[0.8rem] font-medium cursor-pointer transition-colors border ${
                          isCurrent
                            ? 'border-[#03237a] bg-[#03237a] text-white'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-[#006bd6] hover:text-[#006bd6]'
                        }`}
                      >
                        {item.title}
                      </button>
                    );
                  })}
                </nav>
              </div>
            </div>
          </div>
        )}
      </dialog>
    </section>
  );
};
