import { KEYS, PHRASES, keyDirection } from '../song.mjs?v=7da5024';
import { selectTone, silencePiano } from './audio.mjs?v=7da5024';
import { syncChildAgain } from './candles.mjs?v=7da5024';
import {
  activity,
  clearGlowRamp,
  clearTimer,
  copy,
  copyActive,
  copyStop,
  handCue,
  hintTimer,
  hints,
  idleTimer,
  refreshNextCue,
  scheduleIdleCue,
  startPiece,
} from './ladder.mjs?v=7da5024';
import { acceptTap } from './play.mjs?v=7da5024';
import { box, game, status } from './state.mjs?v=7da5024';

const friendArt = [
  'characters_pip_idle',
  'characters_unicorn_idle',
  'characters_caterpillar_idle',
  'stories_black-cat',
  'squishy_spider_idle',
  'plush_unicorn_kitty_idle',
  'characters_family_child1_idle',
  'plush_bear_idle',
];

const colors = ['#bfe3ff', '#b3aef0', '#d9c7ff', '#ffb3c8', '#ffd3ab', '#fff2a8', '#b8f0d2', '#9fd0ff'];

const toyKeyNames = { D5: 'Squishy Spider', E5: 'Unicorn Kitty', G5: 'Teddy Bear' };

const shapes = ['●', '◆', '★', '♥', '▲', '☀', '■', '◉'];

const active = new Set();

const pointerLastKey = new Map();

// P05: every new finger plays, whatever else is resting on the screen. No global lock; instead:
// Ignore resting palms and duplicate reports from the same active pointer, not independent fingers.
// Clear per-contact history when that pointer ends, cancels, or expires.
const PALM_CONTACT_PX = 90;

const SAME_KEY_MS = 40;

const POINTER_STALE_MS = 4000;

const lastPressAt = new Map();

const pointerTimers = new Map();

function isPalm(e) {
  return e.pointerType === 'touch' && (e.width > PALM_CONTACT_PX || e.height > PALM_CONTACT_PX);
}

function doubleFire(id, key) {
  const now = performance.now();
  let presses = lastPressAt.get(id);
  if (!presses) lastPressAt.set(id, (presses = new Map()));
  if (now - (presses.get(key) ?? -Infinity) < SAME_KEY_MS) return true;
  presses.set(key, now);
  return false;
}

function trackPointer(id) {
  active.add(id);
  clearTimeout(pointerTimers.get(id));
  pointerTimers.set(
    id,
    setTimeout(() => {
      forgetPointer(id);
    }, POINTER_STALE_MS),
  );
}

// Each friend has a singing frame (eyes closed, mouth open) stacked on its idle sprite and cross-faded in while its note sounds.
// Both images are in the page from the start, so the first press never waits for a download.
const SING_ART = ['pip', 'unicorn', 'caterpillar', 'cat', 'spider', 'unicorn_kitty', 'rayna', 'bear'];

function forgetPointer(id) {
  active.delete(id);
  pointerLastKey.delete(id);
  lastPressAt.delete(id);
  clearTimeout(pointerTimers.get(id));
  pointerTimers.delete(id);
}

function releasePointer(e) {
  forgetPointer(e.pointerId);
  if (!active.size && game.pendingHintScroll) {
    game.pendingHintScroll = false;
    const current = box.querySelector(`[data-note="${PHRASES[game.state.phrase][game.state.note]}"]`),
      view = document.querySelector('#keyboard-window');
    if (
      current &&
      !game.free &&
      !game.state.complete &&
      (current.offsetLeft < view.scrollLeft ||
        current.offsetLeft + current.offsetWidth > view.scrollLeft + view.clientWidth)
    )
      view.scrollLeft = Math.max(0, current.offsetLeft - (view.clientWidth - current.offsetWidth) / 2);
  }
}

const accidentalNotes = ['G4', 'A4', 'C5', 'D5', 'F5'];

let accidentals;

function layoutAccidentals() {
  accidentals.forEach((a) => {
    const k = box.querySelector(`[data-note="${a.dataset.after}"]`);
    if (!k) return;
    const w = k.offsetWidth;
    a.style.width = `${w * 0.38}px`;
    a.style.height = `${k.offsetHeight * 0.5}px`;
    a.style.left = `${k.offsetLeft + w - w * 0.19 - 1}px`;
    a.style.top = `${k.offsetTop}px`;
  });
}

function interruptPiano() {
  copyStop();
  clearGlowRamp();
  if (game.nextCue) {
    game.nextCue.key.classList.remove('cue-active', 'quiet-cue', 'soft-cue');
    game.nextCue = null;
  }
  clearTimeout(idleTimer);
  handCue.hidden = true;
  game.pendingHintScroll = false;
  active.forEach(forgetPointer);
  clearTimeout(hintTimer);
  clearTimeout(clearTimer);
  game.lightTimers.forEach(clearTimeout);
  game.lightTimers.clear();
  box
    .querySelectorAll('.key')
    .forEach((b) => b.classList.remove('lit', 'replay-note', 'hop', 'sing-now', 'pressed'));
  document
    .querySelectorAll('.key-note,.sung-note,.flying-flame,.blown-flame,.flying-firefly')
    .forEach((n) => n.remove());
  silencePiano();
}

