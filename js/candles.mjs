import { emit } from './events.mjs?v=faf7f7a';
import { KEYS } from '../song.mjs?v=faf7f7a';
import { sfx, sound } from './audio.mjs?v=faf7f7a';
import { guestHop, singNote } from './family.mjs?v=faf7f7a';
import { save } from './main.mjs?v=faf7f7a';
import { hopKey, later, laterCandleCue, startParty } from './party.mjs?v=faf7f7a';
import { setPersonArt, displayName } from './people.mjs?v=faf7f7a';
import { nextPerson } from './picker.mjs?v=faf7f7a';
import { game, status } from './state.mjs?v=faf7f7a';
import { hasSeenHelp, learningOn, ownedLines } from './learn_progress.mjs?v=faf7f7a';

let answerAt = 0;

function candleAnswer(i, order = i) {
  const now = performance.now(),
    wait = Math.max(0, answerAt - now);
  answerAt = now + wait + 130;
  if (wait) {
    laterCandleCue(() => candleAnswer2(i, order), wait);
    return;
  }
  candleAnswer2(i, order);
}

function candleAnswer2(i, order) {
  const note = ['G4', 'C5', 'E5', 'G5'][Math.min(order, 3)];
  sound(note, order >= 3);
  hopKey(note);
  guestHop(order >= 3);
  singNote();
  hopKey(KEYS[7 - i * 2], 120);
  const row = candleRect(i);
  if (row) {
    const f = document.createElement('span');
    f.className = 'flying-firefly candle-firefly';
    f.style.left = `${row.left + row.width / 2}px`;
    f.style.top = `${row.top}px`;
    f.style.setProperty('--dx', '0px');
    f.style.setProperty('--dy', `${-Math.min(120, row.top + 40)}px`);
    document.body.append(f);
    setTimeout(() => f.remove(), 1300);
  }
}

const swipe = new Map();

// Nov 20 (Balk: "the candles being off the cake"): the cake picture is drawn 'contain' inside its box, so the old row of
// candles (4%-96% of the box, and at least 272 px at the ending) stood beside and above the drawn cake at every size.
// Now the drawn cake is measured and each candle stands on its top (an oval centred at 446,128 in the 900x600 picture,
// half-widths 362 x 87), the middle pair a little further back. The buttons stay wide invisible touch targets (64 px+).
const CANDLE_BASES = [
  [243, 150],
  [378, 134],
  [522, 134],
  [657, 150],
];

const CANDLE_TALL = 0.42;

function cakeDrawn() {
  const cake = document.querySelector('#cake'),
    art = cake?.querySelector('.cake-art');
  if (!art) return null;
  const a = art.getBoundingClientRect();
  if (!a.width || !a.height) return null;
  const k = Math.min(a.width / 900, a.height / 600),
    w = 900 * k,
    h = 600 * k;
  return { k, left: a.left + (a.width - w) / 2, top: a.top + (a.height - h), w, h };
}

function layoutCandles() {
  const d = cakeDrawn(),
    row = document.querySelector('#candles');
  if (!d || !row) return;
  [...row.children].forEach((b, i) => {
    const c = b.querySelector('.candle');
    if (!c) return;
    const [bx, by] = CANDLE_BASES[i] || CANDLE_BASES[0],
      tall = d.h * CANDLE_TALL * (i === 1 || i === 2 ? 0.92 : 1),
      wide = (tall * 213) / 320,
      r = b.getBoundingClientRect(),
      x = d.left + bx * d.k,
      y = d.top + by * d.k;
    c.style.width = `${wide}px`;
    c.style.height = `${tall}px`;
    c.style.left = `${x - wide / 2 - r.left}px`;
    c.style.top = `${y - (tall * 306) / 320 - r.top}px`;
  });
  const paw = document.querySelector('#candle-paw'),
    cake = document.querySelector('#cake')?.getBoundingClientRect?.(),
    next = game.candles.findIndex(Boolean),
    last = game.candles.lastIndexOf(true);
  if (paw && cake && next >= 0) {
    const a = candleRect(next),
      z = candleRect(last);
    if (a) {
      paw.style.left = `${a.left + a.width / 2 - cake.left}px`;
      paw.style.setProperty('--paw-top', `${Math.max(0, a.top - cake.top - a.height * 0.25)}px`);
      paw.style.setProperty('--swipe', `${Math.round(z ? z.left - a.left : 0)}px`);
    }
  }
}

function candleRect(i) {
  const c = document.querySelector(`#candles button[data-i="${i}"] .candle`)?.getBoundingClientRect?.();
  return c && c.width ? c : null;
}

