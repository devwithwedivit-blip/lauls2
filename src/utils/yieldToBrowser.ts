/** Yield between expensive client-side builds so rendering and input can continue. */
export function yieldToBrowser(): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, 0));
}
