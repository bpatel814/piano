import { emit } from './events.mjs?v=40b2fc9';
import { applyVolume, selectTone, silencePiano, sound } from './audio.mjs?v=40b2fc9';
import { pinStage, syncAutoSwitch, syncChildCuesForPanel, updateParentNote } from './ladder.mjs?v=40b2fc9';
import { leaveOrPicker, reset, save } from './main.mjs?v=40b2fc9';
import { cancelCandleCues } from './party.mjs?v=40b2fc9';
import { openPicker } from './picker.mjs?v=40b2fc9';
import { renderJar, showStickers } from './rewards.mjs?v=40b2fc9';
import { clearStarSinging, settleStarLights } from './stars.mjs?v=40b2fc9';
import { game, todayKey } from './state.mjs?v=40b2fc9';
import { appleTouch, homeScreenRoute, installedApp, showHomeScreenSteps } from './home_screen.mjs?v=40b2fc9';
import { doorSound, paintWayBack, setWayTo } from './way_back.mjs?v=40b2fc9';

// Keep the child surface out of pointer and keyboard navigation during a grown-up visit.
const pausedControls = new Set();
let tonePreviewTimers = [];

function cancelTonePreview() {
  tonePreviewTimers.forEach(clearTimeout);
  tonePreviewTimers = [];
}

function setBackgroundPaused(settings) {
  if (settings.open) {
    // Rooms and hill invitations can also be mounted directly on the body.
    for (let panel = settings.parentElement; panel !== document.body; panel = panel.parentElement) {
      for (const sibling of panel.parentElement.children) {
        if (sibling === panel || sibling.inert) continue;
        sibling.inert = true;
        pausedControls.add(sibling);
      }
    }
    return;
  }
  for (const element of pausedControls) element.inert = false;
  pausedControls.clear();
}

function canPreviewSound() {
  const status = document.querySelector('#sound-preview-status');
  const message = game.muted
    ? 'Sound is muted. Close Grown-ups and tap Muted to turn sound on and hear previews.'
    : '';
  if (status.textContent !== message) status.textContent = message;
  return !game.muted;
}

function openStageSettings() {
  document.querySelector('#instrument-settings').open = false;
  cancelCandleCues();
  settleStarLights();
  if (game.playback.length || document.querySelector('#bedtime-room')) silencePiano();
  clearStarSinging();
  const settings = document.querySelector('#settings');
  lockPanel();
  newGate();
  document.querySelector('#songbook-status').textContent = '';
  settings.open = true;
  syncChildCuesForPanel();
  document.querySelector('#gate-question').focus({ preventScroll: true });
  setBackgroundPaused(settings);
  document.querySelector('#stages').classList.remove('has-news');
  document.querySelector('#stages').setAttribute('aria-expanded', 'true');
  settings.scrollIntoView?.({
    behavior: window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
    block: 'center',
  });
}

function closeStageSettings(restoreFocus = true) {
  const settings = document.querySelector('#settings');
  cancelTonePreview();
  if (game.songbookPlaying) silencePiano();
  settings.open = false;
  setBackgroundPaused(settings);
  syncChildCuesForPanel();
  if (restoreFocus) document.querySelector('#stages').focus({ preventScroll: true });
}

// P09: Home and the grown-up gear need a deliberate press-and-hold with a filling ring, so a random tap never leaves the song.
const HOLD_MS = 1000;

const pointersDown = new Set();

// Rooms close with a plain tap on the same house, so a short tap here plays the ring once (fill a little, drain)
// to show the house wants a longer press. The hold itself is unchanged.
const HINT_MS = 1100;

