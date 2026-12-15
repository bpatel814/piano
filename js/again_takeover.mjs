// After the party, Play again comes to the middle of the screen: "your turn again".
// Balk, Dec 10: "I want her practicing it repeatedly faster so she can actually learn faster" ... "if it keeps on going
// on, just like have the play again just pop up in the middle of the screen and just like block everything. Like there
// should be like a grown-up way of like overriding it and still playing with the stuff".
// When (settled with Neon High): 4 s after the song's own ending is done (everyone has cake, the last present is open,
// the stars are asleep), or 25 s after the last note if she has touched anything, 35 s if she has touched nothing.
// Never within 5 s of her putting out a candle, and the candles are never put out for her (Balk, Nov 16).
// The party stays visible under a light warm cover but takes no touches; one tap on Play again starts the song, and
// one tap on the family tile beside it opens the picker to play for someone new.
// Grown-ups: hold the small pill for 2 s to keep this party going, or turn the takeover off in Grown-ups.
// The anthem has nothing to play with afterwards: Play again comes to the middle at once, with no cover.

const PREF = 'birthday-piano-x-again-takeover';
const AFTER_DONE = 4000, TOUCHED_CAP = 25000, UNTOUCHED_CAP = 35000, CANDLE_GRACE = 5000, HOLD = 2000;

let armed = false, song = '', lastNoteAt = 0, doneAt = 0, lastCandleAt = -Infinity, touched = false;
let shown = '', dismissed = false, tick = 0, centerTimer = 0, cover = null, pill = null;

const body = () => document.body;
const again = () => document.querySelector('#child-again');
const pick = () => document.querySelector('#child-pick');
const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function takeoverOn() {
  try { return localStorage.getItem(PREF) !== 'off'; } catch { return true; }
}

function grownUpTarget(target) {
  return !!target?.closest?.('.topbar,#settings,#again-hold,#player-badge,dialog');
}

function place(mode = shown) {
  // The middle of the screen, as large as fits comfortably. With no cover (the anthem) it sits higher, above the
  // family standing in the middle, and clear of the top bar.
  // Balk, Dec 10: "when the replay button comes up in the middle, allow her to pick a new person also if she wants."
  // The family picture becomes a second tile beside Play again, framed the same way and a little smaller, and the two
  // are centred together. Play again's picture is a tile about two thirds as wide as its square button.
  const aboveFamily = mode === 'center' && innerWidth >= innerHeight;
  const size = aboveFamily ? Math.round(Math.max(96, Math.min(innerHeight * .27, innerWidth * .18, 240))) :
    Math.round(Math.max(96, Math.min(innerHeight * 0.38, innerWidth * 0.3, 260)));
  const bar = document.querySelector('.topbar')?.getBoundingClientRect().bottom || 0;
  const middle = aboveFamily ? size / 2 + Math.max(4, innerHeight * .02) :
    mode === 'center' ? Math.max(bar + 8 + size / 2, innerHeight * 0.34) : innerHeight / 2;
  const tile = size * 0.66, small = Math.round(Math.max(64, size * 0.6)), gap = Math.round(Math.max(16, size * 0.16));
  const p = pick(), group = p && !p.hidden ? tile + gap + small : tile;
  const tileLeft = innerWidth / 2 - group / 2;
  const left = Math.round(tileLeft - size * 0.17), top = Math.round(middle - size / 2);
  const style = body().style;
  style.setProperty('--take-size', size + 'px');
  style.setProperty('--take-x', left + 'px');
  style.setProperty('--take-y', top + 'px');
  style.setProperty('--take-pick', small + 'px');
  style.setProperty('--take-pick-x', Math.round(tileLeft + tile + gap) + 'px');
  style.setProperty('--take-pick-y', Math.round(middle - small / 2) + 'px');
}

// Glide an element from where it is now to where the new class puts it (first, last, invert, play).
function glide(el, change) {
  const first = el && !el.hidden ? el.getBoundingClientRect() : null;
  change();
  if (!first || !first.width || still()) return;
  const last = el.getBoundingClientRect();
  if (!last.width) return;
  el.animate([
    { transformOrigin: '0 0', transform: `translate(${first.left - last.left}px,${first.top - last.top}px) scale(${first.width / last.width})` },
    { transformOrigin: '0 0', transform: 'none' },
  ], { duration: 650, easing: 'cubic-bezier(.3,1.25,.5,1)' });
}

function show(mode) {
  if (shown) return;
  shown = mode;
  place(mode);
  const button = again();
  if (mode === 'cover') {
    cover ||= makeCover();
    pill ||= makeHold();
    cover.hidden = false;
    pill.hidden = false;
  }
  const p = pick(), pickFirst = p && !p.hidden ? p.getBoundingClientRect() : null;
  glide(button, () => body().classList.add('again-center', ...(mode === 'cover' ? ['again-takeover'] : [])));
  if (pickFirst?.width && !still()) {
    const last = p.getBoundingClientRect();
    if (last.width) p.animate([
      { transformOrigin: '0 0', transform: `translate(${pickFirst.left - last.left}px,${pickFirst.top - last.top}px) scale(${pickFirst.width / last.width})` },
      { transformOrigin: '0 0', transform: 'none' },
    ], { duration: 650, easing: 'ease-out' });
  }
  const active = document.activeElement;
  if (mode === 'cover' && active && active !== document.body && !grownUpTarget(active) && !button.hidden)
    button.focus({ preventScroll: true });
  document.dispatchEvent(new CustomEvent('piano:againtakeover', { detail: { song, mode } }));
}

