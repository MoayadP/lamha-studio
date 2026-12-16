'use strict';
// Run before the document lays out or the browser restores the previous viewport.
(() => {
  const navigation = performance.getEntriesByType?.('navigation')[0];
  const reload = navigation ? navigation.type === 'reload' : performance.navigation?.type === 1;
  if (!reload) return;
  document.documentElement.setAttribute('data-board-reload', '');
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (location.hash) history.replaceState(history.state, '', location.pathname + location.search);
  window.scrollTo({top:0,behavior:'instant'});
})();