function holdToActivate(el, action, { hint = false } = {}) {
  let start = 0,
    frame = 0,
    hintFrame = 0,
    reached = 0,
    pointer = null;
  const stop = () => {
    cancelAnimationFrame(frame);
    pointer = null;
    el.classList.remove('holding');
    el.style.setProperty('--hold', '0');
  };
  const endHint = () => {
    cancelAnimationFrame(hintFrame);
    el.classList.remove('hold-hint');
  };
  function showHint(from) {
    endHint();
    const peak = Math.max(from, 0.35),
      t0 = performance.now();
    el.classList.add('holding', 'hold-hint');
    const step = (now) => {
      if (pointer !== null) return endHint();
      const t = Math.min(1, (now - t0) / HINT_MS);
      const v = t < 0.3 ? from + (peak - from) * (t / 0.3) : t < 0.55 ? peak : peak * (1 - (t - 0.55) / 0.45);
      el.style.setProperty('--hold', v.toFixed(3));
      if (t < 1) hintFrame = requestAnimationFrame(step);
      else {
        endHint();
        el.classList.remove('holding');
        el.style.setProperty('--hold', '0');
      }
    };
    hintFrame = requestAnimationFrame(step);
  }
  el.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    endHint();
    if (pointersDown.size > 1) return;
    pointer = e.pointerId;
    start = performance.now();
    reached = 0;
    el.classList.add('holding');
    const tick = (now) => {
      if (pointer === null) return;
      if (pointersDown.size > 1) {
        stop();
        return;
      }
      const p = Math.min(1, (now - start) / HOLD_MS);
      reached = p;
      el.style.setProperty('--hold', p.toFixed(3));
      if (p >= 1) {
        stop();
        action();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach((type) =>
    el.addEventListener(type, (e) => {
      if (e.pointerId !== pointer) return;
      stop();
      if (hint && type === 'pointerup' && reached < 1 && pointersDown.size <= 1) showHint(reached);
    }),
  );
  el.addEventListener('click', (e) => {
    e.preventDefault();
    if (e.detail === 0) action();
  });
  el.addEventListener('contextmenu', (e) => e.preventDefault());
}

const home = document.querySelector('.topbar a');

// Item 8: the grown-up panel. Hold the gear 1 s, answer a sum that changes every time on a number pad (no phone keyboard),
// then one screen of settings. Closing it locks it again.
const panelEls = () => [
  document.querySelector('#learning-stage'),
  document.querySelector('#sound'),
  document.querySelector('#choose-birthday'),
  document.querySelector('#auto-move'),
  ...document.querySelectorAll('#stage-pictures button'),
];

let gateSum = 0;

function newGate() {
  const a = 1 + Math.floor(Math.random() * 4),
    b = 1 + Math.floor(Math.random() * 4);
  gateSum = a + b;
  document.querySelector('#gate-view').classList.remove('nope');
  document.querySelector('#gate-question').textContent = `Grown-up check: what is ${a} + ${b}?`;
  document.querySelector('#gate-answer').textContent = ' ';
}

function lockPanel() {
  cancelTonePreview();
  document.querySelector('#sound-preview-status').textContent = '';
  disarmReset();
  document.querySelector('#gate-view').hidden = false;
  document.querySelector('#settings-view').hidden = true;
  panelEls().forEach((el) => {
    if (el) el.disabled = true;
  });
}

function unlockPanel() {
  document.querySelector('#gate-view').hidden = true;
  document.querySelector('#settings-view').hidden = false;
  document.dispatchEvent(new Event('piano:coachopen'));
  panelEls().forEach((el) => {
    if (el) el.disabled = false;
  });
  syncPanel();
  updateParentNote();
  document.querySelector('#settings').scrollTop = 0;
  document.querySelector('#coach-summary').focus({ preventScroll: true });
}

const RESET_CONFIRM_MS = 4000;
let resetConfirmation = null;

function disarmReset({ keepWarning = false } = {}) {
  resetConfirmation = null;
  const button = document.querySelector('#reset-progress');
  if (button) button.textContent = 'Reset progress';
  const feedback = document.querySelector('#reset-status');
  if (feedback && !keepWarning) feedback.textContent = '';
}

function syncPanel() {
  const tone = document.querySelector('#sound').value,
    who = document.querySelector('#who').value;
  document
    .querySelectorAll('#sound-choices button')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.tone === tone)));
  document
    .querySelectorAll('#who-choices button')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.who === who)));
  document
    .querySelectorAll('#party-ticks button')
    .forEach((b) => b.setAttribute('aria-pressed', String(!game.away.includes(b.dataset.who))));
  document
    .querySelectorAll('#theme-row button')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.themeChoice === game.panelTheme)));
  document.querySelector('#volume').value = String(Math.round(game.volume * 100));
  document.querySelector('#settings').dataset.theme = game.panelTheme;
  syncAutoSwitch();
  updateStagePictures();
}

