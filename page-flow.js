'use strict';
(() => {
  // Native same-origin transitions for the two lightweight destinations.
  // Home and the 3D meeting room already own their loaders and animations.
  const isLightDestination = (candidate, origin) => {
    if (!candidate) return false;
    try {
      const url = new URL(candidate, origin);
      return url.origin === origin && /\/(?:about|plans)(?:\/(?:index\.html)?)?$/.test(url.pathname);
    } catch { return false; }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = {isLightDestination};
  if (typeof window === 'undefined') return;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  window.addEventListener('pageswap', event => {
    if (reduce.matches || !isLightDestination(event.activation?.entry?.url, location.origin))
      event.viewTransition?.skipTransition();
  });
  window.addEventListener('pagereveal', event => {
    if (reduce.matches || !isLightDestination(location.href, location.origin))
      event.viewTransition?.skipTransition();
  });
})();
