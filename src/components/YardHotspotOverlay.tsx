import React, { useEffect, useId, useImperativeHandle, useRef, useState } from 'react';
import { Plus, X } from 'lucide-react';
import {
  ALL_YARD_HOTSPOTS,
  projectHotspotToScreen,
  type EnvImageRect,
  type YardHotspot,
  type YardLocationId,
} from '../world/yardHotspots';
import {
  ensurePopoverSupport,
  supportsCssAnchorPositioning,
} from '../utils/popoverSupport';

export interface YardHotspotOverlayHandle {
  syncFrame: (params: {
    activeLocation: YardLocationId;
    envRect: EnvImageRect;
    viewportWidth: number;
    viewportHeight: number;
    visible: boolean;
  }) => void;
}

const CARD_WIDTH_FALLBACK = 352;
const CARD_HEIGHT_FALLBACK = 264;
const POPOVER_GAP_PX = 10;
const VIEWPORT_MARGIN_PX = 16;

function positionPopoverFallback(
  triggerEl: HTMLButtonElement,
  popoverEl: HTMLElement,
  viewportW: number,
  viewportH: number
): void {
  const triggerRect = triggerEl.getBoundingClientRect();
  const cardW = Math.min(CARD_WIDTH_FALLBACK, Math.max(220, viewportW - VIEWPORT_MARGIN_PX * 2));
  const cardH = popoverEl.offsetHeight || CARD_HEIGHT_FALLBACK;

  let left = triggerRect.right + POPOVER_GAP_PX;
  let top = triggerRect.top;

  // Flip horizontally to the left of the trigger if right overflows
  if (left + cardW > viewportW - VIEWPORT_MARGIN_PX) {
    const flippedLeft = triggerRect.left - POPOVER_GAP_PX - cardW;
    if (flippedLeft >= VIEWPORT_MARGIN_PX) {
      left = flippedLeft;
    } else {
      // Narrow screen: place centered horizontally below or above the trigger
      left = Math.max(
        VIEWPORT_MARGIN_PX,
        Math.min(viewportW - cardW - VIEWPORT_MARGIN_PX, triggerRect.left + triggerRect.width * 0.5 - cardW * 0.5)
      );
      const belowTop = triggerRect.bottom + POPOVER_GAP_PX;
      const aboveTop = triggerRect.top - POPOVER_GAP_PX - cardH;
      top =
        belowTop + cardH <= viewportH - VIEWPORT_MARGIN_PX || aboveTop < VIEWPORT_MARGIN_PX
          ? belowTop
          : aboveTop;
    }
  }

  // Flip vertically if bottom overflows while placed beside the trigger
  if (top + cardH > viewportH - VIEWPORT_MARGIN_PX) {
    const flippedTop = triggerRect.bottom - cardH;
    if (flippedTop >= VIEWPORT_MARGIN_PX) {
      top = flippedTop;
    }
  }

  top = Math.max(
    VIEWPORT_MARGIN_PX,
    Math.min(Math.max(VIEWPORT_MARGIN_PX, viewportH - cardH - VIEWPORT_MARGIN_PX), top)
  );
  left = Math.max(
    VIEWPORT_MARGIN_PX,
    Math.min(Math.max(VIEWPORT_MARGIN_PX, viewportW - cardW - VIEWPORT_MARGIN_PX), left)
  );

  popoverEl.style.left = `${Math.round(left)}px`;
  popoverEl.style.top = `${Math.round(top)}px`;
}

