import React, { useCallback, useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Menu, Search, X } from 'lucide-react';
import { ensurePopoverSupport } from '../utils/popoverSupport';

export type LaulsLocale = 'EN' | 'HI';

export type LaulsDialogMode =
  | 'tracking'
  | 'freight'
  | 'private'
  | 'search'
  | 'services'
  | 'customer'
  | 'company'
  | 'contact'
  | 'careers';

export interface LaulsUtilityBarHandle {
  openDialog: (mode: LaulsDialogMode, triggerEl?: HTMLElement | null) => void;
}

interface LaulsUtilityBarProps {
  locale: LaulsLocale;
  onLocaleChange: (next: LaulsLocale) => void;
  onNavigateSection: (sectionId: string) => void;
  onNavigateHome: () => void;
}

interface DialogContentConfig {
  title: string;
  badge: string;
  summary: string;
  highlights: readonly { label: string; value: string }[];
}

const DIALOG_INFO: Record<
  Exclude<LaulsDialogMode, 'tracking' | 'freight' | 'search'>,
  DialogContentConfig
> = {
  private: {
    title: 'Industrial & Direct Steel Logistics',
    badge: 'Lauls Limited · Direct Supply',
    summary:
      'Lauls partners directly with industrial buyers, automotive plants, and infrastructure contractors across India—providing Just-In-Time (JIT) steel coil, ferro alloy, and precision tube delivery with zero third-party dependency.',
    highlights: [
      { label: 'Annual steel volume', value: '1,000,000+ MT' },
      { label: 'Owned heavy fleet', value: '400+ vehicles' },
      { label: 'HQ & Dispatch', value: '33-B, NIT, Faridabad' },
    ],
  },
  services: {
    title: 'Multi-Modal Freight, Steel & EV Services',
    badge: 'Lauls Limited · Services',
    summary:
      'Integrated logistics combining 55-tonne heavy-duty electric trucks, pan-India LNG/CNG corridors, 12 national warehousing hubs, and RDSO-approved railway track fastener manufacturing.',
    highlights: [
      { label: 'Zero-emission fleet', value: '35 × 55T EV trucks' },
      { label: 'Green fuel corridors', value: '800+ km LNG / CNG' },
      { label: 'Captive solar energy', value: '25 MW' },
    ],
  },
  customer: {
    title: 'Customer Area & Stockyard Portal',
    badge: 'Lauls Limited · Enterprise Partners',
    summary:
      'Dedicated Tata Steel regional stockyard operations in Faridabad and Prithla supporting live dispatch scheduling, coil-weight verification, and Scope 3 emissions reporting.',
    highlights: [
      { label: 'Strategic hubs', value: '12 national centers' },
      { label: 'Tube preservation', value: '50,000+ MT/yr' },
      { label: 'EV charging grid', value: '120 kW+ DC fast chargers' },
    ],
  },
  company: {
    title: 'Lauls Private Limited — Since 1933',
    badge: 'Lauls Limited · Heritage & Scale',
    summary:
      'Founded in 1933 by Shri Girdhari Lal, Lauls has grown over nine decades into an integrated steel distribution, railway manufacturing, and sustainable electric heavy-haulage leader.',
    highlights: [
      { label: 'Established', value: '1933 · Faridabad' },
      { label: 'Diesel-free target', value: '100% by 2027' },
      { label: 'Afforestation drive', value: '2,000,000+ trees' },
    ],
  },
  contact: {
    title: 'Connect with Lauls Limited Dispatch',
    badge: 'Lauls Limited · Contact',
    summary:
      'Reach our corporate headquarters and Delhi-NCR electric haulage operations center at Plot 33-B, NIT, Faridabad, Haryana (121001) or visit lauls.in.',
    highlights: [
      { label: 'Headquarters', value: '33-B, NIT, Faridabad' },
      { label: 'NCR EV Corridor', value: 'Faridabad – Palwal – Delhi' },
      { label: 'Official website', value: 'https://lauls.in' },
    ],
  },
  careers: {
    title: 'Careers in Green Heavy Logistics',
    badge: 'Lauls Limited · Careers',
    summary:
      'Join engineering, EV fleet operations, warehousing automation, and railway manufacturing teams building India’s zero-emission heavy industrial logistics network.',
    highlights: [
      { label: 'Focus areas', value: 'EV Fleet · Supply Chain · Rail' },
      { label: 'Primary hub', value: 'Faridabad & Prithla, NCR' },
      { label: 'Portal', value: 'lauls.in' },
    ],
  },
};