// What a finger can hit: the candle and its flame, with a generous margin (children aim at the flame).
function candleSpans() {
  const row = document.querySelector('#candles');
  if (!row) return [];
  return [...row.children].map((b) => {
    const i = Number(b.dataset.i),
      c = candleRect(i) || b.getBoundingClientRect(),
      f = b.querySelector('.reward-flame')?.getBoundingClientRect?.();
    const top = f && f.height ? Math.min(c.top, f.top) : c.top;
    return { i, left: c.left, right: c.right, cx: c.left + c.width / 2, top, bottom: c.bottom, el: b };
  });
}

// Which candle a tap means: one right under the finger (its wax or its flame); else the lit candle whose wide button is
// under the finger; else the nearest lit candle within reach. Generous on purpose, so a 3-year-old's tap always counts.
function nearestCandle(x, y, target) {
  const spans = candleSpans(),
    lit = spans.filter((c) => game.candles[c.i]);
  const direct = lit.find(
    (c) => Math.abs(x - c.cx) <= (c.right - c.left) * 0.27 && y >= c.top - 10 && y <= c.bottom + 6,
  );
  const b = target?.closest?.('#candles button');
  if (direct) {
    // A wide button's center can sit beside a neighboring wick on short phones.
    // Resolve this narrow overlap by the closer center, so both real targets work.
    if (b && game.candles[Number(b.dataset.i)]) {
      const box=b.getBoundingClientRect(), dx=Math.abs(x-box.left-box.width/2);
      if (dx < Math.min(box.width*.12,Math.abs(x-direct.cx)) && Math.abs(y-box.top-box.height/2) < box.height*.22) return Number(b.dataset.i);
    }
    return direct.i;
  }
  if (b && game.candles[Number(b.dataset.i)]) return Number(b.dataset.i);
  const gap = spans.length > 1 ? Math.abs(spans[1].cx - spans[0].cx) : 60,
    reach = Math.max(32, gap / 2 + 6);
  const near = lit
    .filter((c) => Math.abs(x - c.cx) <= reach && y >= c.top - 28 && y <= c.bottom + 30)
    .sort((a, b) => Math.abs(x - a.cx) - Math.abs(x - b.cx))[0];
  return near ? near.i : -1;
}

function flyFlame(fromEl, i) {
  const from = fromEl?.getBoundingClientRect?.(),
    to = candleRect(i);
  if (!from || !to) return;
  const f = document.createElement('img');
  f.className = 'flying-flame';
  f.src = './art/valley/flame-glow.webp';
  f.alt = '';
  const x = from.left + from.width / 2,
    y = from.top + from.height * 0.3;
  f.style.left = `${x}px`;
  f.style.top = `${y}px`;
  f.style.setProperty('--dx', `${to.left + to.width / 2 - x}px`);
  f.style.setProperty('--dy', `${to.top - y}px`);
  document.body.append(f);
  setTimeout(() => f.remove(), 700);
  laterCandleCue(() => sfx('light'), 420);
}

function blowCandle(i, lean) {
  if (!game.cakeReady || !game.candles[i]) return;
  const btn = document.querySelector(`#candles button[data-i="${i}"]`),
    flame = btn?.querySelector('.reward-flame')?.getBoundingClientRect?.();
  if (flame && flame.width) {
    const g = document.createElement('img');
    g.className = 'blown-flame';
    g.src = './art/valley/flame-glow.webp';
    g.alt = '';
    g.style.left = `${flame.left}px`;
    g.style.top = `${flame.top}px`;
    g.style.width = `${flame.width}px`;
    g.style.height = `${flame.height}px`;
    g.style.setProperty('--lean', `${lean < 0 ? -1 : 1}`);
    document.body.append(g);
    setTimeout(() => g.remove(), 600);
    // Three soft wisps curl up from the wick, one after another.
    [0, 0.12, 0.26].forEach((d, k) => {
      const w = document.createElement('img');
      w.className = 'candle-smoke';
      w.src = './art/valley/smoke-wisp.webp';
      w.alt = '';
      const sw = Math.max(18, flame.width * 0.7),
        sh = (sw * 200) / 120;
      w.style.width = `${sw}px`;
      w.style.height = `${sh}px`;
      w.style.left = `${flame.left + flame.width / 2 - sw / 2 + (k - 1) * sw * 0.18}px`;
      w.style.top = `${flame.top + flame.height * 0.75 - sh}px`;
      w.style.setProperty('--d', `${d}s`);
      w.style.setProperty('--sx', `${Math.round((lean < 0 ? -1 : 1) * (4 + k * 6))}px`);
      w.style.setProperty('--sr', `${(lean < 0 ? -1 : 1) * (8 + k * 8)}deg`);
      document.body.append(w);
      setTimeout(() => w.remove(), 1900);
    });
  }
  sfx('pff');
  try {
    navigator.vibrate?.(12);
  } catch {}
  game.candles[i] = false;
  emit('candle', { index: i, left: game.candles.filter(Boolean).length });
  candleAnswer(i, game.candlesBlown++);
  if (game.candles.every((x) => !x)) {
    game.cakeReady = false;
    startParty();
    status.textContent = 'Happy birthday!';
    const cake = document.querySelector('#cake');
    cake.classList.add('puff');
    setTimeout(() => cake.classList.remove('puff'), 1100);
  }
  renderCandles();
  save();
}

