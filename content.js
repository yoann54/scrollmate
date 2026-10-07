(() => {
  // Replace any previous instance instead of bailing out: after an extension
  // update the old one is orphaned (its runtime messaging no longer works).
  window.__autoscrollTeardown?.();

  let state = null;

  function getMax(axis) {
    // clientHeight/Width exclude scrollbars, unlike innerHeight/Width, so this
    // matches the real maximum scrollY/scrollX.
    const el = document.scrollingElement || document.documentElement;
    if (axis === 'y') return el.scrollHeight - el.clientHeight;
    return el.scrollWidth - el.clientWidth;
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
