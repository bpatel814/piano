import { PHRASES } from '../song.mjs?v=58e6662';
import { sfx, silencePiano, starChime } from './audio.mjs?v=58e6662';
import { familyCheer } from './family.mjs?v=58e6662';
import { game } from './state.mjs?v=58e6662';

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

function finaleVisible() {
  return document.body.matches('.twinkle.night:not(.choosing, .free-play)');
}

function renderStars() {
  tapped.clear();
  swipes.clear();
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
  if (!star) return;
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
  setTimeout(() => {
    if (!star.isConnected && !finaleVisible()) return;
    star.classList.add('lit', 'wake');
    const current = sky.querySelectorAll('.song-star')[i];
    if (!current?.classList.contains('star-reacting')) starSing(i, 700);
    sfx('light');
  }, 430);
}

function react(star) {
  if (!star || !finaleVisible() || document.querySelector('#settings').open) return;
  if (game.playback.length) silencePiano();

  const i = Number(star.dataset.index);
  starSing(i, 650, true);
  starChime(STAR_PITCHES[i]);

  if (tapped.has(i)) return;
  tapped.add(i);
  if (tapped.size !== STAR_ART.length) return;
  familyCheer();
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
  if (e.detail === 0) react(e.target.closest('.song-star'));
});

export { lightStar, renderStars, starSing };
