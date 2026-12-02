import { PHRASES, SONG_ID } from '../song.mjs?v=f820c31';
import { sfx, silencePiano, sound, starChime } from './audio.mjs?v=f820c31';
import { familyCheer } from './family.mjs?v=f820c31';
import { game } from './state.mjs?v=f820c31';

const STAR_ART = [
  'star1_sleepy',
  'star2_giggly',
  'star3_showoff',
  'star4_shy',
  'star5_silly',
  'star6_grumpy',
];
const STAR_NAMES = ['Sleepy', 'Giggly', 'Show-off', 'Shy', 'Silly', 'Grumpy'];
// G5, A5, B5, D6, E6, G6.
const STAR_PITCHES = [783.99, 880, 987.77, 1174.66, 1318.51, 1567.98];

const sky = document.querySelector('#star-row');
const tapped = new Set();
const swipes = new Map();
const singTimers = new WeakMap();
const pendingLights = new Map();
let lullabyTimers = [];

function finaleVisible() {
  return document.body.matches('.twinkle.night:not(.choosing, .free-play)');
}

function renderStars() {
  lullabyTimers.forEach(clearTimeout);
  lullabyTimers = [];
  tapped.clear();
  swipes.clear();
  if (SONG_ID !== 'twinkle') {
    sky.replaceChildren();
    sky.setAttribute('aria-hidden', 'true');
    return;
  }
  const interactive = finaleVisible();
  sky.setAttribute('aria-hidden', String(!interactive));
  const lit = game.state.complete ? PHRASES.length : game.state.phrase;
  sky.replaceChildren(
    ...PHRASES.map((_, i) => {
      const star = document.createElement('button');
      const art = STAR_ART[i];
      star.type = 'button';
      star.disabled = !interactive;
      star.className = 'song-star' + (i < lit ? ' lit' : '');
      star.dataset.star = art;
      star.dataset.index = i;
      star.style.setProperty('--i', String(i));
      star.setAttribute('aria-label', STAR_NAMES[i] + ' star');
      for (const frame of ['sleep', 'idle', 'sing']) {
        const image = new Image();
        image.className = frame;
        image.src = './art/valley/' + art + '_' + frame + '.webp';
        image.alt = '';
        image.draggable = false;
        star.append(image);
      }
      for (let k = 0; k < 2; k++) {
        const sparkle = document.createElement('span');
        sparkle.className = 'blow-spark star-tap-spark';
        sparkle.setAttribute('aria-hidden', 'true');
        star.append(sparkle);
      }
      return star;
    }),
  );
}

function starSing(i, ms = 420, reacting = false) {
  const star = sky.querySelectorAll('.song-star')[i];
  if (!star || (!reacting && star.classList.contains('star-reacting'))) return;
  clearTimeout(singTimers.get(star));
  star.classList.remove('singing', 'star-reacting');
  void star.offsetWidth;
  star.classList.add('singing');
  if (reacting) star.classList.add('star-reacting');
  singTimers.set(star, setTimeout(() => star.classList.remove('singing', 'star-reacting'), ms));
}

function lightStar(i, fromKey) {
  const star = sky.querySelectorAll('.song-star')[i];
  if (!star) return;
  const to = star.getBoundingClientRect();
  const from = fromKey?.getBoundingClientRect();
  if (from) {
    const sparkle = document.createElement('img');
    sparkle.className = 'flying-flame';
    sparkle.src = './art/valley/star_hero.webp';
    sparkle.alt = '';
    const x = from.left + from.width / 2;
    const y = from.top + from.height * 0.3;
    sparkle.style.left = x + 'px';
    sparkle.style.top = y + 'px';
    sparkle.style.setProperty('--dx', to.left + to.width / 2 - x + 'px');
    sparkle.style.setProperty('--dy', to.top + to.height * 0.3 - y + 'px');
    document.body.append(sparkle);
    setTimeout(() => sparkle.remove(), 700);
  }
  const timer = setTimeout(() => {
    pendingLights.delete(timer);
    if (!star.isConnected && !finaleVisible()) return;
    star.classList.add('lit', 'wake');
    const current = sky.querySelectorAll('.song-star')[i];
    if (!current?.classList.contains('star-reacting')) starSing(i, 700);
    sfx('light');
  }, 430);
  pendingLights.set(timer, star);
}

