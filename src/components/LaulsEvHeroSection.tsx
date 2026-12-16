import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import {
  ArrowRight,
  ArrowUp,
  ChevronDown,
  Menu,
  Search,
  X,
} from 'lucide-react';
import { ensurePopoverSupport } from '../utils/popoverSupport';
import { OptimizedImage } from './OptimizedImage';

type DialogMode =
  | 'tracking'
  | 'freight'
  | 'private'
  | 'search'
  | 'services'
  | 'customer'
  | 'company'
  | 'contact'
  | 'careers';

interface LaulsEvHeroSectionProps {
  onBackToStory?: () => void;
  children?: React.ReactNode;
}

interface DialogContentConfig {
  title: string;
  badge: string;
  summary: string;
  highlights: readonly { label: string; value: string }[];
}

const DIALOG_INFO: Record<
  Exclude<DialogMode, 'tracking' | 'freight' | 'search'>,
  DialogContentConfig
> = {
  private: {
    title: 'Industrial & Direct Steel Logistics',
    badge: 'LAULS · Direct Supply',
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
    badge: 'LAULS · Services',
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
    badge: 'LAULS · Enterprise Partners',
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
    badge: 'LAULS · Heritage & Scale',
    summary:
      'Founded in 1933 by Shri Girdhari Lal, Lauls has grown over nine decades into an integrated steel distribution, railway manufacturing, and sustainable electric heavy-haulage leader.',
    highlights: [
      { label: 'Established', value: '1933 · Faridabad' },
      { label: 'Diesel-free target', value: '100% by 2027' },
      { label: 'Afforestation drive', value: '2,000,000+ trees' },
    ],
  },
  contact: {
    title: 'Connect with LAULS Dispatch',
    badge: 'LAULS · Contact',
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
    badge: 'LAULS · Careers',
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
  | { label: string; href: string }
  | { label: string; mode: DialogMode };

const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Our Logistics Ecosystem', href: '#logistics-ecosystem' },
  { label: 'Premium Steel Distribution', href: '#lauls-distribution' },
  { label: 'Our Values', href: '#lauls-values' },
  { label: 'Contact', mode: 'contact' },
  { label: 'Careers', mode: 'careers' },
];

export const LaulsEvHeroSection: React.FC<LaulsEvHeroSectionProps> = ({
  onBackToStory,
  children,
}) => {
  const uid = useId().replace(/:/g, '');
  const menuId = `lauls-ev-nav-menu-${uid}`;

  const headerRef = useRef<HTMLElement | null>(null);
  const headerInnerRef = useRef<HTMLDivElement | null>(null);
  const navListRef = useRef<HTMLUListElement | null>(null);
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const returnFocusRef = useRef<HTMLElement | null>(null);

  const isWideRef = useRef(true);
  const lastHeaderWidthRef = useRef(0);

  const [isWide, setIsWide] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [locale, setLocale] = useState<'EN' | 'HI'>('EN');
  const [dialogMode, setDialogMode] = useState<DialogMode | null>(null);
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

      const fitsInline = menu.scrollWidth <= nav.clientWidth + 1;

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

    const handleMenuToggle = (evt: Event) => {
      const toggleEvt = evt as Event & { newState?: string };
      const isOpen = toggleEvt.newState === 'open';
      setMenuOpen(isOpen);
      if (isOpen) syncPopoverPosition();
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

    return () => {
      cancelAnimationFrame(rafMeasure);
      ro.disconnect();
      menu.removeEventListener('toggle', handleMenuToggle);
      window.removeEventListener('resize', handleViewportChange);
      window.removeEventListener('scroll', handleViewportChange);
    };
  }, []);

  const openModal = useCallback(
    (mode: DialogMode, triggerEl?: HTMLElement | null) => {
      returnFocusRef.current = triggerEl ?? (document.activeElement as HTMLElement | null);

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
    []
  );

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

    dlg.addEventListener('close', handleClose);
    return () => dlg.removeEventListener('close', handleClose);
  }, []);

  const renderDialogBody = () => {
    if (!dialogMode) return null;

    if (dialogMode === 'tracking') {
      return (
        <div className="space-y-4">
          <div className="text-[0.75rem] font-semibold uppercase tracking-[0.12em] text-[#006bd6]">
            LAULS · Live Corridor Tracking
          </div>
          <h2 id={`dlg-title-${uid}`} className="text-[1.5rem] font-semibold text-slate-950 leading-tight">
            Shipment &amp; Coil Tracking
          </h2>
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
                  className="flex-1 min-w-[12rem] rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-[0.95rem] text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#006bd6]"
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
            LAULS · Freight Dispatch Inquiry
          </div>
          <h2 id={`dlg-title-${uid}`} className="text-[1.5rem] font-semibold text-slate-950 leading-tight">
            Request Heavy Steel or EV Freight
          </h2>
          {freightSubmitted ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/80 p-4 space-y-2 text-slate-800">
              <p className="font-semibold text-emerald-900">
                Inquiry prepared for LAULS Dispatch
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
          <h2 id={`dlg-title-${uid}`} className="text-[1.4rem] font-semibold text-slate-950">
            Search LAULS Capabilities
          </h2>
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
                  onClick={() => setDialogMode(key as DialogMode)}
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
        <h2 id={`dlg-title-${uid}`} className="text-[1.5rem] font-semibold text-slate-950 leading-tight">
          {info.title}
        </h2>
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
    <div className="relative w-full bg-white text-slate-950">
      {/* Top Segmented Header Bar (Responsive per Modern Web Guidance navbar) */}
      <header
        ref={headerRef}
        className={`lauls-ev-header ${isWide ? 'is-wide' : ''} sticky top-0 z-50 w-full bg-white/95 backdrop-blur-sm border-b border-slate-200/90`}
      >
        <div
          ref={headerInnerRef}
          className="lauls-ev-header-inner mx-auto flex w-full items-stretch justify-between"
        >
          {/* Left Brand Cell */}
          <a
            href="#lauls-ev-home"
            aria-current="page"
            onClick={(e) => {
              e.preventDefault();
              document
                .getElementById('lauls-ev-home')
                ?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="lauls-ev-brand inline-flex shrink-0 items-center gap-0.5 border-r border-slate-200 px-5 sm:px-7 py-3.5 text-[1.45rem] font-black italic tracking-tight leading-none whitespace-nowrap"
          >
            <span className="text-[#03237a]">LAULS</span>
          </a>

          {/* Single Semantic Navigation Tree */}
          <nav
            aria-label="LAULS navigation"
            className="lauls-ev-nav flex flex-1 items-stretch justify-end min-w-0"
          >
            <button
              type="button"
              popoverTarget={menuId}
              aria-controls={menuId}
              aria-expanded={menuOpen}
              className="lauls-ev-menu-btn inline-flex items-center gap-2 border-l border-slate-200 px-4 py-3 text-[0.9rem] font-medium text-slate-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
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
              {NAV_ITEMS.map((item) => (
                <li key={item.label} className="lauls-ev-nav-item">
                  {'href' in item ? (
                    <a
                      href={item.href}
                      onClick={() => {
                        if (!isWideRef.current) {
                          const menu = navListRef.current;
                          try {
                            if (menu?.matches(':popover-open')) menu.hidePopover();
                          } catch {
                            // Ignore if the popover fallback has not upgraded yet.
                          }
                        }
                      }}
                      className="lauls-ev-nav-link inline-flex items-center px-3.5 xl:px-4 py-3.5 text-[0.875rem] font-normal text-slate-800 hover:text-[#03237a] hover:bg-slate-50/80 whitespace-nowrap transition-colors"
                    >
                      {item.label}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => openModal(item.mode, e.currentTarget)}
                      className="lauls-ev-nav-link inline-flex items-center px-3.5 xl:px-4 py-3.5 text-[0.875rem] font-normal text-slate-800 hover:text-[#03237a] hover:bg-slate-50/80 cursor-pointer whitespace-nowrap transition-colors"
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
                  aria-label="Search LAULS services"
                  onClick={(e) => openModal('search', e.currentTarget)}
                  className="inline-flex h-full items-center justify-center border-l border-slate-200 px-4 py-3.5 text-slate-800 hover:bg-slate-50 cursor-pointer transition-colors"
                >
                  <Search className="w-4 h-4" aria-hidden="true" />
                </button>
              </li>

              <li className="lauls-ev-nav-util">
                <button
                  type="button"
                  onClick={() => setLocale((prev) => (prev === 'EN' ? 'HI' : 'EN'))}
                  aria-label={`Switch language, current ${locale}`}
                  className="inline-flex h-full items-center gap-1 border-l border-slate-200 px-4 py-3.5 text-[0.875rem] font-medium text-slate-800 hover:bg-slate-50 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <span>{locale}</span>
                  <ChevronDown className="w-3.5 h-3.5 text-slate-500" aria-hidden="true" />
                </button>
              </li>

              <li className="lauls-ev-nav-util">
                <button
                  type="button"
                  onClick={(e) => openModal('tracking', e.currentTarget)}
                  className="inline-flex h-full items-center gap-2.5 border-l border-slate-200 px-5 py-3.5 text-[0.875rem] font-normal text-slate-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap transition-colors"
                >
                  <span>Shipment tracking</span>
                  <ArrowRight className="w-4 h-4 text-slate-700" aria-hidden="true" />
                </button>
              </li>

              <li className="lauls-ev-nav-cta">
                <button
                  type="button"
                  onClick={(e) => openModal('private', e.currentTarget)}
                  className="inline-flex h-full w-full items-center justify-between gap-3 bg-[#006bd6] hover:bg-[#0058b3] px-5 py-3.5 text-[0.875rem] font-medium text-white cursor-pointer whitespace-nowrap transition-colors"
                >
                  <span>Private customers</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </li>

              <li className="lauls-ev-nav-cta">
                <button
                  type="button"
                  onClick={(e) => openModal('freight', e.currentTarget)}
                  className="inline-flex h-full w-full items-center justify-between gap-3 bg-[#03237a] hover:bg-[#02195a] px-5 py-3.5 text-[0.875rem] font-medium text-white cursor-pointer whitespace-nowrap transition-colors"
                >
                  <span>Freight inquiry</span>
                  <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                </button>
              </li>
            </ul>
          </nav>
        </div>
      </header>

      <section
        id="lauls-ev-home"
        aria-label="LAULS Official Overview"
        data-testid="lauls-ev-section"
        className="relative w-full min-h-screen scroll-mt-20 bg-white text-slate-950 flex flex-col justify-between overflow-x-clip"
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
                Welcome to <span className="font-semibold text-[#03237a]">LAULS</span>
              </span>
            </h2>
          </div>

          <div className="lg:col-span-5 lg:pt-24 space-y-5">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={(e) => openModal('tracking', e.currentTarget)}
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
                onClick={(e) => openModal('freight', e.currentTarget)}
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
    </div>
  );
};
