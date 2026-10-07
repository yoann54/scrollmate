(() => {
  // Replace any previous instance instead of bailing out: after an extension
  // update the old one is orphaned (its runtime messaging no longer works).
  window.__autoscrollTeardown?.();

  let state = null;

  const SCROLLABLE_OVERFLOW = new Set(['auto', 'scroll', 'overlay']);

  function overflowProp(axis) {
    return axis === 'y' ? 'overflowY' : 'overflowX';
  }

  // `target` is null for the window, otherwise the scrollable element.
  function getMax(target, axis) {
    // clientHeight/Width exclude scrollbars, unlike innerHeight/Width, so this
    // matches the real maximum scroll position.
    const el = target || document.scrollingElement || document.documentElement;
    if (axis === 'y') return el.scrollHeight - el.clientHeight;
    return el.scrollWidth - el.clientWidth;
  }

  function getCurrent(target, axis) {
    if (target) return axis === 'y' ? target.scrollTop : target.scrollLeft;
    return axis === 'y' ? window.scrollY : window.scrollX;
  }

  function applyScroll(target, axis, value) {
    // 'instant' overrides any page-level `scroll-behavior: smooth`, which would
    // otherwise animate each step and make the observed position lag behind.
    const scroller = target || window;
    if (axis === 'y') scroller.scrollTo({ top: value, behavior: 'instant' });
    else scroller.scrollTo({ left: value, behavior: 'instant' });
  }

  function isWindowScrollable(axis) {
    if (getMax(null, axis) <= 0) return false;
    // The viewport takes its overflow from <html>, or from <body> when <html>
    // leaves it `visible`. Apps that scroll an inner element set it to hidden.
    const prop = overflowProp(axis);
    let overflow = getComputedStyle(document.documentElement)[prop];
    if (overflow === 'visible' && document.body) overflow = getComputedStyle(document.body)[prop];
    return overflow !== 'hidden' && overflow !== 'clip';
  }

  function isScrollableElement(el, axis) {
    if (el === document.documentElement || el === document.body) return false;
    if (!SCROLLABLE_OVERFLOW.has(getComputedStyle(el)[overflowProp(axis)])) return false;
    return getMax(el, axis) > 1;
  }

  function parentOf(el) {
    // Cross shadow DOM boundaries so scrollers inside web components are found.
    return el.parentElement || el.getRootNode()?.host || null;
  }

  function visibleArea(el) {
    const r = el.getBoundingClientRect();
    const w = Math.min(r.right, window.innerWidth) - Math.max(r.left, 0);
    const h = Math.min(r.bottom, window.innerHeight) - Math.max(r.top, 0);
    return w > 0 && h > 0 ? w * h : 0;
  }

  // Returns null for the window, an element, or undefined if nothing scrolls.
  function findScrollTarget(axis) {
    if (isWindowScrollable(axis)) return null;

    // Prefer the scroller under the middle of the viewport (e.g. Gmail's list).
    let el = document.elementFromPoint(window.innerWidth / 2, window.innerHeight / 2);
    for (; el; el = parentOf(el)) {
      if (isScrollableElement(el, axis)) return el;
    }

    // Otherwise take the largest visible scroller on the page.
    let best;
    let bestArea = 0;
    for (const candidate of document.querySelectorAll('*')) {
      if (!isScrollableElement(candidate, axis)) continue;
      const area = visibleArea(candidate);
      if (area > bestArea) {
        best = candidate;
        bestArea = area;
      }
    }
    return best;
  }

  function stop() {
    if (state?.rafId) cancelAnimationFrame(state.rafId);
    state = null;
  }

  function step(ts) {
    if (!state) return;
    if (state.lastTs == null) state.lastTs = ts;
    // rAF is paused in background tabs: cap dt so returning to the tab
    // doesn't jump straight to the end of the page.
    const dt = Math.min((ts - state.lastTs) / 1000, 0.1);
    state.lastTs = ts;

    // The scroller can be removed by the page (e.g. SPA navigation).
    if (state.target && !state.target.isConnected) {
      stop();
      return;
    }

    const max = getMax(state.target, state.axis);
    if (max <= 0) {
      stop();
      return;
    }

    const observed = getCurrent(state.target, state.axis);
    if (Math.abs(observed - state.lastApplied) > 2) {
      state.position = observed;
    }

    let next = state.position + state.speed * dt * state.direction;

    let passCompleted = false;
    // Only end a pass when moving towards that edge: on the first frame dt is 0,
    // so starting at the top (or bottom) must not count as a completed pass.
    if (state.direction > 0 && next >= max) {
      next = max;
      passCompleted = true;
      state.direction = -1;
    } else if (state.direction < 0 && next <= 0) {
      next = 0;
      passCompleted = true;
      state.direction = 1;
    }

    state.position = next;
    state.lastApplied = next;
    applyScroll(state.target, state.axis, next);

    if (passCompleted) {
      state.passesDone += 1;
      if (!state.infinite && state.passesDone >= state.passesTarget) {
        stop();
        return;
      }
    }

    state.rafId = requestAnimationFrame(step);
  }

  function start(cfg) {
    stop();
    const target = findScrollTarget(cfg.axis);
    if (target === undefined) {
      return { ok: false, errorCode: 'errNotScrollable' };
    }
    const max = getMax(target, cfg.axis);
    const current = getCurrent(target, cfg.axis);
    const direction = current >= max ? -1 : 1;
    state = {
      target,
      axis: cfg.axis,
      speed: cfg.speed,
      passesTarget: cfg.passes,
      infinite: !!cfg.infinite,
      passesDone: 0,
      direction,
      position: current,
      lastApplied: current,
      lastTs: null,
      rafId: null,
    };
    state.rafId = requestAnimationFrame(step);
    return { ok: true };
  }

  const SCROLL_KEYS = new Set([
    'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight',
    'PageUp', 'PageDown', 'Home', 'End', ' ', 'Spacebar',
  ]);

  const onUserScroll = () => { if (state) stop(); };
  const onKeyDown = (e) => {
    if (!state) return;
    const target = e.target;
    const isEditable = target && (
      target.tagName === 'INPUT' ||
      target.tagName === 'TEXTAREA' ||
      target.tagName === 'SELECT' ||
      target.isContentEditable
    );
    if (isEditable) return;
    if (SCROLL_KEYS.has(e.key)) stop();
  };

  const onMessage = (msg, _sender, sendResponse) => {
    if (msg?.type === 'start') {
      sendResponse(start(msg.config));
    } else if (msg?.type === 'stop') {
      stop();
      sendResponse({ ok: true });
    } else if (msg?.type === 'status') {
      sendResponse({ running: !!state });
    }
  };

  window.addEventListener('wheel', onUserScroll, { passive: true, capture: true });
  window.addEventListener('touchstart', onUserScroll, { passive: true, capture: true });
  window.addEventListener('keydown', onKeyDown, { capture: true });
  chrome.runtime.onMessage.addListener(onMessage);

  window.__autoscrollTeardown = () => {
    stop();
    window.removeEventListener('wheel', onUserScroll, { capture: true });
    window.removeEventListener('touchstart', onUserScroll, { capture: true });
    window.removeEventListener('keydown', onKeyDown, { capture: true });
    try { chrome.runtime.onMessage.removeListener(onMessage); } catch {}
  };
})();
