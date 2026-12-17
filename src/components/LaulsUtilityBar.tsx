import React, { useCallback, useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { ArrowRight, ChevronDown, Menu, Search, X } from 'lucide-react';
import { ensurePopoverSupport } from '../utils/popoverSupport';

const LazyDialogContent = React.lazy(() => import('./LaulsUtilityDialogContent'));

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

type NavItem =
  | { label: string; sectionId: string }
  | { label: string; mode: LaulsDialogMode };

const NAV_ITEMS: readonly NavItem[] = [
  { label: 'Our Logistics Ecosystem', sectionId: 'logistics-ecosystem' },
  { label: 'Premium Steel Distribution', sectionId: 'lauls-distribution' },
  { label: 'Our Values', sectionId: 'lauls-values' },
  { label: 'Leadership', sectionId: 'lauls-leadership' },
  { label: 'Contact', sectionId: 'lauls-contact' },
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
    const navListRef = useRef<HTMLDivElement | null>(null);
    const dialogRef = useRef<HTMLDialogElement | null>(null);
    const returnFocusRef = useRef<HTMLElement | null>(null);

    const isWideRef = useRef(true);
    const lastHeaderWidthRef = useRef(0);

    const [isWide, setIsWide] = useState(true);
    const [menuOpen, setMenuOpen] = useState(false);
    const [dialogMode, setDialogMode] = useState<LaulsDialogMode | null>(null);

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


    return (
      <>
        <header
          ref={headerRef}
          className={`lauls-ev-header ${isWide ? 'is-wide' : ''} fixed top-3 left-3 right-3 sm:top-4 sm:left-5 sm:right-5 z-50 rounded-2xl border border-slate-200/90 bg-white shadow-[0_12px_36px_rgba(2,6,23,0.12)]`}
        >
          <div
            ref={headerInnerRef}
            className="lauls-ev-header-inner mx-auto flex min-h-[4.25rem] w-full items-center justify-between gap-2 p-1.5 sm:gap-3 sm:p-2"
          >
            {/* Recolor the supplied white wordmark while preserving its blue emblem. */}
            <a
              href="#top"
              aria-current="page"
              onClick={(e) => {
                e.preventDefault();
                onNavigateHome();
              }}
              className="lauls-ev-brand inline-flex h-12 shrink-0 items-center rounded-xl bg-white px-3 hover:bg-slate-50 sm:px-4 lg:px-5 transition-colors"
            >
              <img
                src="/assets/lauls-limited-logo-cc2af77dcd.webp"
                alt="Lauls Limited"
                width={1056}
                height={163}
                className="h-9 w-auto select-none"
              />
              <span className="lauls-ev-brand-wordmark" aria-hidden="true" />
            </a>

            {/* Single Semantic Navigation Tree */}
            <nav
              aria-label="Lauls Limited primary navigation"
              className="lauls-ev-nav flex min-w-0 flex-1 items-center justify-start"
            >
              <button
                type="button"
                popoverTarget={menuId}
                aria-controls={menuId}
                aria-expanded={menuOpen}
                className="lauls-ev-menu-btn ml-auto inline-flex h-12 items-center gap-2 rounded-xl border border-slate-200 px-4 text-[0.875rem] font-medium text-slate-900 hover:bg-slate-50 cursor-pointer whitespace-nowrap"
              >
                {menuOpen ? (
                  <X className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Menu className="w-4 h-4" aria-hidden="true" />
                )}
                <span>Menu</span>
              </button>

              <div
                id={menuId}
                ref={navListRef}
                className="lauls-ev-menu"
              >
                <ul className="lauls-ev-menu-links list-none m-0 p-0">
                  {NAV_ITEMS.map((item) => (
                    <li key={item.label} className="lauls-ev-nav-item">
                      {'sectionId' in item ? (
                        <a
                          href={`#${item.sectionId}`}
                          onClick={(e) => {
                            e.preventDefault();
                            closeMobileMenu();
                            onNavigateSection(item.sectionId);
                          }}
                          className="lauls-ev-nav-link inline-flex h-12 items-center px-2 text-[clamp(0.72rem,0.6rem+0.25vw,0.98rem)] font-medium text-[#0b1729] hover:text-[#006bd6] hover:bg-slate-50/90 whitespace-nowrap transition-colors"
                        >
                          {item.label}
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => openDialog(item.mode, e.currentTarget)}
                          className="lauls-ev-nav-link inline-flex h-12 items-center px-2 text-[clamp(0.72rem,0.6rem+0.25vw,0.98rem)] font-medium text-[#0b1729] hover:text-[#006bd6] hover:bg-slate-50/90 cursor-pointer whitespace-nowrap transition-colors"
                        >
                          {item.label}
                        </button>
                      )}
                    </li>
                  ))}
                </ul>

                <div className="lauls-ev-menu-controls" role="group" aria-label="Utility actions">
                  <button
                    type="button"
                    aria-label="Search Lauls Limited services"
                    onClick={(e) => openDialog('search', e.currentTarget)}
                    className="inline-flex h-12 w-[5.75rem] items-center justify-center rounded-xl border border-slate-200 text-slate-900 hover:border-blue-200 hover:text-[#006bd6] hover:bg-slate-50 cursor-pointer transition-colors"
                  >
                    <Search className="w-3.5 h-3.5 2xl:w-4 2xl:h-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => onLocaleChange(locale === 'EN' ? 'HI' : 'EN')}
                    aria-label={`Switch language, current ${locale}`}
                    className="inline-flex h-12 min-w-24 items-center justify-between gap-2 rounded-xl border border-slate-200 px-4 text-[clamp(0.75rem,0.62rem+0.25vw,0.95rem)] font-medium text-[#0b1729] hover:border-blue-200 hover:text-[#006bd6] hover:bg-slate-50 cursor-pointer whitespace-nowrap transition-colors"
                  >
                    <span>{locale}</span>
                    <ChevronDown className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={(e) => openDialog('freight', e.currentTarget)}
                    className="inline-flex h-12 w-full min-w-48 items-center justify-between gap-2 rounded-xl bg-[#03237a] px-4 text-[clamp(0.75rem,0.62rem+0.25vw,0.95rem)] font-semibold text-white hover:bg-[#02195a] cursor-pointer whitespace-nowrap transition-colors sm:px-5"
                  >
                    <span>Freight inquiry</span>
                    <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </button>
                </div>
              </div>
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
          {dialogMode && (
            <React.Suspense fallback={<div role="status" className="py-8 text-center text-slate-500">Loading…</div>}>
              <LazyDialogContent
                mode={dialogMode}
                uid={uid}
                setDialogMode={setDialogMode}
                onClose={closeModal}
                onNavigateSection={onNavigateSection}
              />
            </React.Suspense>
          )}
        </dialog>
      </>
    );
  }
);