type NavItem =
  | { label: string; sectionId: string }
  | { label: string; mode: LaulsDialogMode };

const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Our Logistics Ecosystem', sectionId: 'logistics-ecosystem' },
  { label: 'Premium Steel Distribution', sectionId: 'lauls-distribution' },
  { label: 'Our Values', sectionId: 'lauls-values' },
  { label: 'Leadership', sectionId: 'lauls-leadership' },
  { label: 'Contact', mode: 'contact' },
  { label: 'Careers', mode: 'careers' },
];

export const LaulsUtilityBar = React.forwardRef<LaulsUtilityBarHandle, LaulsUtilityBarProps>(
  function LaulsUtilityBar(
    { locale, onLocaleChange, onNavigateSection, onNavigateHome },
    ref
  ) {
    const uid = useId().replace(/:/g, '');
    const menuId = `lauls-utility-menu-${uid}`;

    const headerRef = useRef<HTMLElement | null>(null);
    const headerInnerRef = useRef<HTMLDivElement | null>(null);
    const navListRef = useRef<HTMLUListElement | null>(null);
    const dialogRef = useRef<HTMLDialogElement | null>(null);
    const returnFocusRef = useRef<HTMLElement | null>(null);

    const isWideRef = useRef(true);
    const lastHeaderWidthRef = useRef(0);

    const [isWide, setIsWide] = useState(true);
    const [menuOpen, setMenuOpen] = useState(false);
    const [dialogMode, setDialogMode] = useState<LaulsDialogMode | null>(null);
    const [trackingCode, setTrackingCode] = useState('LAULS-5536');
    const [trackingLookup, setTrackingLookup] = useState<string | null>(null);
    const [freightSubmitted, setFreightSubmitted] = useState(false);
    const [searchQuery, setSearchQuery] = useState('');

    useEffect(() => {
      ensurePopoverSupport();
    }, []);

    // Measure inline header fit using ResizeObserver without hard-coded breakpoints.
    useEffect(() => {
      const header = headerRef.current;
      const inner = headerInnerRef.current;
      const nav = header?.querySelector<HTMLElement>('.lauls-ev-nav');
      const menu = navListRef.current;
      if (!header || !inner || !nav || !menu) return;

      let rafMeasure = 0;

      const syncNavLayout = (forceMeasure = false) => {
        const currentWidth = header.clientWidth;
        if (!isWideRef.current && !forceMeasure && currentWidth <= lastHeaderWidthRef.current) {
          return;
        }
        lastHeaderWidthRef.current = currentWidth;

        let wasMenuOpen = false;
        try {
          wasMenuOpen = !isWideRef.current && menu.matches(':popover-open');
        } catch {
          wasMenuOpen = false;
        }

        header.classList.add('is-measuring', 'is-wide');
        menu.removeAttribute('popover');

        const fitsInline = menu.scrollWidth <= nav.clientWidth;

        if (fitsInline) {
          isWideRef.current = true;
          setIsWide(true);
          setMenuOpen(false);
        } else {
          header.classList.remove('is-wide');
          menu.setAttribute('popover', 'auto');
          isWideRef.current = false;
          setIsWide(false);
          if (wasMenuOpen) {
            try {
              menu.showPopover();
            } catch {
              // Ignore if polyfill has not upgraded yet
            }
          }
        }

        cancelAnimationFrame(rafMeasure);
        rafMeasure = requestAnimationFrame(() => {
          header.classList.remove('is-measuring');
        });
      };

      const syncPopoverPosition = () => {
        if (!menu.matches(':popover-open')) return;
        const menuButton = header.querySelector<HTMLElement>('.lauls-ev-menu-btn');
        if (!menuButton) return;

        const buttonRect = menuButton.getBoundingClientRect();
        const desiredHeight = Math.min(menu.scrollHeight, window.innerHeight - 16);
        const spaceBelow = Math.max(0, window.innerHeight - buttonRect.bottom - 16);
        const spaceAbove = Math.max(0, buttonRect.top - 16);
        const placeBelow =
          spaceBelow >= Math.min(desiredHeight, 200) || spaceBelow >= spaceAbove;
        const maxHeight = Math.max(96, placeBelow ? spaceBelow : spaceAbove);
        const top = placeBelow
          ? Math.max(8, buttonRect.bottom + 8)
          : Math.max(8, buttonRect.top - maxHeight - 8);

        menu.style.setProperty('--lauls-ev-menu-top', `${top}px`);
        menu.style.setProperty('--lauls-ev-menu-max-height', `${maxHeight}px`);
      };

      const handleMenuToggle = (evt: Event) => {
        const toggleEvt = evt as Event & { newState?: string };
        const isOpen = toggleEvt.newState === 'open';
        setMenuOpen(isOpen);
        if (isOpen) syncPopoverPosition();
      };

      const handleViewportChange = () => syncPopoverPosition();

      menu.addEventListener('toggle', handleMenuToggle);
      window.addEventListener('resize', handleViewportChange);
      window.addEventListener('scroll', handleViewportChange, { passive: true });

      const ro = new ResizeObserver(() => {
        syncNavLayout(false);
      });
      ro.observe(header);
      ro.observe(menu);

      syncNavLayout(true);
      if (typeof document !== 'undefined' && 'fonts' in document) {
        void document.fonts.ready.then(() => syncNavLayout(true));
      }

      return () => {
        cancelAnimationFrame(rafMeasure);
        ro.disconnect();
        menu.removeEventListener('toggle', handleMenuToggle);
        window.removeEventListener('resize', handleViewportChange);
        window.removeEventListener('scroll', handleViewportChange);
      };
    }, []);

    const closeMobileMenu = useCallback(() => {
      const menu = navListRef.current;
      if (menu && !isWideRef.current) {
        try {
          if (menu.matches(':popover-open')) {
            menu.hidePopover();
          }
        } catch {
          // Ignore
        }
      }
    }, []);

    const openDialog = useCallback(
      (mode: LaulsDialogMode, triggerEl?: HTMLElement | null) => {
        returnFocusRef.current = triggerEl ?? (document.activeElement as HTMLElement | null);
        closeMobileMenu();

        setTrackingLookup(null);
        setFreightSubmitted(false);
        setSearchQuery('');
        setDialogMode(mode);

        requestAnimationFrame(() => {
          const dlg = dialogRef.current;
          if (dlg && !dlg.open) {
            dlg.showModal();
          }
        });
      },
      [closeMobileMenu]
    );

    useImperativeHandle(ref, () => ({ openDialog }), [openDialog]);

    const closeModal = useCallback(() => {
      const dlg = dialogRef.current;
      if (dlg?.open) {
        dlg.close();
      }
    }, []);

    useEffect(() => {
      const dlg = dialogRef.current;
      if (!dlg) return;

      const handleClose = () => {
        setDialogMode(null);
        const returnEl = returnFocusRef.current;
        returnFocusRef.current = null;
        if (returnEl && typeof returnEl.focus === 'function') {
          returnEl.focus();
        }
      };

      // Progressive fallback for browsers lacking <dialog closedby="any">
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

      dlg.addEventListener('close', handleClose);
      dlg.addEventListener('pointerdown', onPointerDown);
      dlg.addEventListener('pointerup', onPointerUp);
      return () => {
        dlg.removeEventListener('close', handleClose);
        dlg.removeEventListener('pointerdown', onPointerDown);
        dlg.removeEventListener('pointerup', onPointerUp);
      };
    }, []);

    const renderDialogBody = () => {
      if (!dialogMode) return null;

      if (dialogMode === 'tracking') {
        return (
          <div className="space-y-4">
            <div className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#006bd6]">
              Lauls Limited · Live Corridor Tracking
            </div>
            <h1 id={`dlg-title-${uid}`} className="text-[1.5rem] font-semibold text-slate-950 leading-tight">
              Shipment &amp; Coil Tracking
            </h1>
            <p className="text-[0.95rem] leading-[1.55] text-slate-600">
              Track SANY 55T electric truck dispatches and Tata Steel stockyard consignments across Faridabad, Prithla, and Delhi-NCR corridors.
            </p>
            <form
              className="space-y-3"
              onSubmit={(e) => {
                e.preventDefault();
                const clean = trackingCode.trim() || 'LAULS-5536';
                setTrackingLookup(clean);
              }}
            >
              <div>
                <label
                  htmlFor={`track-input-${uid}`}
                  className="block text-[0.875rem] font-medium text-slate-800 mb-1.5"
                >
                  Consignment or EV Truck ID
                </label>
                <div className="flex flex-wrap gap-2">
                  <input
                    id={`track-input-${uid}`}
                    type="text"
                    required
                    value={trackingCode}
                    onChange={(e) => setTrackingCode(e.target.value)}
                    className="flex-1 min-w-[12rem] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[0.95rem] text-slate-900"
                    placeholder="e.g. LAULS-5536"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#006bd6] hover:bg-[#0058b3] px-4 py-2.5 text-[0.9rem] font-medium text-white cursor-pointer transition-colors"
                  >
                    Check status
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </form>

            {trackingLookup && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-[0.9rem] text-slate-800 space-y-1.5">
                <div className="font-semibold text-emerald-900">
                  Unit {trackingLookup} · Active Electric Corridor
                </div>
                <p className="text-slate-700 leading-[1.5]">
                  Route: Faridabad NIT Hub → Prithla Tata Steel Stockyard · Payload: 55T Heavy Coil Flatbed · Zero-Emission EV Fleet.
                </p>
              </div>
            )}
          </div>
        );
      }

      if (dialogMode === 'freight') {
        return (
          <div className="space-y-4">
            <div className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#03237a]">
              Lauls Limited · Freight Dispatch Inquiry
            </div>
            <h1 id={`dlg-title-${uid}`} className="text-[1.5rem] font-semibold text-slate-950 leading-tight">
              Request Heavy Steel or EV Freight
            </h1>
            {freightSubmitted ? (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 space-y-2 text-slate-800">
                <p className="font-semibold text-emerald-900">
                  Inquiry prepared for Lauls Limited Dispatch
                </p>
                <p className="text-[0.92rem] leading-[1.55] text-slate-700">
                  Our Faridabad NIT dispatch desk coordinates 55T electric trucks, 400+ pan-India fleet assets, and multi-modal rail stockyards.
                </p>
                <a
                  href="https://lauls.in"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 text-[0.9rem] font-semibold text-[#006bd6] underline underline-offset-4"
                >
                  Continue to lauls.in
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
              </div>
            ) : (
              <form
                className="space-y-3"
                onSubmit={(e) => {
                  e.preventDefault();
                  setFreightSubmitted(true);
                }}
              >
                <div>
                  <label
                    htmlFor={`company-input-${uid}`}
                    className="block text-[0.875rem] font-medium text-slate-800 mb-1"
                  >
                    Company / Plant Name
                  </label>
                  <input
                    id={`company-input-${uid}`}
                    type="text"
                    required
                    autoComplete="organization"
                    placeholder="e.g. Automotive Stamping Plant"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-[0.95rem] text-slate-900"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor={`cargo-select-${uid}`}
                      className="block text-[0.875rem] font-medium text-slate-800 mb-1"
                    >
                      Cargo Division
                    </label>
                    <select
                      id={`cargo-select-${uid}`}
                      className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-[0.95rem] text-slate-900"
                    >
                      <option value="coils">Heavy Steel Coils (55T EV)</option>
                      <option value="alloys">Tata Steel Ferro Alloys</option>
                      <option value="tubes">Precision / ERW Tubes</option>
                      <option value="rail">RDSO Rail &amp; Multi-Modal</option>
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor={`email-input-${uid}`}
                      className="block text-[0.875rem] font-medium text-slate-800 mb-1"
                    >
                      Work Email
                    </label>
                    <input
                      id={`email-input-${uid}`}
                      type="email"
                      required
                      autoComplete="email"
                      placeholder="logistics@company.com"
                      className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-[0.95rem] text-slate-900"
                    />
                  </div>
                </div>
                <div className="pt-1 flex flex-wrap items-center justify-between gap-3">
                  <a
                    href="https://lauls.in"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[0.875rem] font-medium text-[#006bd6] underline underline-offset-4"
                  >
                    Visit official lauls.in
                  </a>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 rounded-full bg-[#03237a] hover:bg-[#02195a] px-5 py-2.5 text-[0.9rem] font-medium text-white cursor-pointer transition-colors"
                  >
                    Submit inquiry
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>
              </form>
            )}
          </div>
        );
      }

      if (dialogMode === 'search') {
        const quickResults = Object.entries(DIALOG_INFO).filter(([, item]) => {
          const q = searchQuery.trim().toLowerCase();
          if (!q) return true;
          return (
            item.title.toLowerCase().includes(q) ||
            item.summary.toLowerCase().includes(q) ||
            item.highlights.some(
              (h) => h.label.toLowerCase().includes(q) || h.value.toLowerCase().includes(q)
            )
          );
        });

        return (
          <div className="space-y-4">
            <h1 id={`dlg-title-${uid}`} className="text-[1.4rem] font-semibold text-slate-950">
              Search Lauls Limited Capabilities
            </h1>
            <div>
              <label htmlFor={`search-input-${uid}`} className="sr-only">
                Search services, hubs, and fleet specs
              </label>
              <input
                id={`search-input-${uid}`}
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search EV trucks, 25 MW solar, Tata Steel, RDSO rail..."
                className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[0.95rem] text-slate-900"
              />
            </div>
            <ul role="list" className="divide-y divide-slate-200 max-h-64 overflow-auto">
              {quickResults.map(([key, item]) => (
                <li key={key} className="py-2.5">
                  <button
                    type="button"
                    onClick={() => setDialogMode(key as LaulsDialogMode)}
                    className="w-full text-left rounded-lg p-2 hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <div className="text-[0.95rem] font-semibold text-slate-900">
                      {item.title}
                    </div>
                    <div className="text-[0.85rem] text-slate-600 line-clamp-2">
                      {item.summary}
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        );
      }

      const info = DIALOG_INFO[dialogMode];
      return (
        <div className="space-y-4">
          <div className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#006bd6]">
            {info.badge}
          </div>
          <h1 id={`dlg-title-${uid}`} className="text-[1.5rem] font-semibold text-slate-950 leading-tight">
            {info.title}
          </h1>
          <p className="text-[0.95rem] leading-[1.6] text-slate-700 text-pretty">
            {info.summary}
          </p>
          <dl className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-slate-50/50">
            {info.highlights.map((row) => (
              <div
                key={row.label}
                className="flex items-baseline justify-between gap-4 px-4 py-2.5"
              >
                <dt className="text-[0.875rem] text-slate-500">{row.label}</dt>
                <dd className="text-[0.875rem] font-semibold text-slate-900 text-right tabular-nums">
                  {row.value}
                </dd>
              </div>
            ))}
          </dl>
          <div className="pt-1 flex items-center justify-between gap-3">
            <a
              href="https://lauls.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-[0.9rem] font-semibold text-[#006bd6] underline underline-offset-4"
            >
              Explore lauls.in
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      );
    };

    return (
      <>
        <header
          ref={headerRef}
          className={`lauls-ev-header ${isWide ? 'is-wide' : ''} fixed top-3 left-3 right-3 sm:top-4 sm:left-5 sm:right-5 z-50 rounded-[5px] bg-white border border-slate-200/95 shadow-[0_12px_32px_rgba(2,6,23,0.16)] overflow-hidden`}
        >
          <div
            ref={headerInnerRef}
            className="lauls-ev-header-inner mx-auto flex w-full items-stretch justify-between"
          >
            {/* Left Blue Brand Cell matching Emons red logo block */}
            <a
              href="#top"
              aria-current="page"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="lauls-ev-brand inline-flex shrink-0 items-center bg-[#03237a] hover:bg-[#021c63] px-3 2xl:px-4 py-2.5 transition-colors"
            >
              <img
                src="/assets/lauls-limited-logo.png"
                alt="Lauls Limited"
                width={1760}
                height={272}
                className="h-[1.1rem] 2xl:h-[1.35rem] w-auto select-none"
              />
            </a>

            {/* Single Semantic Navigation Tree */}
            <nav
              aria-label="Lauls Limited primary navigation"
              className="lauls-ev-nav flex flex-1 items-stretch justify-start min-w-0"
            >
              <button
                type="button"
                popoverTarget={menuId}
                aria-controls={menuId}
                aria-expanded={menuOpen}
                className="lauls-ev-menu-btn ml-auto inline-flex items-center gap-2 border-l border-slate-200 px-4 py-3 text-[0.875rem] font-medium text-slate-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                {menuOpen ? (
                  <X className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Menu className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Menu</span>
              </button>

              <ul
                id={menuId}
                ref={navListRef}
                role="list"
                className="lauls-ev-menu list-none m-0 p-0"
              >
                {NAV_ITEMS.map((item, idx) => (
                  <li key={item.label} className="lauls-ev-nav-item">
                    {'sectionId' in item ? (
                      <a
                        href={`#${item.sectionId}`}
                        onClick={(e) => {
                          e.preventDefault();
                          closeMobileMenu();
                          onNavigateSection(item.sectionId);
                        }}
                        className={`lauls-ev-nav-link inline-flex h-full items-center ${
                          idx === 0 ? 'pl-2.5 2xl:pl-4 pr-1.5 2xl:pr-2.5' : 'px-1.5 2xl:px-2.5'
                        } py-2.5 text-[clamp(0.68rem,0.52rem+0.2vw,0.82rem)] font-normal text-slate-900 hover:text-[#006bd6] hover:bg-slate-50/90 whitespace-nowrap transition-colors`}
                      >
                        {item.label}
                      </a>
                    ) : (
                      <button
                        type="button"
                        onClick={(e) => openDialog(item.mode, e.currentTarget)}
                        className="lauls-ev-nav-link inline-flex h-full items-center px-1.5 2xl:px-2.5 py-2.5 text-[clamp(0.68rem,0.52rem+0.2vw,0.82rem)] font-normal text-slate-900 hover:text-[#006bd6] hover:bg-slate-50/90 cursor-pointer whitespace-nowrap transition-colors"
                      >
                        {item.label}
                      </button>
                    )}
                  </li>
                ))}

                <li className="lauls-ev-nav-spacer" aria-hidden="true" />

                <li className="lauls-ev-nav-util">
                  <button
                    type="button"
                    aria-label="Search Lauls Limited services"
                    onClick={(e) => openDialog('search', e.currentTarget)}
                    className="inline-flex h-full items-center justify-center border-l border-slate-200 px-2 2xl:px-3 py-2.5 text-slate-900 hover:text-[#006bd6] hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <Search className="w-3.5 h-3.5 2xl:w-4 2xl:h-4" aria-hidden="true" />
                  </button>
                </li>

                <li className="lauls-ev-nav-util">
                  <button
                    type="button"
                    onClick={() => onLocaleChange(locale === 'EN' ? 'HI' : 'EN')}
                    aria-label={`Switch language, current ${locale}`}
                    className="inline-flex h-full items-center gap-1 border-l border-slate-200 px-2 2xl:px-3 py-2.5 text-[clamp(0.68rem,0.52rem+0.2vw,0.82rem)] font-normal text-slate-900 hover:text-[#006bd6] hover:bg-slate-50 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <span>{locale}</span>
                    <ChevronDown className="w-3 h-3 2xl:w-3.5 2xl:h-3.5 text-slate-600" aria-hidden="true" />
                  </button>
                </li>

                <li className="lauls-ev-nav-util">
                  <button
                    type="button"
                    onClick={(e) => openDialog('tracking', e.currentTarget)}
                    className="inline-flex h-full items-center gap-1.5 2xl:gap-2 border-l border-slate-200 px-2 2xl:px-3.5 py-2.5 text-[clamp(0.68rem,0.52rem+0.2vw,0.82rem)] font-normal text-slate-900 hover:text-[#006bd6] hover:bg-slate-50 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <span>Shipment tracking</span>
                    <ArrowRight className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 text-slate-700" aria-hidden="true" />
                  </button>
                </li>

                <li className="lauls-ev-nav-cta">
                  <button
                    type="button"
                    onClick={(e) => openDialog('private', e.currentTarget)}
                    className="inline-flex h-full w-full items-center justify-between gap-1.5 2xl:gap-2 bg-[#006bd6] hover:bg-[#0058b3] px-2.5 2xl:px-3.5 py-2.5 text-[clamp(0.68rem,0.52rem+0.2vw,0.82rem)] font-normal text-white cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <span>Private customers</span>
                    <ArrowRight className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 shrink-0" aria-hidden="true" />
                  </button>
                </li>

                <li className="lauls-ev-nav-cta">
                  <button
                    type="button"
                    onClick={(e) => openDialog('freight', e.currentTarget)}
                    className="inline-flex h-full w-full items-center justify-between gap-1.5 2xl:gap-2 bg-[#03237a] hover:bg-[#02195a] px-2.5 2xl:px-3.5 py-2.5 text-[clamp(0.68rem,0.52rem+0.2vw,0.82rem)] font-normal text-white cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <span>Freight inquiry</span>
                    <ArrowRight className="w-3.5 h-3.5 2xl:w-4 2xl:h-4 shrink-0" aria-hidden="true" />
                  </button>
                </li>
              </ul>
            </nav>
          </div>
        </header>

        {/* Native Modal Dialog for Interactive Tracking / Inquiry / Info */}
        <dialog
          ref={dialogRef}
          aria-labelledby={`dlg-title-${uid}`}
          {...({ closedby: 'any' } as React.DialogHTMLAttributes<HTMLDialogElement>)}
          className="lauls-ev-dialog m-auto w-[min(540px,calc(100vw-2rem))] rounded-2xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl"
        >
          <div className="flex justify-end mb-2">
            <button
              type="button"
              onClick={closeModal}
              aria-label="Close dialog"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer transition-colors"
            >
              <X className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
          {renderDialogBody()}
        </dialog>
      </>
    );
  }
);
