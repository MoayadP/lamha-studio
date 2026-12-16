'use strict';
(() => {
  const root = document.documentElement;
  const brand = document.getElementById('brand');
  const hero = brand?.closest('.hero');
  const scene = document.querySelector('.billboard-scene');
  const cue = document.querySelector('.billboard-cue');
  const label = document.querySelector('.billboard-label');
  const posterMark = document.querySelector('.billboard-poster-logo');
  if (!hero || !scene || !cue) return;
  const content = [...document.querySelectorAll('.hero nav,.hero .hero-bottom')];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const forcedColors = matchMedia('(forced-colors: active)');
  const portraitPhoto = matchMedia('(max-aspect-ratio: 4/5)');
  const deepLink = () => location.hash && location.hash !== '#top' && location.hash !== '#lamha-open';
  const ease = 'cubic-bezier(.40,0,.24,1)';
  const time = 1200;
  const px = v => `${v.toFixed(3)}px`;
  const shift = (x,y) => `translate3d(${px(x)},${px(y)},0)`;
  let animations = [];
  let opening = false;
  let opened = false;
  let shouldGreet = false;
  let touch = null;
  let ignoreRestore = root.hasAttribute('data-board-reload');

  function acceptUserInput() {
    if (!ignoreRestore) return;
    ignoreRestore = false;
    root.removeAttribute('data-board-reload');
    if ('scrollRestoration' in history) history.scrollRestoration = 'auto';
  }

  const arm = brand.querySelector('.brand-greeting-arm');
  const held = () => root.hasAttribute('data-board-greeting-lock');
  let greetingTimer = 0;
  function releaseGreeting() {
    clearTimeout(greetingTimer);
    root.removeAttribute('data-board-greeting-lock');
  }
  function greeting() {
    if (!opened || !shouldGreet || document.hidden) return;
    if (!arm || forcedColors.matches) { releaseGreeting(); return; }
    if (root.hasAttribute('data-board-greeting')) return;
    arm.addEventListener('animationend', releaseGreeting, {once:true});
    root.setAttribute('data-board-greeting', '');
    window.dispatchEvent(new Event('lamha-greeting-start'));
    greetingTimer = setTimeout(releaseGreeting, 3000);
  }

  function finish(greet = false) {
    if (opened) return;
    const cueFocused = document.activeElement === cue;
    opened = true;
    shouldGreet = greet;
    root.dataset.boardState = 'open';
    scene.hidden = true;
    for (const animation of animations) animation.cancel();
    animations = [];
    acceptUserInput();
    if (cueFocused && greet) {
      content.find(el => el.tagName === 'NAV')?.querySelector('a')?.focus({preventScroll:true});
    }
    greeting();
    window.dispatchEvent(new Event('lamha-billboard-open'));
  }

  function measure() {
    const w = hero.clientWidth;
    const h = Math.min(hero.clientHeight, window.innerHeight);
    // The ad face replaces the real white panel, rather than drawing a
    // second billboard over the photograph. Coordinates are in source pixels.
    const tall=portraitPhoto.matches;
    const [photoW,photoH,faceX,faceY,faceW,faceH]=tall
      ? [887,1774,329,654,236,419]
      : [1672,941,714,231,250,431];
    const clamp=(n,lo,hi)=>Math.min(hi,Math.max(lo,n));
    const cover=Math.max(w/photoW,h/photoH);
    const scale=Math.min(Math.max(cover,w*(tall?.44:.235)/faceW),h*.70/faceH,w*.9/faceW);
    const pw=photoW*scale,ph=photoH*scale;
    const pad=Math.min(14,w*.034),center=faceX+faceW*.5;
    const left=Math.max(w-pw,pad-faceX*scale);
    const limit=Math.min(0,w-pad-(faceX+faceW)*scale);
    const photoX=left<=limit ? clamp(w/2-center*scale,left,limit) : (w-pw)/2;
    const naturalY=ph>=h?(h-ph)*.38:h*.47-(faceY+faceH*.5)*scale;
    const photoY=clamp(naturalY,Math.min(49,h*.13)-faceY*scale,h-62-(faceY+faceH)*scale);
    const x=photoX+faceX*scale,right=w-x-faceW*scale,t=photoY+faceY*scale;
    const side=faceW*scale,signH=faceH*scale;
    // Exclude the entire photographed frame and base, with a soft falloff
    // around that sharp region. Anchor the depth band to the people in each crop.
    const streetY=fraction=>px(photoY+ph*fraction);
    const streetBand=tall?[.36,.51,.60,.77]:[.30,.53,.66,.91];
    for (const [key,value] of Object.entries({
      '--board-x':px(x),'--board-r':px(right),'--board-t':px(t),'--board-h':px(signH),
      '--board-cx':px(x+side/2),'--photo-x':px(photoX),'--photo-y':px(photoY),
      '--photo-w':px(pw),'--photo-h':px(ph),'--look-height':px(h),
      '--focus-sharp':px(side*.62+6),'--focus-soft':px(side*.62+6+Math.min(side*.40,w*.18)),
      '--street-y0':streetY(streetBand[0]),'--street-y1':streetY(streetBand[1]),
      '--street-y2':streetY(streetBand[2]),'--street-y3':streetY(streetBand[3]),
      '--board-cue-y':px(Math.min(t+signH+Math.max(20,h*.055),h-54)),
    })) root.style.setProperty(key,value);
    return {w,h,x,t,side,signH};
  }

  function start() {
    if (opening || opened || root.hasAttribute('data-site-boot')) return;
    opening = true;
    if (arm && !forcedColors.matches) root.setAttribute('data-board-greeting-lock', '');
    acceptUserInput();
    if (reduce.matches || !Element.prototype.animate) {
      finish(true);
      return;
    }
    const {w,h,x,t,side,signH} = measure();
    root.dataset.boardState = 'revealing';
    const syncAt = document.timeline.currentTime;
    const animate = (element,frames,duration=time,delay=0,easing=ease) => {
      const a = element.animate(frames,{duration,delay,easing,fill:'both'});
      if (syncAt !== null) a.startTime = syncAt;
      animations.push(a);
      return a;
    };
    // A single camera moves the whole photographed street. The printed mark
    // remains visible and registers pixel-to-pixel with the live mark.
    const zoom=Math.max(w/side,h/signH)*1.12;
    const dx=w/2-(x+side/2)*zoom,dy=h/2-(t+signH/2)*zoom;
    const printed=posterMark?.getBoundingClientRect();
    const live=brand.getBoundingClientRect();
    const lead = animate(scene,[
      {transform:'translate3d(0,0,0) scale(1)'},
      {transform:shift(dx,dy)+` scale(${zoom})`},
    ]);
    if(printed?.width && live.width){
      const px0=printed.x+printed.width*.5,py0=printed.y+printed.height*.5;
      // The SVGs share the same drawing, with different viewBox padding.
      const unit=live.width/387,tx=live.x+187.5*unit,ty=live.y+79*unit;
      const goal=361*unit/printed.width;
      const frames=Array.from({length:61},(_,i)=>{
        const u=i/60,z=1+(zoom-1)*u;
        const f=Math.min(1,Math.max(0,(u-.32)/.44));
        const align=f*f*(3-2*f);
        const mx=((tx-dx*u)/z-px0)*align,my=((ty-dy*u)/z-py0)*align;
        const size=1+(goal/z-1)*align;
        return {offset:u,transform:`translateY(-50%) ${shift(mx,my)} scale(${size})`};
      });
      animate(posterMark,frames);
    }
    const fade=(a,b,invert=false)=>[
      {opacity:invert?1:0,offset:0},{opacity:invert?1:0,offset:a},
      {opacity:invert?0:1,offset:b},{opacity:invert?0:1,offset:1},
    ];
    animate(brand,fade(.76,.91));
    animate(scene,fade(.83,1,true));
    for(const text of scene.querySelectorAll('.billboard-poster p')) animate(text,fade(.03,.32,true));
    animate(cue,[{opacity:1},{opacity:0}],240);
    if (label) animate(label,[{opacity:1},{opacity:0}],240);
    for(const node of content) animate(node,fade(.81,.985));
    lead.finished.then(() => finish(true), () => {});
  }

  root.classList.add('billboard-morph');
  if (deepLink() || forcedColors.matches) {
    finish();
    window.dispatchEvent(new CustomEvent('lamha-billboard-ready'));
    return;
  }
  root.dataset.boardState = 'sign';
  if (window.scrollY) window.scrollTo({top:0,behavior:'instant'});
  measure();
  window.dispatchEvent(new CustomEvent('lamha-billboard-ready',{
    detail:{photo:portraitPhoto.matches?'./billboard-street-tall.webp':'./billboard-street-wide.webp'}
  }));

  cue.addEventListener('click', event => { event.preventDefault(); start(); });
  window.addEventListener('wheel', event => {
    if (!event.isTrusted || event.ctrlKey) return;
    if (event.deltaY > 0) start();
    if (held() && event.cancelable) event.preventDefault();
  }, {passive:false});
  window.addEventListener('touchstart', event => {
    touch = !opened && event.touches.length === 1 ? event.touches[0].clientY : null;
  }, {passive:true});
  window.addEventListener('touchmove', event => {
    if (!event.isTrusted || event.touches.length !== 1) return;
    if (touch !== null && touch - event.touches[0].clientY > 8) start();
    if (held() && event.cancelable) event.preventDefault();
  }, {passive:false});
  window.addEventListener('keydown', event => {
    if (!event.isTrusted || event.ctrlKey || event.metaKey || event.altKey || !['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' ','Spacebar'].includes(event.key)) return;
    if (held()) { event.preventDefault(); return; }
    if (opened || ['ArrowUp','PageUp','Home'].includes(event.key)) return;
    event.preventDefault();
    start();
  });
  document.addEventListener('click', event => {
    const link = event.target.closest?.('a[href^="#"]');
    if (!link || link === cue) return;
    if (held()) { event.preventDefault(); return; }
    if (!opened) finish();
  },true);
  window.addEventListener('hashchange', () => { if (!opened && deepLink()) finish(); });
  window.addEventListener('scroll', () => {
    if ((!opened || held()) && window.scrollY) window.scrollTo({top:0,behavior:'instant'});
  },{passive:true});
  window.addEventListener('resize', () => {
    if (opening || opened) return;
    measure();
  },{passive:true});
  window.addEventListener('pageshow', () => {
    if ((!opened || held()) && window.scrollY) window.scrollTo({top:0,behavior:'instant'});
  });
  reduce.addEventListener('change', () => { if (opening && reduce.matches) finish(true); });
  forcedColors.addEventListener('change', () => { if (forcedColors.matches) { finish(); releaseGreeting(); } });
  document.addEventListener('visibilitychange', greeting);
})();