// The last candle: sparkles burst out of the cake top (image art, like the fireflies).
function sparkBurst() {
  const d = cakeDrawn();
  if (!d) return;
  const x = d.left + d.w / 2,
    y = d.top + d.h * 0.2;
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2,
      r = d.w * (0.45 + Math.random() * 0.25),
      sp = document.createElement('span');
    sp.className = 'blow-spark';
    sp.style.left = `${x}px`;
    sp.style.top = `${y}px`;
    sp.style.setProperty('--dx', `${Math.round(Math.cos(a) * r)}px`);
    sp.style.setProperty('--dy', `${Math.round(Math.sin(a) * r * 0.6 - 20)}px`);
    sp.style.animationDelay = `${(k % 3) * 0.05}s`;
    document.body.append(sp);
    setTimeout(() => sp.remove(), 1100);
  }
}

// Balk, Nov 16: never blow out a candle for her. The candles stay lit until she puts them out, however long she takes;
// Play Again is always beside them. A lit candle flickers now and then as a gentle invitation.
function inviteCandles() {
  if (!game.cakeReady) return;
  document.querySelectorAll('#candles button[data-lit="true"]').forEach((b, k) =>
    later(() => {
      b.classList.remove('flicker');
      void b.offsetWidth;
      b.classList.add('flicker');
    }, k * 140),
  );
  later(inviteCandles, 6000);
}

// A swipe counts from anywhere above the keys near the cake or the candle row (the row is wider than the cake on small
// phones, so a swipe starting just left of the first candle used to be ignored).
function bandPoint(e) {
  const keysTop = document.querySelector('#keyboard-window')?.getBoundingClientRect?.().top ?? innerHeight,
    cake = document.querySelector('#cake')?.getBoundingClientRect?.(),
    row = document.querySelector('#candles')?.getBoundingClientRect?.();
  if (!cake || e.clientY >= keysTop) return false;
  const l = Math.min(cake.left, row?.width ? row.left : cake.left),
    r = Math.max(cake.right, row?.width ? row.right : cake.right);
  return e.clientX >= l - 70 && e.clientX <= r + 70;
}

function nearFlames(x) {
  for (const c of candleSpans()) {
    const on = game.candles[c.i] && game.cakeReady && x !== null && Math.abs(c.cx - x) < 90;
    c.el.classList.toggle('near', on);
    if (on) c.el.style.setProperty('--away', c.cx >= x ? '1' : '-1');
  }
}

function syncChildAgain() {
  document.querySelector('#child-again').hidden = !(
    !game.free &&
    (game.state.complete || game.practiceFinished)
  );
  const pick = document.querySelector('#child-pick');
  if (pick) {
    const n = game.partyTime && !game.free ? nextPerson() : null;
    if (n) {
      setPersonArt(pick.querySelector('img'),n);
      pick.dataset.who = n;
      pick.setAttribute('aria-label', 'Choose '+displayName(n)+' next');
    }
    pick.hidden = !n;
  }
}

function focusNextCandle(after = -1) {
  const lit = [...document.querySelectorAll('#candles button:not(:disabled)')];
  const target = lit.find((b) => Number(b.dataset.i) > after) || lit[0] ||
    document.querySelector('#child-again:not([hidden])');
  if (target?.getClientRects().length) target.focus({ preventScroll: true });
}

function renderCandles() {
  syncChildAgain();
  if (game.cakeReady) document.body?.classList.add('cake-ready');
  else document.body?.classList.remove('cake-ready');
  if (game.cakeReady || game.partyTime) document.body?.classList.add('cake-stage');
  else document.body?.classList.remove('cake-stage');
  let row = document.querySelector('#candles');
  row.replaceChildren();
  game.candles.forEach((lit, i) => {
    let b = document.createElement('button');
    b.dataset.lit = String(lit);
    b.dataset.i = String(i);
    b.innerHTML = `<span class="candle"><img src="./art/valley/candle-unlit.webp" alt="" draggable="false">${lit ? '<img class="reward-flame" src="./art/valley/flame-glow.webp" alt="" draggable="false">' : ''}</span>`;
    b.disabled = !game.cakeReady || !lit;
    b.setAttribute(
      'aria-label',
      lit ? (game.cakeReady ? 'Put out candle' : 'Lit candle, finish the song first') : 'Unlit candle',
    );
    b.onclick = (e) => {
      if (e.detail !== 0) return;
      const fromKeyboard = document.activeElement === b;
      blowCandle(i, 0);
      if (fromKeyboard) focusNextCandle(i);
    };
    if (i === game.justLit) {
      b.classList.add('just-lit');
      game.justLit = -1;
    }
    row.append(b);
  });
  syncCandleLearning();
  const next = game.candles.findIndex(Boolean),
    paw = document.querySelector('#candle-paw');
  paw.hidden = !game.cakeReady || next < 0;
  layoutCandles();
}

