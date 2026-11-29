import { KEYS, PHRASES, SONGS, SONG_ID } from '../song.mjs?v=24f9470';
import { sfx, sound } from './audio.mjs?v=24f9470';
import { answerAt, inviteCandles, renderCandles, sparkBurst, syncChildAgain } from './candles.mjs?v=24f9470';
import {
  familyCheer,
  guestArt,
  guestHop,
  hideFamily,
  layoutFamily,
  showFamily,
  singNote,
} from './family.mjs?v=24f9470';
import { lightStar, renderStars, starSing } from './stars.mjs?v=24f9470';
import { box, game } from './state.mjs?v=24f9470';

const partyTimers = [];

const BEAT_MS = 300;

function later(fn, ms) {
  partyTimers.push(setTimeout(fn, ms));
}

function hopKey(note, delay = 0) {
  const key = box.querySelector(`[data-note="${note}"]`);
  if (!key) return;
  later(() => {
    key.classList.remove('hop');
    void key.offsetWidth;
    key.classList.add('hop', 'sing-now');
    later(() => key.classList.remove('hop'), 600);
    later(() => key.classList.remove('sing-now'), 360);
  }, delay);
}

function hopWave() {
  KEYS.forEach((note, i) => hopKey(note, i * 140));
}

function partySky(count) {
  let sky = document.querySelector('#party-sky');
  if (!sky) {
    sky = document.createElement('div');
    sky.id = 'party-sky';
    sky.setAttribute('aria-hidden', 'true');
    document.body.append(sky);
  }
  for (let i = 0; i < count; i++) {
    const f = document.createElement('span');
    f.className = 'party-firefly';
    f.style.left = `${4 + Math.random() * 92}%`;
    f.style.top = `${30 + Math.random() * 60}%`;
    f.style.setProperty('--size', `${16 + Math.random() * 16}px`);
    f.style.setProperty('--drift', `${Math.round(Math.random() * 60 - 30)}px`);
    f.style.animationDelay = `${(Math.random() * 4).toFixed(2)}s`;
    f.style.animationDuration = `${(6 + Math.random() * 3).toFixed(2)}s`;
    sky.append(f);
  }
}

// Full-song playback at the end of the song (post-line Step-1 echo removed so phrases never chatter over her).
function playTuneBack() {
  let at = 450;
  PHRASES.forEach((line, p) =>
    line.forEach((note, n) => {
      const beat = SONGS[SONG_ID].beats[p][n];
      game.playback.push(
        setTimeout(() => {
          sound(note, n === 2 || n === line.length - 1);
          const key = box.querySelector(`[data-note="${note}"]`);
          if (key) {
            key.classList.add('replay-note');
            clearTimeout(game.lightTimers.get(key));
            game.lightTimers.set(
              key,
              setTimeout(
                () => {
                  key.classList.remove('replay-note');
                  game.lightTimers.delete(key);
                },
                Math.min(520, beat * BEAT_MS),
              ),
            );
          }
          hopKey(note);
          guestHop();
          if (n % 2 === 0) singNote();
          if (SONG_ID === 'twinkle') starSing(p, Math.min(420, beat * BEAT_MS));
        }, at),
      );
      at += beat * BEAT_MS;
    }),
  );
  game.playback.push(
    setTimeout(() => {
      game.playback = [];
    }, at),
  );
}

function starryFinale() {
  startCelebration();
  document.body.classList.add('night');
  game.partyTime = true;
  document.body.classList.add('party');
  renderStars();
  syncChildAgain();
  layoutFamily();
}

// Top of the ladder: a whole song with no help at all. Two slow shooting stars cross the party band (calm, once).
function shootingStars() {
  [0, 1400].forEach((d, k) =>
    later(() => {
      const st = document.createElement('img');
      st.className = 'shooting-star';
      st.src = './art/valley/star_hero.webp';
      st.alt = '';
      st.style.top = `${8 + k * 14}vh`;
      document.body.append(st);
      sfx('light');
      setTimeout(() => st.remove(), 2600);
    }, 600 + d),
  );
}

function startCelebration() {
  endCelebration();
  game.candlesBlown = 0;
  later(inviteCandles, 6000);
  document.body.classList.add('celebrating');
  guestArt(true);
  guestHop(true);
  hopWave();
  partySky(14);
  showFamily();
  if (!game.muted) playTuneBack();
}

function orbitFireflies() {
  const cake = document.querySelector('#cake')?.getBoundingClientRect?.();
  if (!cake) return;
  const n = Math.max(4, Math.min(10, Math.round((game.incentive.fireflies || 0) / 4)));
  let sky = document.querySelector('#party-sky');
  if (!sky) {
    sky = document.createElement('div');
    sky.id = 'party-sky';
    sky.setAttribute('aria-hidden', 'true');
    document.body.append(sky);
  }
  for (let k = 0; k < n; k++) {
    const f = document.createElement('span');
    f.className = 'orbit-firefly';
    f.style.left = `${cake.left + cake.width / 2}px`;
    f.style.top = `${cake.top + cake.height * 0.45}px`;
    f.style.setProperty('--r', `${Math.round(cake.width * 0.55)}px`);
    f.style.animationDelay = `${((-k * 4.2) / n).toFixed(2)}s`;
    sky.append(f);
  }
}

function startParty() {
  game.partyTime = true;
  document.body.classList.add('party');
  syncChildAgain();
  orbitFireflies();
  layoutFamily();
  sparkBurst();
  later(() => sfx('tada'), Math.max(0, answerAt - performance.now()));
  later(
    () => {
      hopWave();
      guestHop(true);
      familyCheer();
      singNote();
      later(singNote, 300);
      sound('C5', true);
    },
    Math.max(250, answerAt - performance.now() + 150),
  );
  partySky(5);
  later(() => {
    document.body.classList.add('party-again');
    syncChildAgain();
    layoutFamily();
  }, 1300);
}

function endCelebration() {
  partyTimers.splice(0).forEach(clearTimeout);
  hideFamily();
  const pk = document.querySelector('#child-pick');
  if (pk) pk.hidden = true;
  game.partyTime = false;
  document.querySelector('#birthday-guest')?.classList.remove('guest-dear');
  guestArt(false);
  document.querySelectorAll('.sung-note').forEach((n) => n.remove());
  document.body?.classList.remove('celebrating', 'party', 'party-again', 'night');
  document.querySelector('#party-sky')?.remove();
  box?.querySelectorAll?.('.key.hop').forEach((k) => k.classList.remove('hop'));
}

function restoreFinale() {
  if (!game.state.complete || document.body.classList.contains('choosing')) return;
  document.body.classList.add('celebrating');
  guestArt(true);
  if (SONG_ID === 'birthday' && game.cakeReady && game.candles.some(Boolean)) {
    game.candlesBlown = game.candles.filter((lit) => !lit).length;
    showFamily();
    partySky(14);
    later(inviteCandles, 3000);
  } else if (SONG_ID === 'twinkle' || !game.cakeReady) {
    game.partyTime = true;
    document.body.classList.add('party', 'party-again');
    if (SONG_ID === 'twinkle') document.body.classList.add('night');
    renderCandles();
    renderStars();
    showFamily();
    syncChildAgain();
    layoutFamily();
  }
}

export {
  endCelebration,
  hopKey,
  later,
  lightStar,
  renderStars,
  restoreFinale,
  shootingStars,
  starryFinale,
  startCelebration,
  startParty,
};
