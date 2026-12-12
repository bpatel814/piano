import { clearPlates, setTable } from './party_serving.mjs?v=557fa72';
import { clearCostume, wearToy } from './toy_costume.mjs?v=557fa72';
import { emit, songDetail, tuneBack } from './events.mjs?v=557fa72';
import { KEYS, PHRASES, SONGS, SONG_ID } from '../song.mjs?v=557fa72';
import { sfx, sound } from './audio.mjs?v=557fa72';
import { answerAt, inviteCandles, renderCandles, sparkBurst, syncChildAgain } from './candles.mjs?v=557fa72';
import {
  familyCheer,
  familyBeat,
  guestArt,
  guestHop,
  hideFamily,
  layoutFamily,
  showFamily,
  singNote,
} from './family.mjs?v=557fa72';
import { lightStar, renderStars, starSing } from './stars.mjs?v=557fa72';
import { box, game } from './state.mjs?v=557fa72';

const partyTimers = [];
const candleCueTimers = new Set();


function later(fn, ms) {
  partyTimers.push(setTimeout(fn, ms));
}

function laterCandleCue(fn, ms) {
  const timer = setTimeout(() => {
    candleCueTimers.delete(timer);
    if (!document.querySelector('#settings').open) fn();
  }, ms);
  candleCueTimers.add(timer);
}

function cancelCandleCues() {
  candleCueTimers.forEach(clearTimeout);
  candleCueTimers.clear();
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
  const beatMs = SONGS[SONG_ID].beatMs ?? 300;
  tuneBack(true);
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
                Math.min(520, beat * beatMs),
              ),
            );
          }
          hopKey(note);
          if (SONG_ID !== 'anthem') {
            guestHop();
            familyBeat();
            if (n % 2 === 0) singNote();
          }
          if (SONG_ID === 'twinkle') starSing(p, Math.min(420, beat * beatMs));
        }, at),
      );
      at += beat * beatMs;
    }),
  );
  game.playback.push(
    setTimeout(() => {
      game.playback = [];
      tuneBack(false);
    }, at),
  );
}

// Her first candle ends the tune-back: she has moved on, and her candle answers should not play over it.
function stopTuneBack() {
  if (!game.tuningBack) return;
  game.playback.forEach(clearTimeout);
  game.playback = [];
  box.querySelectorAll('.key.replay-note').forEach((key) => {
    clearTimeout(game.lightTimers.get(key));
    game.lightTimers.delete(key);
    key.classList.remove('replay-note');
  });
  tuneBack(false);
}

// Once the song's own ending is under way, Play again grows into the big, obvious thing to touch.
// Balk, Dec 10: "there's just too much activity and time being spent after she plays it".
function offerAgain() {
  later(() => {
    document.body.classList.add('party-again');
    syncChildAgain();
    layoutFamily();
  }, 1300);
  // Seat the family again once Play again has finished growing, so nobody stands behind it.
  later(layoutFamily, 1800);
}

function startSongParty() {
  startCelebration();
  game.partyTime = true;
  document.body.classList.add('party');
  syncChildAgain();
  layoutFamily();
  emit('party', songDetail());
  offerAgain();
}

function starryFinale(keyboardOrigin = null) {
  endCelebration();
  game.partyTime = true;
  document.body.classList.add('celebrating','party','night');
  syncChildAgain();
  emit('party',songDetail());
  renderStars();
  layoutFamily();
  offerAgain();
  if (keyboardOrigin && document.activeElement === keyboardOrigin) {
    const firstStar = document.querySelector('#star-row .song-star:not(:disabled)');
    if (firstStar?.getClientRects().length) firstStar.focus({ preventScroll: true });
  }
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
  endCelebration({ keepCandleCues: true });
  game.candlesBlown = 0;
  if (SONG_ID === 'birthday') {
    later(inviteCandles, 6000);
    syncChildAgain();
  }
  document.body.classList.add('celebrating');
  guestArt(true);
  if (SONG_ID !== 'anthem') {
    if (['birthday','bus','lamb','spider'].includes(SONG_ID)) wearToy(songDetail().who);
    else guestHop(true);
    hopWave();
    partySky(14);
  }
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
  emit('party', songDetail());
  setTable();
  familyCheer();
  orbitFireflies();
  layoutFamily();
  sparkBurst();
  const cheerDelay = Math.max(250, answerAt - performance.now() + 150);
  laterCandleCue(() => sfx('tada'), Math.max(0, answerAt - performance.now()));
  laterCandleCue(() => sound('C5', true), cheerDelay);
  later(
    () => {
      hopWave();
      guestHop(true);
      singNote();
      later(singNote, 300);
    },
    cheerDelay,
  );
  partySky(5);
  offerAgain();
}

function endCelebration({ keepCandleCues = false } = {}) {
  clearCostume();
  if (!keepCandleCues) cancelCandleCues();
  partyTimers.splice(0).forEach(clearTimeout);
  clearPlates();
  hideFamily();
  const pk = document.querySelector('#child-pick');
  if (pk) pk.hidden = true;
  game.partyTime = false;
  document.querySelector('#birthday-guest')?.classList.remove('guest-dear');
  guestArt(false);
  document.querySelectorAll('.sung-note, .shooting-star').forEach((n) => n.remove());
  document.body?.classList.remove('celebrating', 'party', 'party-again', 'night');
  document.querySelector('#party-sky')?.remove();
  box?.querySelectorAll?.('.key.hop').forEach((k) => k.classList.remove('hop'));
}

function restoreFinale() {
  if (!game.state.complete || document.body.classList.contains('choosing')) return;
  document.body.classList.add('celebrating');
  guestArt(true);
  if (SONG_ID === 'birthday' && game.cakeReady && game.candles.some(Boolean)) {
    syncChildAgain();
    game.candlesBlown = game.candles.filter((lit) => !lit).length;
    showFamily(true);
    partySky(14);
    later(inviteCandles, 3000);
  } else if (SONG_ID === 'twinkle' || !game.cakeReady) {
    game.partyTime = true;
    document.body.classList.add('party', 'party-again');
    if (SONG_ID === 'twinkle') document.body.classList.add('night');
    renderCandles();
    renderStars();
    if (SONG_ID !== 'twinkle') showFamily(true);
    if (SONG_ID === 'birthday') setTable();
    syncChildAgain();
    layoutFamily();
  }
}

export {
  cancelCandleCues,
  laterCandleCue,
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
  stopTuneBack,
  startSongParty,
};