function settleStarLights() {
  for (const [timer, star] of pendingLights) {
    clearTimeout(timer);
    // The phrase was earned; keep its lit state without playing a delayed cue.
    if (star.isConnected) star.classList.add('lit');
  }
  pendingLights.clear();
}

function clearStarSinging() {
  for (const star of sky.querySelectorAll('.song-star.singing')) {
    clearTimeout(singTimers.get(star));
    singTimers.delete(star);
    star.classList.remove('singing', 'star-reacting');
  }
}

function react(star, keyboard = false) {
  if (!star || !finaleVisible() || document.querySelector('#settings').open) return;
  if (game.songbookPlaying) silencePiano();

  const i = Number(star.dataset.index);
  starSing(i, 650, true);
  starChime(STAR_PITCHES[i]);

  if (tapped.has(i)) {
    tapped.delete(i);
    star.classList.remove('asleep');
    document.body.classList.remove('moon-asleep');
    return;
  }
  tapped.add(i);
  star.classList.add('asleep');
  if (tapped.size !== STAR_ART.length) return;
  const again = document.querySelector('#child-again');
  if (keyboard && document.activeElement === star && again && !again.hidden)
    again.focus({ preventScroll: true });
  familyCheer();
  document.body.classList.add('moon-asleep');
  lullabyTimers.forEach(clearTimeout);
  lullabyTimers = PHRASES.at(-1).map((note, index) => setTimeout(() => {
    if (finaleVisible() && !document.querySelector('#settings').open && !document.hidden) sound(note, false, true);
  }, 280 + index * 340));
  const trail = new Image();
  trail.src = './art/valley/star_hero.webp';
  trail.className = 'bedtime-shooting-star';
  trail.alt = '';
  sky.append(trail);
  setTimeout(() => trail.remove(), 2300);
  const bonus = document.createElement('span');
  bonus.className = 'star-bonus';
  bonus.setAttribute('aria-hidden', 'true');
  sky.append(bonus);
  setTimeout(() => bonus.remove(), 2300);
}

function visit(swipe, x, y) {
  const star = document.elementFromPoint(x, y)?.closest('.song-star');
  if (!star || swipe.visited.has(star)) return;
  swipe.visited.add(star);
  react(star);
}

// The stars play on pointer contact. Cancel Chrome's parallel native touch gesture
// here so ending a fast star swipe cannot consume the next button's tap as a fling stop.
sky.addEventListener('touchstart', e => {
  if (finaleVisible() && !document.querySelector('#settings').open && e.cancelable) e.preventDefault();
}, {passive: false});

sky.addEventListener('pointerdown', e => {
  if (e.button !== 0 || !finaleVisible() || document.querySelector('#settings').open) return;
  e.preventDefault();
  sky.setPointerCapture(e.pointerId);
  const swipe = { x: e.clientX, y: e.clientY, visited: new Set() };
  swipes.set(e.pointerId, swipe);
  visit(swipe, swipe.x, swipe.y);
});

sky.addEventListener('pointermove', e => {
  const swipe = swipes.get(e.pointerId);
  if (!swipe) return;
  const dx = e.clientX - swipe.x;
  const dy = e.clientY - swipe.y;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / 24));
  for (let i = 1; i <= steps; i++) visit(swipe, swipe.x + dx * i / steps, swipe.y + dy * i / steps);
  swipe.x = e.clientX;
  swipe.y = e.clientY;
});

sky.addEventListener('lostpointercapture', e => swipes.delete(e.pointerId));
sky.addEventListener('click', e => {
  // Pointer gestures play on contact. Keyboard and assistive clicks have no pointer click count.
  if (e.detail === 0) react(e.target.closest('.song-star'), true);
});

export { clearStarSinging, lightStar, renderStars, settleStarLights, starSing };
