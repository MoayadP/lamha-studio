(() => {
  'use strict';
  const button = document.querySelector('[data-lamha-sound]');
  const player = document.querySelector('[data-sfx-player]');
  if (!button || !player || !player.canPlayType('audio/mpeg')) return;

  const street = document.querySelector('[data-sfx-street]');
  const frame = document.querySelector('.encounter-frame');
  const streetFile = './sounds/street.mp3';
  const primeFile = './sounds/street-prime.mp3';
  let inView = false;
  const gameIsActive = () => inView && ['playing', 'finale'].includes(frame?.dataset.mode);

  function syncStreet() {
    if (!street) return;
    if (!enabled || document.hidden || !gameIsActive()) {
      if (street.getAttribute('src') === streetFile && !street.paused) street.pause();
      return;
    }
    if (street.getAttribute('src') !== streetFile) street.src = streetFile;
    if (!street.paused) return;
    street.play().catch(() => {});
  }

  function primeStreet() {
    if (!street) return;
    if (gameIsActive()) {
      street.src = streetFile;
      street.play().catch(() => {});
      return;
    }
    street.src = primeFile;
    street.play().then(() => {
      if (street.getAttribute('src') === primeFile) street.pause();
    }).catch(() => {});
  }

  if (frame) {
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting && entry.intersectionRatio >= .26;
        syncStreet();
      }, {threshold:[0,.26]}).observe(frame);
    } else inView = true;
    new MutationObserver(syncStreet).observe(frame,{attributes:true,attributeFilter:['data-mode']});
  }

  const status = document.querySelector('[data-sfx-status]');
  let enabled = false, activating = false, generation = 0, error = false;
  const sync = () => {
    const english = document.documentElement.lang === 'en';
    button.setAttribute('aria-label', english ? 'Sound effects' : 'المؤثرات الصوتية');
    button.setAttribute('aria-pressed', String(enabled));
    status.textContent = error
      ? (english ? 'Sound couldn’t start. Try the sound button again.' : 'ما اشتغل الصوت. جرّب تكبس زر الصوت مرة تانية.')
      : '';
  };

  function stop() {
    generation++;
    player.pause();
    street?.pause();
    enabled = false;
    activating = false;
  }

  async function play(name, isActivation = false) {
    if ((!enabled && !isActivation) || document.hidden) return;
    if (activating && !isActivation) return;
    const token = ++generation;
    try {
      // Reuse the same player across cues; call play synchronously in the first click.
      const source = './sounds/' + name + '.mp3';
      if (player.getAttribute('src') !== source) player.src = source;
      else player.currentTime = 0;
      await player.play();
      if (isActivation && token === generation) {
        activating = false;
        enabled = true;
        sync();
        syncStreet();
      }
    } catch (reason) {
      if (token !== generation || (reason?.name === 'AbortError' && !isActivation)) return;
      stop();
      error = true;
      sync();
    }
  }

  button.addEventListener('click', () => {
    error = false;
    if (enabled || activating) {
      stop();
      sync();
      return;
    }
    activating = true;
    sync();
    play('enable', true);
    primeStreet();
  });
  const bind = (event, name) => window.addEventListener(event, () => play(name));
  const palm = document.querySelector('.brand-greeting-palm');
  let waveTimer;
  const clearWaveSound = () => window.clearTimeout(waveTimer);
  // Lead the first visible stroke slightly so the soft attack feels in sync.
  palm?.addEventListener('animationstart', event => {
    if (event.target !== palm || event.animationName !== 'lamha-wave') return;
    const wave = palm.getAnimations().find(animation => animation.animationName === 'lamha-wave');
    if (!wave) return;
    clearWaveSound();
    const activeTime = Math.max(0, (wave.currentTime ?? 0) - wave.effect.getTiming().delay);
    waveTimer = window.setTimeout(() => {
      if (wave.playState === 'running') play('wave-13-double-v2');
    }, Math.max(0, 340 - activeTime));
  });
  palm?.addEventListener('animationcancel', clearWaveSound);
  bind('lamha-city-lights', 'handhold-crowd');
  bind('lamha-screen-lights', 'screen-applause');
  window.addEventListener('lamha-language', sync);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clearWaveSound();
    if (document.hidden && activating) { stop(); sync(); }
    else if (document.hidden) { generation++; player.pause(); street?.pause(); }
    else syncStreet();
  });

  sync();
  button.hidden = false;
})();