function stagePictures() {
  return document.querySelector('#stage-pictures');
}

function updateStagePictures() {
  Array.from(stagePictures().children).forEach((b) =>
    b.setAttribute('aria-pressed', String(b.dataset.stage === document.querySelector('#learning-stage').value)),
  );
}

function requestImmersive() {
  // iPad and iPhone: Safari's full screen brings its "typing while in full screen" alert (js/home_screen.mjs).
  if (appleTouch()) return;
  game.fullscreenPreference = true;
  save();
  const message = document.querySelector('#fullscreen-status');
  if (document.fullscreenElement || document.webkitFullscreenElement) {
    message.textContent = 'Fullscreen is on.';
    return;
  }
  try {
    const request =
      document.documentElement?.requestFullscreen || document.documentElement?.webkitRequestFullscreen;
    if (typeof request !== 'function') {
      message.textContent = 'Fullscreen is not supported in this browser.';
      return;
    }
    message.textContent = 'Requesting fullscreen…';
    const pending = request.call(document.documentElement);
    pending
      ?.then?.(() => {
        message.textContent =
          document.fullscreenElement || document.webkitFullscreenElement
            ? 'Fullscreen is on.'
            : 'Fullscreen could not be confirmed.';
      })
      ?.catch?.(() => {
        message.textContent = 'Fullscreen was not allowed. You can try again here.';
      });
  } catch (error) {
    message.textContent = 'Fullscreen was not allowed. You can try again here.';
  }
}

// Balk, Nov 20: a fullscreen button beside the gear, straight off the main screen. One tap goes in, one tap comes out.
// Shown only where the page can really go fullscreen: not iPhone Safari (no element fullscreen), not an installed app.
const fullscreenButton = document.querySelector('#fullscreen');

function fullscreenOn() {
  return !!(document.fullscreenElement || document.webkitFullscreenElement);
}

function canFullscreen() {
  const el = document.documentElement,
    app =
      window.matchMedia?.('(display-mode: fullscreen), (display-mode: standalone)')?.matches ||
      navigator.standalone === true;
  return (
    !app &&
    !appleTouch() &&
    !!(document.fullscreenEnabled || document.webkitFullscreenEnabled) &&
    typeof (el?.requestFullscreen || el?.webkitRequestFullscreen) === 'function'
  );
}

// On an iPad or iPhone in Safari the same button stays, but holding it opens the Home Screen steps for grown-ups.
function syncFullscreenButton() {
  const on = fullscreenOn(), route = homeScreenRoute();
  fullscreenButton.hidden = !on && !canFullscreen() && !route;
  fullscreenButton.setAttribute('aria-pressed', String(on));
  fullscreenButton.setAttribute('aria-label', on ? 'Leave fullscreen'
    : route ? 'Full screen (press and hold): Home Screen steps for grown-ups' : 'Fullscreen');
}

function answerGate(digit) {
  const gate = document.querySelector('#gate-view');
  if (!document.querySelector('#settings').open || gate.hidden) return;
  const answer = document.querySelector('#gate-answer');
  if (digit === 'back') {
    answer.textContent = '\u00a0';
    gate.classList.remove('nope');
    return;
  }
  if (Number(digit) === gateSum) {
    unlockPanel();
    return;
  }
  answer.textContent = 'Try again.';
  gate.classList.remove('nope');
  void gate.offsetWidth;
  gate.classList.add('nope');
}