function syncCandleLearning(turn) {
  if (document.body.dataset.songScene !== 'birthday') return;
  const enabled = learningOn(), owned = enabled ? ownedLines('birthday') : [];
  const waiting = turn ? turn.waiting : game.nextCue?.turn && !hasSeenHelp(game.state);
  const active = turn ? turn.phrase : game.state.phrase;
  for (const button of document.querySelectorAll('#candles button')) {
    const i = Number(button.dataset.i), won = owned.includes(i);
    button.classList.toggle('mine', won);
    button.classList.toggle('my-turn', enabled && !!waiting && active === i && !game.state.complete && !game.free);
    const record = enabled && window.pianoLearning?.lineProgress?.('birthday',i);
    button.style.setProperty('--found', (record?.total ? Math.min(1,record.best/record.total) : 0)*100 + '%');
    if (won) button.setAttribute('aria-description','Line '+(i+1)+' played independently');
    else button.removeAttribute('aria-description');
  }
}

// The Today picker handles 'next-person' itself. The foundation picker emits 'choose'
// and opens the old host's page. Keep this branch independently playable as well.
function initNextWave() {
  const pick = document.querySelector('#child-pick');
  let expected;
  pick.addEventListener('click', () => { expected=pick.dataset.who; }, true);
  document.addEventListener('piano:picker', ({detail}) => {
    const name=expected;
    expected=null;
    if (!name || detail.reason!=='choose') return;
    const cards=[...document.querySelectorAll('#birthday-pictures [data-who]')];
    const card=cards.find(c=>c.dataset.who===name);
    if (!card) return;
    card.focus({preventScroll:true});
  });
}
function initCandles() {
  initNextWave();
  for (const event of ['lineprogress','lineowned','lineturn']) {
    document.addEventListener('piano:' + event, ({detail}) => {
      if (detail.song === 'birthday') syncCandleLearning(event === 'lineturn' ? detail : null);
    });
  }
  document.querySelector('#line-learning-on')?.addEventListener('change', () => queueMicrotask(() => syncCandleLearning()));
  new ResizeObserver(layoutCandles).observe(document.querySelector('#cake'));
  addEventListener('resize', () => requestAnimationFrame(layoutCandles));

  document.addEventListener(
    'pointerdown',
    (e) => {
      if (!game.cakeReady || !bandPoint(e)) return;
      swipe.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (e.target.closest?.('#birthday-guest,.fam,#child-again')) return;
      const hit = nearestCandle(e.clientX, e.clientY, e.target);
      if (hit >= 0) blowCandle(hit, 0);
      nearFlames(e.clientX);
    },
    true,
  );

  document.addEventListener(
    'pointermove',
    (e) => {
      if (!game.cakeReady || !swipe.has(e.pointerId)) return;
      const prev = swipe.get(e.pointerId),
        x = e.clientX,
        y = e.clientY;
      swipe.set(e.pointerId, { x, y });
      if (!bandPoint(e)) return;
      const dx = x - prev.x;
      const lo = Math.min(prev.x, x),
        hi = Math.max(prev.x, x);
      if (dx !== 0) for (const c of candleSpans()) {
        if (!game.candles[c.i] || c.cx < lo || c.cx > hi) continue;
        // Sparse pointer samples still count where the path crosses the candle.
        const crossY = prev.y + (y - prev.y) * ((c.cx - prev.x) / dx);
        if (crossY >= c.top - 18 && crossY <= c.bottom + 12) blowCandle(c.i, dx);
      }
      nearFlames(x);
    },
    true,
  );

  ['pointerup', 'pointercancel'].forEach((t) =>
    document.addEventListener(
      t,
      (e) => {
        swipe.delete(e.pointerId);
        if (!swipe.size) nearFlames(null);
      },
      true,
    ),
  );

  renderCandles();
}

export { answerAt, flyFlame, focusNextCandle, initCandles, inviteCandles, renderCandles, sparkBurst, syncChildAgain };
