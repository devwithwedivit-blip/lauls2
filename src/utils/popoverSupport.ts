let polyfillRequested = false;

/**
 * Conditionally loads the Popover API polyfill only in browsers lacking native support.
 */
export function ensurePopoverSupport(): void {
  if (polyfillRequested || typeof HTMLElement === 'undefined') return;
  if (!Object.hasOwn(HTMLElement.prototype, 'popover')) {
    polyfillRequested = true;
    void import('@oddbird/popover-polyfill');
  }
}

export function supportsCssAnchorPositioning(): boolean {
  return (
    typeof CSS !== 'undefined' &&
    typeof CSS.supports === 'function' &&
    CSS.supports('position-area: block-end')
  );
}
