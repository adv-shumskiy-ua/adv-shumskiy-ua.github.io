/* Continuous visible orbits; native clicks cover document touch, Enter and Space. */
(() => {
  'use strict';
  const trigger = document.querySelector('.hero-art-trigger');
  if (!trigger) return;
  const svg = trigger.querySelector('.hero-illustration');
  const papers = [...(svg?.querySelectorAll('.hero-paper-motion[data-document]') || [])];
  if (!svg || !papers.length) return;

  const configuredPlanes = [
    { selector: '.hero-plane-motion:not(.hero-plane-motion-secondary)', routeSelector: '#hero-flight-route', direction: 1, duration: 40000, initialPhase: 0.5 },
    { selector: '.hero-plane-motion-secondary', routeSelector: '#hero-flight-route-secondary', direction: -1, duration: 48000, initialPhase: 0.505 }
  ].map(config => {
    const node = svg.querySelector(config.selector);
    const route = svg.querySelector(config.routeSelector);
    if (!node || !route) return null;
    let length;
    try { length = route.getTotalLength(); } catch { return null; }
    if (!Number.isFinite(length) || length <= 0) return null;
    return { ...config, node, route, length, phase: config.initialPhase };
  });
  if (!configuredPlanes[0]) return;
  const planes = configuredPlanes.filter(Boolean);

  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const paperSet = new Set(papers);
  const pulsing = new Set();
  const releaseTimers = new Map();
  const timers = new Set();
  const order = ['drats-extract', 'court-decision', 'birth-certificate', 'criminal-record-extract'];
  const orderedPapers = [...papers].sort((a, b) => order.indexOf(a.dataset.document) - order.indexOf(b.dataset.document));
  let inView = isOnScreen();
  let running = false;
  let frame;
  let lastFrameTime;
  let hoveredPaper = null;
  let hoverBounds = null;
  let pointerPosition = null;

  function isOnScreen() {
    const rect = trigger.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0 && rect.bottom > 0 && rect.right > 0
      && rect.top < window.innerHeight && rect.left < window.innerWidth;
  }

  function canAnimate() {
    return inView && !document.hidden && !reducedMotion.matches;
  }

  function updateState() {
    trigger.dataset.motionState = reducedMotion.matches ? 'reduced'
      : document.hidden ? 'hidden' : !inView ? 'offscreen' : running ? 'running' : 'idle';
  }

  function positionPlane(plane) {
    const { route, length } = plane;
    const distance = Math.min(1, Math.max(0, plane.phase)) * length;
    const point = route.getPointAtLength(distance);
    const step = Math.min(1, length / 1000);
    const before = route.getPointAtLength((distance - step + length) % length);
    const after = route.getPointAtLength((distance + step) % length);
    const angle = Math.atan2(after.y - before.y, after.x - before.x) * 180 / Math.PI
      + (plane.direction < 0 ? 180 : 0);
    plane.node.setAttribute('transform', `translate(${point.x.toFixed(3)} ${point.y.toFixed(3)}) rotate(${angle.toFixed(3)})`);
  }

  function syncPapers() {
    const active = [];
    papers.forEach(paper => {
      const raised = paper === hoveredPaper || pulsing.has(paper);
      paper.classList.toggle('is-paper-raised', raised);
      if (raised) active.push(paper.dataset.document);
    });
    trigger.dataset.activeDocument = active.length > 1 ? 'all' : active[0] || '';
  }

  function later(callback, delay) {
    const timer = window.setTimeout(() => { timers.delete(timer); callback(); }, delay);
    timers.add(timer);
    return timer;
  }

  function pauseMotion() {
    if (frame !== undefined) window.cancelAnimationFrame(frame);
    frame = undefined;
    running = false;
    lastFrameTime = undefined;
    timers.forEach(timer => window.clearTimeout(timer));
    timers.clear();
    releaseTimers.clear();
    pulsing.clear();
    hoveredPaper = null;
    hoverBounds = null;
    pointerPosition = null;
    updateState();
    syncPapers();
    // Reduced motion conceals both planes; visibility pauses retain their phases.
    if (reducedMotion.matches) {
      planes.forEach(plane => {
        plane.phase = plane.initialPhase;
        positionPlane(plane);
      });
    }
  }

  function orbit(now) {
    frame = undefined;
    if (!canAnimate()) { pauseMotion(); return; }
    const elapsed = lastFrameTime === undefined ? 0 : Math.max(0, now - lastFrameTime);
    lastFrameTime = now;
    planes.forEach(plane => {
      const nextPhase = plane.phase + plane.direction * elapsed / plane.duration;
      plane.phase = ((nextPhase % 1) + 1) % 1;
      positionPlane(plane);
    });
    frame = window.requestAnimationFrame(orbit);
  }

  function startOrbit() {
    if (!canAnimate() || running) return;
    running = true;
    lastFrameTime = performance.now();
    updateState();
    frame = window.requestAnimationFrame(orbit);
  }

  function syncPlayback() {
    if (canAnimate()) startOrbit();
    else pauseMotion();
  }

  function pulsePaper(paper) {
    if (!canAnimate()) return;
    const previous = releaseTimers.get(paper);
    if (previous !== undefined) { window.clearTimeout(previous); timers.delete(previous); }
    pulsing.add(paper);
    syncPapers();
    releaseTimers.set(paper, later(() => {
      releaseTimers.delete(paper);
      pulsing.delete(paper);
      syncPapers();
    }, 700));
  }

  function paperFrom(target) {
    if (!(target instanceof Element)) return null;
    const paper = target.closest('.hero-paper-motion[data-document]');
    return paperSet.has(paper) ? paper : null;
  }

  function setHoveredPaper(paper) {
    if (paper === hoveredPaper) return;
    hoveredPaper = paper;
    hoverBounds = paper?.getBoundingClientRect() || null;
    syncPapers();
  }

  function isHoverPointer(event) {
    return event.pointerType === 'mouse' || event.pointerType === 'pen';
  }

  function pointerMoved(event) {
    return !pointerPosition || event.clientX !== pointerPosition.x || event.clientY !== pointerPosition.y;
  }

  function boundaryHover(paper, event) {
    // A rising paper must not oscillate when its edge moves past a stationary pointer.
    if (hoveredPaper && !pointerMoved(event) && hoverBounds
      && event.clientX >= hoverBounds.left && event.clientX <= hoverBounds.right
      && event.clientY >= hoverBounds.top && event.clientY <= hoverBounds.bottom) return;
    setHoveredPaper(paper);
  }

  trigger.addEventListener('pointerenter', event => {
    if (!isHoverPointer(event) || !canAnimate()) return;
    pointerPosition = { x: event.clientX, y: event.clientY };
    startOrbit();
  }, { passive: true });
  trigger.addEventListener('pointerover', event => {
    if (isHoverPointer(event) && canAnimate()) boundaryHover(paperFrom(event.target), event);
  }, { passive: true });
  trigger.addEventListener('pointerout', event => {
    if (isHoverPointer(event) && canAnimate()) boundaryHover(paperFrom(event.relatedTarget), event);
  }, { passive: true });
  trigger.addEventListener('pointermove', event => {
    if (!isHoverPointer(event) || !canAnimate()) return;
    if (pointerMoved(event)) setHoveredPaper(paperFrom(event.target));
    pointerPosition = { x: event.clientX, y: event.clientY };
  }, { passive: true });
  const clearHover = () => { pointerPosition = null; setHoveredPaper(null); };
  trigger.addEventListener('pointerleave', clearHover, { passive: true });
  trigger.addEventListener('pointercancel', clearHover, { passive: true });
  trigger.addEventListener('click', event => {
    if (!canAnimate() || event.defaultPrevented) return;
    startOrbit();
    const paper = event.detail === 0 ? null : paperFrom(event.target);
    if (paper) pulsePaper(paper);
    else orderedPapers.forEach((item, index) => later(() => pulsePaper(item), index * 110));
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      inView = entries[0].isIntersecting && entries[0].intersectionRatio > 0;
      syncPlayback();
    }, { threshold: [0, 0.01] });
    observer.observe(trigger);
  } else {
    const checkVisibility = () => {
      inView = isOnScreen();
      syncPlayback();
    };
    window.addEventListener('scroll', checkVisibility, { passive: true });
    window.addEventListener('resize', checkVisibility, { passive: true });
  }
  document.addEventListener('visibilitychange', () => {
    inView = isOnScreen();
    syncPlayback();
  });
  window.addEventListener('pagehide', pauseMotion);
  window.addEventListener('pageshow', () => {
    inView = isOnScreen();
    syncPlayback();
  });
  if (reducedMotion.addEventListener) reducedMotion.addEventListener('change', syncPlayback);
  else reducedMotion.addListener(syncPlayback);

  planes.forEach(positionPlane);
  syncPapers();
  updateState();
  syncPlayback();
})();
