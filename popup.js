const speedInput = document.getElementById('speed');
const passesInput = document.getElementById('passes');
const infiniteInput = document.getElementById('infinite');
const startBtn = document.getElementById('start');
const stopBtn = document.getElementById('stop');
const statusEl = document.getElementById('status');

const STORAGE_KEY = 'autoscroll_settings';

function t(key) {
  return chrome.i18n.getMessage(key) || key;
}

function applyTranslations() {
  document.querySelectorAll('[data-i18n]').forEach(el => {
    const msg = chrome.i18n.getMessage(el.dataset.i18n);
    if (msg) el.textContent = msg;
  });
  document.documentElement.lang = chrome.i18n.getUILanguage().split('-')[0];
}

function setStatus(text, isError = false) {
  statusEl.textContent = text;
  statusEl.classList.toggle('error', isError);
}

function getAxis() {
  return document.querySelector('input[name="axis"]:checked').value;
}

function syncInfiniteUI() {
  passesInput.disabled = infiniteInput.checked;
}

infiniteInput.addEventListener('change', syncInfiniteUI);

async function loadSettings() {
  const data = await chrome.storage.local.get(STORAGE_KEY);
  const s = data[STORAGE_KEY];
  if (!s) return;
  if (s.speed) speedInput.value = s.speed;
  if (s.passes) passesInput.value = s.passes;
  if (s.axis) {
    const radio = document.querySelector(`input[name="axis"][value="${s.axis}"]`);
    if (radio) radio.checked = true;
  }
  if (typeof s.infinite === 'boolean') infiniteInput.checked = s.infinite;
  syncInfiniteUI();
}

function readSettings() {
  return {
    speed: parseInt(speedInput.value, 10),
    passes: parseInt(passesInput.value, 10),
    axis: getAxis(),
    infinite: infiniteInput.checked,
  };
}

async function saveSettings(settings) {
  await chrome.storage.local.set({ [STORAGE_KEY]: settings });
}

async function getActiveTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  return tab;
}

async function injectContentScript(tabId) {
  await chrome.scripting.executeScript({
    target: { tabId },
    files: ['content.js'],
  });
}

async function sendMessage(tabId, message) {
  try {
    return await chrome.tabs.sendMessage(tabId, message);
  } catch (e) {
    return { ok: false, error: e.message };
  }
}

startBtn.addEventListener('click', async () => {
  setStatus('');
  const settings = readSettings();
  const maxSpeed = parseInt(speedInput.max, 10);
  if (!(settings.speed >= 1 && settings.speed <= maxSpeed)) return setStatus(t('errSpeed'), true);
  if (!settings.infinite && !(settings.passes >= 1)) {
    return setStatus(t('errPasses'), true);
  }
  await saveSettings(settings);

  const tab = await getActiveTab();
  if (!tab?.id) return setStatus(t('errNoTab'), true);

  try {
    await injectContentScript(tab.id);
  } catch (e) {
    return setStatus(t('errInject'), true);
  }

  const res = await sendMessage(tab.id, {
    type: 'start',
    config: {
      axis: settings.axis,
      speed: settings.speed,
      passes: settings.passes,
      infinite: settings.infinite,
    },
  });

  if (res?.ok) {
    setStatus(t('statusStarted'));
  } else {
    const errKey = res?.errorCode;
    setStatus(errKey ? t(errKey) : t('errStart'), true);
  }
});

stopBtn.addEventListener('click', async () => {
  const tab = await getActiveTab();
  if (!tab?.id) return;
  const res = await sendMessage(tab.id, { type: 'stop' });
  setStatus(res?.ok ? t('statusStopped') : '');
});

async function syncRunningState() {
  const tab = await getActiveTab();
  if (!tab?.id) return;
  // Fails silently when the content script was never injected in this tab.
  const res = await sendMessage(tab.id, { type: 'status' });
  if (res?.running) setStatus(t('statusStarted'));
}

applyTranslations();
loadSettings();
syncRunningState();