function showCue() {
  const el = box.querySelector(`[data-note="${game.cueNote}"]`),
    view = document.querySelector('#keyboard-window');
  if (!el || game.state.stage !== 1 || game.free) {
    document.querySelector('#key-cue').textContent = '';
    return;
  }
  const direction = keyDirection(el.offsetLeft, el.offsetWidth, view.scrollLeft, view.clientWidth),
    shape = shapes[KEYS.indexOf(game.cueNote)];
  document.querySelector('#key-cue').textContent =
    direction === 'left' ? `← Find ${shape}` : direction === 'right' ? `Find ${shape} →` : '';
}

function initKeyboard() {
  KEYS.forEach((key, i) => {
    let b = document.createElement('button');
    b.className = 'key';
    b.dataset.note = key;
    b.style.setProperty('--c', colors[i]);
    const toyName = toyKeyNames[key];
    b.setAttribute('aria-label', toyName ? `${key} piano key, ${toyName}` : `${key} piano key`);
    b.innerHTML = `<img class="idle" src="./art/valley/${friendArt[i]}.webp" alt="" draggable="false"><img class="sing" src="./art/valley/sing_${SING_ART[i]}.webp" alt="" draggable="false">`;
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      if (isPalm(e) || doubleFire(e.pointerId, key)) return;
      trackPointer(e.pointerId);
      if (game.free) pointerLastKey.set(e.pointerId, key);
      acceptTap(key);
    });
    b.addEventListener('keydown', (e) => {
      if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) {
        e.preventDefault();
        acceptTap(key);
      }
    });
    box.append(b);
  });

  box.addEventListener('pointermove', (e) => {
    if (!game.free || !active.has(e.pointerId) || isPalm(e)) return;
    const key = document.elementFromPoint(e.clientX, e.clientY)?.closest('.key');
    const note = key?.dataset.note;
    if (!note || pointerLastKey.get(e.pointerId) === note || doubleFire(e.pointerId, note)) return;
    pointerLastKey.set(e.pointerId, note);
    trackPointer(e.pointerId);
    acceptTap(note);
  });
  accidentals = accidentalNotes.map((note) => {
    const a = document.createElement('div');
    a.className = 'accidental';
    a.setAttribute('aria-hidden', 'true');
    a.dataset.after = note;
    box.append(a);
    return a;
  });

  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(layoutAccidentals).observe(box);

  layoutAccidentals();

  window.addEventListener('resize', layoutAccidentals);

  window.addEventListener('pointerup', releasePointer);

  window.addEventListener('pointercancel', (e) => {
    forgetPointer(e.pointerId);
    if (!active.size) game.pendingHintScroll = false;
  });

  window.addEventListener('blur', interruptPiano);

  window.addEventListener('focus', () => {
    hints();
    refreshNextCue();
    if (game.state.stage < 3) activity();
    else scheduleIdleCue(8000);
    if (copyActive() && !copy.phase) startPiece(600);
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden) interruptPiano();
    else {
      hints();
      refreshNextCue();
      if (game.state.stage < 3) activity();
      else scheduleIdleCue(8000);
      if (copyActive() && !copy.phase) startPiece(600);
    }
  });
}

function initFreePlay() {
  document.querySelector('#keyboard-window').addEventListener('scroll', showCue);

  [
    ['#tone-musicbox', 'sine'],
    ['#tone-piano', 'triangle'],
    ['#tone-bells', 'bell'],
  ].forEach(([id, tone]) => {
    document.querySelector(id).onclick = () => selectTone(tone);
  });

  document.querySelector('#child-free').onclick = () => {
    document.querySelector('#free').click();
    document.querySelector('#tone-choices').hidden = !game.free;
    if (game.free) selectTone(document.querySelector('#sound').value);
    document
      .querySelector('#child-free')
      .setAttribute('aria-label', game.free ? 'Return to birthday song' : 'Free play');
  };

  document.querySelector('#free').onclick = () => {
    interruptPiano();
    game.pendingHintScroll = false;
    document.querySelector('#key-cue').textContent = '';
    game.free = !game.free;
    document.body.classList.toggle('free-play', game.free);
    syncChildAgain();
    refreshNextCue();
    activity();
    document.querySelector('#tone-choices').hidden = !game.free;
    if (game.free) selectTone(document.querySelector('#sound').value);
    document
      .querySelector('#child-free')
      .setAttribute('aria-label', game.free ? 'Return to birthday song' : 'Free play');
    document.querySelector('#free').innerHTML =
      `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4"><rect x="7" y="17" width="50" height="34" rx="7"/><path d="M20 18v32M32 18v32M44 18v32"/></svg><span>${game.free ? 'Back to song' : 'Free play'}</span>`;
    status.textContent = game.free ? 'Free play' : 'Birthday song';
    if (game.free) {
      clearTimeout(hintTimer);
      clearTimeout(clearTimer);
      box.querySelectorAll('.key').forEach((b) => b.classList.remove('hint'));
    } else {
      hints();
      if (copyActive()) startPiece(300);
    }
  };
}

export { initFreePlay, initKeyboard, interruptPiano, showCue };
