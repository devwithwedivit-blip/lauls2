/** Cap the WebGL and 2D backing stores together to protect mobile frame time. */
export function getRenderPixelRatio(): number {
  const devicePixelRatio = window.devicePixelRatio || 1;
  const isMobileViewport = window.matchMedia('(max-width: 767px)').matches;
  const device = navigator as Navigator & { deviceMemory?: number };
  const hasLimitedResources =
    isMobileViewport &&
    ((navigator.hardwareConcurrency || 8) <= 4 ||
      (device.deviceMemory !== undefined && device.deviceMemory <= 4));

  return Math.min(devicePixelRatio, hasLimitedResources ? 1.5 : 2);
}