export const YardHotspotOverlay = React.forwardRef<YardHotspotOverlayHandle>(
  function YardHotspotOverlay(_props, ref) {
    const instanceId = useId().replace(/:/g, '');
    const [openId, setOpenId] = useState<string | null>(null);
    const [stageVisible, setStageVisible] = useState(true);
    const [activeLocation, setActiveLocation] = useState<YardLocationId>('yard1');

    const anchorRefs = useRef<Record<string, HTMLDivElement | null>>({});
    const buttonRefs = useRef<Record<string, HTMLButtonElement | null>>({});
    const popoverRefs = useRef<Record<string, HTMLElement | null>>({});
    const openIdRef = useRef<string | null>(null);
    const lastViewportRef = useRef({ width: 1440, height: 900 });
    const stageVisibleRef = useRef(true);
    const activeLocationRef = useRef<YardLocationId>('yard1');

    openIdRef.current = openId;

    // Conditionally load the Popover API polyfill only in browsers missing native support.
    useEffect(() => {
      ensurePopoverSupport();
    }, []);

    // Wire native beforetoggle / toggle events for each popover card.
    useEffect(() => {
      const cleanups: Array<() => void> = [];
      const nativeAnchorSupported = supportsCssAnchorPositioning();

      for (const spot of ALL_YARD_HOTSPOTS) {
        const popoverEl = popoverRefs.current[spot.id];
        if (!popoverEl) continue;

        const handleBeforeToggle = (evt: Event) => {
          const toggleEvt = evt as Event & { newState?: string };
          if (toggleEvt.newState === 'open' && !nativeAnchorSupported) {
            const triggerEl = buttonRefs.current[spot.id];
            if (triggerEl) {
              const { width, height } = lastViewportRef.current;
              positionPopoverFallback(triggerEl, popoverEl, width, height);
            }
          }
        };

        const handleToggle = (evt: Event) => {
          const toggleEvt = evt as Event & { newState?: string };
          if (toggleEvt.newState === 'open') {
            setOpenId(spot.id);
            if (!nativeAnchorSupported) {
              const triggerEl = buttonRefs.current[spot.id];
              if (triggerEl) {
                const { width, height } = lastViewportRef.current;
                positionPopoverFallback(triggerEl, popoverEl, width, height);
              }
            }
          } else if (toggleEvt.newState === 'closed') {
            setOpenId((prev) => (prev === spot.id ? null : prev));
          }
        };

        popoverEl.addEventListener('beforetoggle', handleBeforeToggle);
        popoverEl.addEventListener('toggle', handleToggle);
        cleanups.push(() => {
          popoverEl.removeEventListener('beforetoggle', handleBeforeToggle);
          popoverEl.removeEventListener('toggle', handleToggle);
        });
      }

      return () => {
        for (const cleanup of cleanups) {
          cleanup();
        }
      };
    }, []);

    useImperativeHandle(
      ref,
      () => ({
        syncFrame({ activeLocation: nextLocation, envRect, viewportWidth, viewportHeight, visible }) {
          lastViewportRef.current = { width: viewportWidth, height: viewportHeight };

          if (stageVisibleRef.current !== visible) {
            stageVisibleRef.current = visible;
            setStageVisible(visible);
          }

          if (activeLocationRef.current !== nextLocation) {
            activeLocationRef.current = nextLocation;
            setActiveLocation(nextLocation);
          }

          const nativeAnchorSupported = supportsCssAnchorPositioning();

          for (const spot of ALL_YARD_HOTSPOTS) {
            const anchorEl = anchorRefs.current[spot.id];
            const buttonEl = buttonRefs.current[spot.id];
            const popoverEl = popoverRefs.current[spot.id];
            if (!anchorEl || !buttonEl) continue;

            const isSceneSpot = spot.location === nextLocation;
            const pt = isSceneSpot ? projectHotspotToScreen(spot, envRect) : { x: -100, y: -100 };
            const inBounds =
              visible &&
              isSceneSpot &&
              pt.x >= -36 &&
              pt.x <= viewportWidth + 36 &&
              pt.y >= -36 &&
              pt.y <= viewportHeight + 36;

            if (isSceneSpot) {
              anchorEl.style.transform = `translate3d(${pt.x.toFixed(2)}px, ${pt.y.toFixed(2)}px, 0)`;
            }

            if (inBounds) {
              anchorEl.style.opacity = '1';
              anchorEl.style.visibility = 'visible';
              buttonEl.style.pointerEvents = 'auto';
            } else {
              anchorEl.style.opacity = '0';
              anchorEl.style.visibility = 'hidden';
              buttonEl.style.pointerEvents = 'none';

              if (popoverEl && openIdRef.current === spot.id) {
                try {
                  if (popoverEl.matches(':popover-open')) {
                    popoverEl.hidePopover();
                  }
                } catch {
                  // Ignore if polyfill is still initializing
                }
              }
            }

            if (
              inBounds &&
              !nativeAnchorSupported &&
              popoverEl &&
              openIdRef.current === spot.id
            ) {
              positionPopoverFallback(buttonEl, popoverEl, viewportWidth, viewportHeight);
            }
          }
        },
      }),
      []
    );

    const renderCardContent = (spot: YardHotspot, titleId: string) => (
      <div className="w-[min(352px,calc(100vw-4.75rem))] rounded-2xl border border-slate-200/85 bg-white p-5 text-slate-900 shadow-[0_20px_50px_rgba(15,23,42,0.24),0_4px_14px_rgba(15,23,42,0.08)]">
        <h2
          id={titleId}
          className="text-[19px] font-semibold leading-snug tracking-tight text-slate-900"
        >
          {spot.title}
        </h2>

        <ul
          role="list"
          className="mt-2.5 flex flex-wrap gap-1.5 list-none p-0 m-0"
          aria-label="Key capabilities"
        >
          {spot.tags.map((tag) => (
            <li
              key={tag.label}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-[0_1px_2px_rgba(15,23,42,0.04)]"
            >
              <span
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ backgroundColor: tag.dotColor }}
                aria-hidden="true"
              />
              <span>{tag.label}</span>
            </li>
          ))}
        </ul>

        <p className="mt-3.5 text-[13.5px] leading-relaxed text-slate-700">
          {spot.description}
        </p>

        <div className="mt-4 overflow-hidden rounded-xl border border-slate-200/90 bg-white">
          <div className="border-b border-slate-100 px-3.5 py-2 text-xs font-medium text-slate-400">
            At a glance
          </div>
          <dl className="divide-y divide-slate-100 m-0">
            {spot.metrics.map((metric) => (
              <div
                key={metric.label}
                className="flex items-baseline justify-between gap-4 px-3.5 py-2.5"
              >
                <dt className="text-[13px] font-normal text-slate-400">
                  {metric.label}
                </dt>
                <dd className="m-0 text-right text-[13px] font-medium tabular-nums text-slate-900">
                  {metric.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    );

    return (
      <>
        {ALL_YARD_HOTSPOTS.map((spot) => {
          const isOpen = openId === spot.id;
          const isSceneVisible = stageVisible && spot.location === activeLocation;
          const popoverId = `lauls-hotspot-${instanceId}-${spot.id}`;
          const titleId = `${popoverId}-title`;

          return (
            <div
              key={spot.id}
              ref={(el) => {
                anchorRefs.current[spot.id] = el;
              }}
              hidden={!isSceneVisible}
              className={`lauls-hotspot-anchor absolute top-0 left-0 -ml-5 -mt-5 h-10 w-10 pointer-events-none opacity-0 invisible transition-opacity duration-200 ${
                isOpen ? 'z-30' : 'z-10'
              }`}
            >
              <button
                ref={(el) => {
                  buttonRefs.current[spot.id] = el;
                }}
                type="button"
                popoverTarget={popoverId}
                aria-expanded={isOpen}
                aria-controls={popoverId}
                aria-label={
                  isOpen
                    ? `Close ${spot.shortName} details`
                    : `Expand ${spot.shortName} details`
                }
                className={`lauls-hotspot-trigger flex h-10 w-10 items-center justify-center bg-white text-slate-900 cursor-pointer pointer-events-auto select-none shadow-[0_6px_20px_rgba(15,23,42,0.24),0_1px_4px_rgba(15,23,42,0.12)] ${
                  isOpen ? 'rounded-xl' : 'rounded-full'
                }`}
              >
                {isOpen ? (
                  <X className="h-[18px] w-[18px] stroke-[2.2]" aria-hidden="true" />
                ) : (
                  <Plus className="h-[18px] w-[18px] stroke-[2.2]" aria-hidden="true" />
                )}
              </button>

              <article
                id={popoverId}
                ref={(el) => {
                  popoverRefs.current[spot.id] = el;
                }}
                aria-labelledby={titleId}
                {...({ popover: 'auto' } as React.HTMLAttributes<HTMLElement>)}
                className="lauls-hotspot-card"
              >
                {renderCardContent(spot, titleId)}
              </article>
            </div>
          );
        })}
      </>
    );
  }
);