function initPanel() {
  document.querySelector('#choose-birthday').onclick = () => {
    if (document.querySelector('#choose-birthday').disabled) return;
    openPicker();
  };

  ['pointerdown'].forEach((t) => document.addEventListener(t, (e) => pointersDown.add(e.pointerId), true));

  ['pointerup', 'pointercancel'].forEach((t) =>
    document.addEventListener(t, (e) => pointersDown.delete(e.pointerId), true),
  );

  window.addEventListener('blur', () => pointersDown.clear());

  holdToActivate(home, () => { doorSound(); leaveOrPicker(); }, { hint: true });

  home.setAttribute('aria-label', 'Home (press and hold): back to choosing, then hold again for the Valley');

  // Home is the Valley's doorway (js/way_back.mjs): through it, the song hill during a song, the valley from the hill.
  const homeWay = () => (document.body.matches('.choosing:not(.selecting)') ? 'valley' : 'hill');
  paintWayBack(home, homeWay());
  new MutationObserver(() => setWayTo(home, homeWay())).observe(document.body, { attributes: true, attributeFilter: ['class'] });

  holdToActivate(document.querySelector('#stages'), openStageSettings);

  document.querySelector('#stages').setAttribute('aria-label', 'Grown-up settings (press and hold)');

  const settings = document.querySelector('#settings');
  // Narrow portrait hides the game and makes the browser drop panel focus.
  // Remember the last focused control; return only if nothing else has focus.
  const phonePortrait = window.matchMedia('(orientation: portrait) and (max-width: 560px)');
  let lastPanelFocus = null;
  settings.addEventListener('focusin', (event) => {
    if (settings.open) lastPanelFocus = event.target;
  });
  phonePortrait.addEventListener('change', () => {
    if (phonePortrait.matches || !settings.open) return;
    requestAnimationFrame(() => {
      if (phonePortrait.matches || !settings.open || document.activeElement !== document.body) return;
      if (lastPanelFocus?.getClientRects().length && !lastPanelFocus.disabled) {
        lastPanelFocus.focus({ preventScroll: true });
      }
    });
  });
  document.querySelector('#gate-pad').addEventListener('click', (e) => {
    const digit = e.target.closest('button')?.dataset.digit;
    if (digit) answerGate(digit);
  });

  document.querySelector('#panel-close').onclick = closeStageSettings;

  document.addEventListener('keydown', (e) => {
    if (!settings.open) return;
    if (e.key === 'Escape') {
      closeStageSettings();
      return;
    }
    if (document.querySelector('#gate-view').hidden || !settings.contains(e.target)) return;
    if (e.repeat || e.isComposing || e.altKey || e.ctrlKey || e.metaKey || !/^[0-9]$/.test(e.key)) return;
    e.preventDefault();
    answerGate(e.key);
  });

  document.querySelector('#settings').addEventListener('toggle', (e) => {
    document.querySelector('#stages').setAttribute('aria-expanded', String(e.currentTarget.open));
    if (!e.currentTarget.open) {
      if (game.songbookPlaying) silencePiano();
      lockPanel();
    }
    setBackgroundPaused(e.currentTarget);
    syncChildCuesForPanel();
  });

  document.querySelector('#sound-choices').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-tone]');
    if (!b) return;
    selectTone(b.dataset.tone);
    syncPanel();
    cancelTonePreview();
    if (!canPreviewSound()) return;
    const preview = (note, harmony = false) => {
      if (document.querySelector('#settings').open && !document.querySelector('#settings-view').hidden) {
        sound(note, harmony);
      }
    };
    preview('G4');
    tonePreviewTimers = [
      setTimeout(() => preview('B4'), 180),
      setTimeout(() => preview('D5', true), 360),
    ];
  });

  document.querySelector('#volume').addEventListener('input', (e) => {
    game.volume = Math.min(1, Math.max(0.2, Number(e.currentTarget.value) / 100));
    applyVolume();
    save();
  });

  document.querySelector('#volume').addEventListener('change', () => {
    if (canPreviewSound()) sound('C5');
  });

  document.querySelector('#theme-row').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-theme-choice]');
    if (!b) return;
    game.panelTheme = b.dataset.themeChoice;
    save();
    syncPanel();
  });

  document.querySelector('#reset-progress').onclick = () => {
    if (!document.querySelector('#settings').open || document.querySelector('#settings-view').hidden) return;
    const now = performance.now();
    if (!resetConfirmation || now >= resetConfirmation.expiresAt) {
      const attempt = { expiresAt: now + RESET_CONFIRM_MS };
      resetConfirmation = attempt;
      document.querySelector('#reset-progress').textContent = 'Tap again to reset';
      document.querySelector('#reset-status').textContent =
        'Starts the song over and clears fireflies, stickers, saved replays in the Songbook and today’s plays. Also clears gold lines, play days, and Then and Now recordings. Keeps your birthday choice, birthdays, sound and By Heart date.' +
        (document.querySelector('.ks-book') ? ' Your kept concerts stay on the shelf.' : '');
      setTimeout(() => {
        if (resetConfirmation === attempt) disarmReset({ keepWarning: true });
      }, RESET_CONFIRM_MS);
      return;
    }
    disarmReset();
    game.incentive = { hits: 0, taps: 0, fireflies: 0, lineHits: 0, lineTaps: 0, invite: false };
    game.completedStages = [];
    for (const k of Object.keys(game.performances)) delete game.performances[k];
    game.songHits = [];
    game.nextStage = null;
    game.autoMove = true;
    game.playedToday = { date: todayKey(), who: [] };
    emit('reset');
    document.querySelector('#learning-stage').value = '1';
    renderJar();
    reset();
    showStickers();
    syncPanel();
    updateParentNote();
    save();
    document.querySelector('#reset-status').textContent = 'Back to Magic play.';
  };
}