function hide() {
  if (!shown) return;
  shown = '';
  body().classList.remove('again-center', 'again-takeover');
  if (cover) cover.hidden = true;
  if (pill) { pill.hidden = true; cancelHold(); }
}

// A grown-up keeps the party going for this round: Play again returns to its corner and the party works again.
function dismiss() {
  dismissed = true;
  hide();
  const button = again();
  if (button && !still()) button.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 });
}

export function clearTakeover() {
  armed = false; dismissed = false; doneAt = 0; touched = false; lastCandleAt = -Infinity;
  clearInterval(tick); tick = 0;
  clearTimeout(centerTimer); centerTimer = 0;
  hide();
}

function due(now) {
  if (!armed || shown || dismissed || !takeoverOn()) return false;
  if (!body().classList.contains('celebrating') || body().classList.contains('choosing')) return false;
  if (document.querySelector('#settings')?.open || again()?.hidden) return false;
  if (now - lastCandleAt < CANDLE_GRACE) return false;
  if (doneAt && now - doneAt >= AFTER_DONE) return true;
  return now - lastNoteAt >= (touched ? TOUCHED_CAP : UNTOUCHED_CAP);
}

function arm(detail) {
  clearTakeover();
  armed = true;
  song = detail?.song || '';
  lastNoteAt = performance.now();
  tick = setInterval(() => {
    if (!body().classList.contains('celebrating')) { clearTakeover(); return; }
    if (due(performance.now())) show('cover');
  }, 250);
}

function makeCover() {
  const el = document.createElement('div');
  el.id = 'again-cover';
  el.setAttribute('aria-hidden', 'true');
  el.hidden = true;
  document.querySelector('main').append(el);
  return el;
}

let holdTimer = 0;
function cancelHold() {
  clearTimeout(holdTimer); holdTimer = 0;
  pill?.removeAttribute('data-holding');
}
function makeHold() {
  const el = document.createElement('button');
  el.type = 'button';
  el.id = 'again-hold';
  el.hidden = true;
  el.setAttribute('aria-label', 'Grown-ups: hold for two seconds to keep the party going');
  el.innerHTML = '<span class="again-hold-ring" aria-hidden="true"></span><span class="again-hold-text">Grown-ups: hold</span>';
  const start = () => {
    if (holdTimer) return;
    el.dataset.holding = 'true';
    holdTimer = setTimeout(() => { holdTimer = 0; el.removeAttribute('data-holding'); dismiss(); }, HOLD);
  };
  el.addEventListener('pointerdown', (e) => { e.preventDefault(); el.setPointerCapture?.(e.pointerId); start(); });
  for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(type, cancelHold);
  el.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && !e.repeat) { e.preventDefault(); start(); } });
  el.addEventListener('keyup', cancelHold);
  el.addEventListener('contextmenu', (e) => e.preventDefault());
  document.querySelector('main').append(el);
  return el;
}

function nudge() {
  const button = again();
  if (!button || still()) return;
  button.animate([{ rotate: '0deg' }, { rotate: '-7deg' }, { rotate: '7deg' }, { rotate: '-3deg' }, { rotate: '0deg' }], { duration: 480, easing: 'ease-out' });
  // Then the family gives a little hop: the other thing she can touch.
  const p = pick();
  if (p && !p.hidden) p.animate([{ transform: 'none' }, { transform: 'translateY(-9%)' }, { transform: 'none' }], { duration: 380, delay: 260, easing: 'ease-out' });
}

export function initAgainTakeover() {
  document.addEventListener('piano:songend', (e) => arm(e.detail));
  document.addEventListener('piano:partydone', () => { if (armed && !doneAt) doneAt = performance.now(); });
  document.addEventListener('piano:candle', () => { lastCandleAt = performance.now(); });
  document.addEventListener('piano:party', (e) => {
    if (e.detail?.song !== 'anthem' || !armed) return;
    // Played straight and listened to: Play again comes to the middle at once, with nothing to cover.
    clearTimeout(centerTimer);
    centerTimer = setTimeout(() => { if (armed && !dismissed && takeoverOn() && !again()?.hidden) show('center'); }, 1300);
  });
  for (const name of ['picker', 'reset', 'free', 'songstart']) document.addEventListener('piano:' + name, () => { if (shown) hide(); });
  // Play again starts the song at once: the cover goes with it, not a moment later.
  again()?.addEventListener('click', () => { if (shown) hide(); });

  // Touches: anything she touches after the last note shortens the wait to 25 s. While the cover is up, touches on it
  // never reach the party below (the candles, cake and family listen on the whole page), and Play again gives a wiggle.
  const stopUnder = (e) => {
    if (shown !== 'cover' || e.target !== cover) return;
    e.stopImmediatePropagation();
    if (e.cancelable) e.preventDefault();
    if (e.type === 'pointerdown') nudge();
  };
  for (const type of ['pointerdown', 'pointermove', 'pointerup', 'pointercancel', 'touchstart', 'touchmove', 'click', 'mousedown', 'mouseup'])
    window.addEventListener(type, stopUnder, { capture: true, passive: false });
  window.addEventListener('pointerdown', (e) => {
    if (armed && !grownUpTarget(e.target)) touched = true;
  }, true);

  addEventListener('resize', () => { if (shown) place(); });

  const toggle = document.querySelector('#again-takeover-on');
  if (toggle) {
    toggle.checked = takeoverOn();
    toggle.addEventListener('change', () => {
      try { localStorage.setItem(PREF, toggle.checked ? 'on' : 'off'); } catch {}
      if (!toggle.checked) hide();
    });
  }
}
