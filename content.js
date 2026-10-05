(() => {
  if (window.__autoscrollInstalled) return;
  window.__autoscrollInstalled = true;

  let state = null;

  function getMax(axis) {
    const doc = document.documentElement;
    if (axis === 'y') {
      return Math.max(doc.scrollHeight, document.body?.scrollHeight || 0) - window.innerHeight;
    }
    return Math.max(doc.scrollWidth, document.body?.scrollWidth || 0) - window.innerWidth;
  }

  function getCurrent(axis) {
    return axis === 'y' ? window.scrollY : window.scrollX;
  }

  function applyScroll(axis, value) {
    // 'instant' overrides any page-level `scroll-behavior: smooth`, which would
    // otherwise animate each step and make the observed position lag behind.
    if (axis === 'y') window.scrollTo({ top: value, behavior: 'instant' });
    else window.scrollTo({ left: value, behavior: 'instant' });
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

    const max = getMax(state.axis);
    if (max <= 0) {
      stop();
      return;
    }

    const observed = getCurrent(state.axis);
    if (Math.abs(observed - state.lastApplied) > 2) {
      state.position = observed;
    }

    let next = state.position + state.speed * dt * state.direction;

    let passCompleted = false;
    if (next >= max) {
      next = max;
      passCompleted = true;
      state.direction = -1;
    } else if (next <= 0) {
      next = 0;
      passCompleted = true;
      state.direction = 1;
    }

    state.position = next;
    state.lastApplied = next;
    applyScroll(state.axis, next);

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
    const max = getMax(cfg.axis);
    if (max <= 0) {
      return { ok: false, errorCode: 'errNotScrollable' };
    }
    const current = getCurrent(cfg.axis);
    const direction = current >= max ? -1 : 1;
    state = {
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

  window.addEventListener('wheel', () => { if (state) stop(); }, { passive: true, capture: true });
  window.addEventListener('touchstart', () => { if (state) stop(); }, { passive: true, capture: true });
  window.addEventListener('keydown', (e) => {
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
  }, { capture: true });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg?.type === 'start') {
      sendResponse(start(msg.config));
    } else if (msg?.type === 'stop') {
      stop();
      sendResponse({ ok: true });
    } else if (msg?.type === 'status') {
      sendResponse({ running: !!state });
    }
  });
})();
