/** Match the WebGL and 2D backing stores to source-image detail and device capacity. */
export function getRenderPixelRatio(): number {
  const devicePixelRatio = window.devicePixelRatio || 1;
  const isMobileViewport = window.matchMedia('(max-width: 767px)').matches;
  const device = navigator as Navigator & { deviceMemory?: number };
  const hasLimitedResources =
    isMobileViewport &&
    ((navigator.hardwareConcurrency || 8) <= 4 ||
      (device.deviceMemory !== undefined && device.deviceMemory <= 4));

  const maxPixelRatio = hasLimitedResources ? 1.25 : 1.5;
  return Math.min(devicePixelRatio, maxPixelRatio);
}