function initStages() {
  [
    ['characters_pip_idle', 'Magic'],
    ['characters_unicorn_idle', 'Follow'],
    ['characters_caterpillar_idle', 'Friend'],
    ['stories_black-cat', 'By heart'],
  ].forEach(([art, label], i) => {
    let b = document.createElement('button');
    b.disabled = true;
    b.dataset.stage = String(i + 1);
    b.innerHTML = `<img src="./art/valley/${art}.webp" alt="" loading="lazy"><span>${label}</span>`;
    b.setAttribute('aria-label', `Stage ${i + 1}: ${label}`);
    b.onclick = () => {
      if (b.disabled) return;
      pinStage();
      document.querySelector('#learning-stage').value = String(i + 1);
      reset();
      closeStageSettings();
    };
    stagePictures().append(b);
  });

  updateStagePictures();
}

function initFullscreen() {
  // iPad Safari can present a desktop Mac user agent, including on the Home Screen.
  const ipad = /iPad/i.test(navigator.userAgent) ||
    (/Mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1);
  const displayMode = window.matchMedia('(display-mode: fullscreen), (display-mode: standalone)');
  const retry = document.querySelector('#fullscreen-retry');
  if (appleTouch()) {
    // The Home Screen Piano is already full screen; in Safari both buttons lead to the steps that get there.
    retry.hidden = installedApp();
    retry.onclick = showHomeScreenSteps;
    let stepsAfterGate = false;
    holdToActivate(fullscreenButton, () => { openStageSettings(); stepsAfterGate = true; }, { hint: true });
    document.addEventListener('piano:coachopen', () => {
      if (!stepsAfterGate) return;
      stepsAfterGate = false;
      requestAnimationFrame(showHomeScreenSteps);
    });
    document.querySelector('#settings').addEventListener('toggle', (e) => { if (!e.target.open) stepsAfterGate = false; });
  } else {
    retry.onclick = requestImmersive;
    fullscreenButton.onclick = () => {
      if (!fullscreenOn()) {
        requestImmersive();
        return;
      }
      const leave = document.exitFullscreen || document.webkitExitFullscreen;
      try {
        leave?.call(document)?.catch?.(() => {});
      } catch {}
    };
  }

  function syncFullscreenStatus() {
    const mode = fullscreenOn() ? 'fullscreen' : displayMode.matches || navigator.standalone ? 'installed' : '';
    const root = document.documentElement;
    const previousMode = root.dataset.ipadChrome;
    if (ipad && mode) root.dataset.ipadChrome = mode;
    else delete root.dataset.ipadChrome;
    if (previousMode !== root.dataset.ipadChrome) document.dispatchEvent(new Event('piano:ipadlayout'));
    syncFullscreenButton();
    document.querySelector('#fullscreen-status').textContent = fullscreenOn()
      ? 'Fullscreen is on.'
      : canFullscreen()
        ? game.fullscreenPreference
          ? 'Fullscreen is off. Tap Fullscreen to use it again.'
          : ''
        : '';
  }

  syncFullscreenStatus();
  displayMode.addEventListener('change', syncFullscreenStatus);
  window.addEventListener('pageshow', syncFullscreenStatus);
  ['fullscreenchange', 'webkitfullscreenchange'].forEach((t) =>
    document.addEventListener(t, syncFullscreenStatus),
  );
}

export {
  closeStageSettings,
  initFullscreen,
  initPanel,
  initStages,
  openStageSettings,
  requestImmersive,
  syncPanel,
  updateStagePictures,
};
