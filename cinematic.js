(() => {
  'use strict';

  const stage = document.querySelector('#hero-stage');
  const art = document.querySelector('.hero-art');
  const opening = document.querySelector('#opening-scene');
  const motionButton = document.querySelector('#toggle-motion');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const finePointer = matchMedia('(hover: hover) and (pointer: fine)');
  const sessionKey = 'xuhuakang-wedding:opening:v1';
  let motionPaused = reducedMotion.matches;
  let openingTimer = 0;
  let openingState = 'closed';
  let previousOverflow = '';
  let focusAfterOpening = null;
  let resetHeroTimer = 0;

  function rememberOpening() {
    try { sessionStorage.setItem(sessionKey, 'seen'); } catch { /* Private browsing may disable storage. */ }
  }
  function openingWasSeen() {
    try { return sessionStorage.getItem(sessionKey) === 'seen'; } catch { return false; }
  }
  function revealHero() {
    clearTimeout(resetHeroTimer);
    document.body.classList.remove('is-entered');
    if (motionPaused) return;
    // Restart the entrance on explicit replay as well as on the first visit.
    void stage.offsetWidth;
    document.body.classList.add('is-entered');
    resetHeroTimer = setTimeout(() => document.body.classList.remove('is-entered'), 1900);
  }
  function closeOpening() {
    clearTimeout(openingTimer);
    if (openingState === 'closed') return;
    openingState = 'closed';
    if (opening.open) opening.close();
    opening.classList.remove('is-opening');
    document.body.style.overflow = previousOverflow;
    rememberOpening();
    const target = focusAfterOpening || document.querySelector('#hero-title');
    target?.focus({ preventScroll: true });
    focusAfterOpening = null;
  }
  function enterInvitation(immediate = false) {
    if (openingState === 'closed') return;
    if (immediate || motionPaused) {
      revealHero();
      closeOpening();
      return;
    }
    if (openingState === 'opening') return;
    openingState = 'opening';
    opening.classList.add('is-opening');
    revealHero();
    openingTimer = setTimeout(closeOpening, 1550);
  }
  function showOpening(replay = false, trigger = null) {
    if (!opening || opening.open || typeof opening.showModal !== 'function') return;
    focusAfterOpening = replay ? trigger || document.querySelector('#replay-opening') : null;
    previousOverflow = document.body.style.overflow;
    opening.classList.remove('is-opening');
    openingState = 'ready';
    if (replay) window.scrollTo({ top: 0, behavior: 'instant' });
    try {
      opening.showModal();
      document.body.style.overflow = 'hidden';
      document.querySelector('#open-invitation').focus({ preventScroll: true });
    } catch {
      openingState = 'closed';
      document.body.style.overflow = previousOverflow;
      revealHero();
    }
  }

  document.querySelector('#open-invitation')?.addEventListener('click', () => enterInvitation());
  document.querySelector('#skip-opening')?.addEventListener('click', () => enterInvitation(true));
  document.querySelectorAll('[data-replay-opening]').forEach(button => button.addEventListener('click', () => {
    const mobileNav = document.querySelector('#mobile-nav');
    if (mobileNav && !mobileNav.hidden) {
      mobileNav.hidden = true;
      const menu = document.querySelector('.menu-toggle');
      menu?.setAttribute('aria-expanded', 'false');
      menu?.setAttribute('aria-label', '展开导航');
      showOpening(true, menu);
    } else showOpening(true, button);
  }));
  opening?.addEventListener('cancel', event => { event.preventDefault(); enterInvitation(true); });
  opening?.addEventListener('close', () => {
    // Restore scrolling even if another native control closes the dialog.
    if (openingState !== 'closed') closeOpening();
  });

  const revealItems = [...document.querySelectorAll('.scroll-reveal')];
  let revealObserver;
  if ('IntersectionObserver' in window) {
    revealObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('is-visible');
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: '0px 0px -24px 0px' });
    revealItems.forEach(item => revealObserver.observe(item));
    if (!motionPaused) document.documentElement.classList.add('motion-ready');
  }

  // Gold motes use one prepainted sprite; no image downloads or animation library.
  const canvas = document.querySelector('#love-particles');
  const context = canvas?.getContext('2d');
  const sprite = document.createElement('canvas');
  sprite.width = sprite.height = 40;
  const spriteContext = sprite.getContext('2d');
  if (spriteContext) {
    const glow = spriteContext.createRadialGradient(20, 20, 0, 20, 20, 20);
    glow.addColorStop(0, 'rgba(255,240,198,1)');
    glow.addColorStop(0.14, 'rgba(247,221,164,.9)');
    glow.addColorStop(0.4, 'rgba(219,169,102,.27)');
    glow.addColorStop(1, 'rgba(219,169,102,0)');
    spriteContext.fillStyle = glow;
    spriteContext.fillRect(0, 0, 40, 40);
  }
  let width = 0;
  let height = 0;
  let particles = [];
  let frame = 0;
  let lastTime = 0;
  let heroVisible = true;
  let elapsed = 0;
  let pointerFrame = 0;
  let pointerPosition = null;
  let ribbonVisible = false;
  const ribbon = document.querySelector('.love-ribbon-track');

  function paintParticles(delta = 0) {
    if (!context || !width || !height) return;
    context.clearRect(0, 0, width, height);
    elapsed += delta;
    particles.forEach(particle => {
      if (delta) {
        particle.y -= particle.speed * delta;
        particle.x += Math.sin(elapsed * 0.0003 + particle.phase) * delta * 0.003;
        if (particle.y < -12) { particle.y = height + 12; particle.x = Math.random() * width; }
      }
      const twinkle = 0.55 + 0.45 * Math.sin(elapsed * particle.flicker + particle.phase);
      context.globalAlpha = particle.opacity * twinkle;
      const size = particle.radius * 11;
      context.drawImage(sprite, particle.x - size / 2, particle.y - size / 2, size, size);
      if (particle.star && twinkle > 0.85) {
        const length = particle.radius * 3.8;
        context.strokeStyle = '#f4dcad';
        context.lineWidth = 0.55;
        context.beginPath();
        context.moveTo(particle.x - length, particle.y);
        context.lineTo(particle.x + length, particle.y);
        context.moveTo(particle.x, particle.y - length);
        context.lineTo(particle.x, particle.y + length);
        context.stroke();
      }
    });
    context.globalAlpha = 1;
  }
  function shouldAnimate() {
    return context && heroVisible && !document.hidden && !motionPaused;
  }
  function tick(time) {
    frame = 0;
    if (!shouldAnimate()) { lastTime = 0; return; }
    const delta = lastTime ? Math.min(time - lastTime, 48) : 16;
    lastTime = time;
    paintParticles(delta);
    frame = requestAnimationFrame(tick);
  }
  function syncAnimation() {
    if (shouldAnimate() && !frame) frame = requestAnimationFrame(tick);
    if (!shouldAnimate() && frame) {
      cancelAnimationFrame(frame);
      frame = 0;
      lastTime = 0;
    }
    if (ribbon) ribbon.style.animationPlayState = !motionPaused && ribbonVisible && !document.hidden ? 'running' : 'paused';
  }
  function resizeCanvas() {
    if (!canvas || !context || !stage) return;
    width = stage.clientWidth;
    height = stage.clientHeight;
    const dpr = Math.min(devicePixelRatio || 1, width < 700 ? 1.5 : 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    context.setTransform(dpr, 0, 0, dpr, 0, 0);
    const count = width < 700 ? 32 : 76;
    particles = Array.from({ length: count }, (_, index) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: 0.45 + Math.random() * 1.15,
      speed: 0.009 + Math.random() * 0.019,
      opacity: 0.25 + Math.random() * 0.6,
      phase: Math.random() * Math.PI * 2,
      flicker: 0.0005 + Math.random() * 0.001,
      star: index % 14 === 0,
    }));
    paintParticles();
    syncAnimation();
  }
  if (stage && 'ResizeObserver' in window) new ResizeObserver(resizeCanvas).observe(stage);
  else window.addEventListener('resize', resizeCanvas, { passive: true });
  if ('IntersectionObserver' in window) {
    const visibilityObserver = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.target === stage) heroVisible = entry.isIntersecting;
        else ribbonVisible = entry.isIntersecting;
      });
      syncAnimation();
    });
    if (stage) visibilityObserver.observe(stage);
    const ribbonContainer = document.querySelector('.love-ribbon');
    if (ribbonContainer) visibilityObserver.observe(ribbonContainer);
  } else ribbonVisible = true;
  document.addEventListener('visibilitychange', syncAnimation);
  window.addEventListener('pagehide', () => {
    cancelAnimationFrame(frame);
    cancelAnimationFrame(pointerFrame);
    frame = pointerFrame = 0;
    lastTime = 0;
  });
  window.addEventListener('pageshow', syncAnimation);

  function resetPointer() {
    cancelAnimationFrame(pointerFrame);
    pointerFrame = 0;
    pointerPosition = null;
    stage?.style.removeProperty('--light-x');
    stage?.style.removeProperty('--light-y');
    art?.style.removeProperty('--tilt-x');
    art?.style.removeProperty('--tilt-y');
  }
  stage?.addEventListener('pointermove', event => {
    if (motionPaused || !finePointer.matches || event.pointerType === 'touch') return;
    const box = stage.getBoundingClientRect();
    pointerPosition = { x: (event.clientX - box.left) / box.width, y: (event.clientY - box.top) / box.height };
    if (pointerFrame) return;
    pointerFrame = requestAnimationFrame(() => {
      pointerFrame = 0;
      if (!pointerPosition) return;
      const { x, y } = pointerPosition;
      stage.style.setProperty('--light-x', `${(x * 100).toFixed(1)}%`);
      stage.style.setProperty('--light-y', `${(y * 100).toFixed(1)}%`);
      art?.style.setProperty('--tilt-x', `${(2 + (0.5 - y) * 5).toFixed(2)}deg`);
      art?.style.setProperty('--tilt-y', `${(-5 + (x - 0.5) * 8).toFixed(2)}deg`);
    });
  }, { passive: true });
  stage?.addEventListener('pointerleave', resetPointer);

  function setMotion(paused) {
    motionPaused = paused;
    document.body.classList.toggle('motion-paused', paused);
    motionButton?.setAttribute('aria-pressed', String(paused));
    if (motionButton) {
      motionButton.querySelector('span').textContent = paused ? '动态已暂停' : '动态已开启';
      motionButton.setAttribute('aria-label', paused ? '开启动画效果' : '暂停动画效果');
    }
    if (paused) {
      resetPointer();
      revealItems.forEach(item => item.classList.add('is-visible'));
      if (openingState === 'opening') closeOpening();
    }
    syncAnimation();
  }
  motionButton?.addEventListener('click', () => setMotion(!motionPaused));
  reducedMotion.addEventListener('change', event => {
    setMotion(event.matches);
    if (event.matches && openingState !== 'closed') enterInvitation(true);
  });
  setMotion(motionPaused);
  resizeCanvas();
  if (!openingWasSeen() && !reducedMotion.matches) showOpening();
  else revealHero();
})();
