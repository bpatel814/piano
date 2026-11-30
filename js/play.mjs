import {
  JAR_FULL,
  PHRASES,
  SONG_ID,
  autoStageAfterSong,
  magicIncentive,
  markStageCompleted,
  practicePress,
  press,
  validPerformance,
} from '../song.mjs?v=58e6662';
import { silencePiano, sound } from './audio.mjs?v=58e6662';
import { flyFlame, renderCandles } from './candles.mjs?v=58e6662';
import { guestHop, singNote } from './family.mjs?v=58e6662';
import { showCue } from './keyboard.mjs?v=58e6662';
import { activity, copyAfterTap, hints, refreshNextCue, showPaw, updateParentNote } from './ladder.mjs?v=58e6662';
import { save, words } from './main.mjs?v=58e6662';
import { lightStar, shootingStars, starryFinale, startCelebration } from './party.mjs?v=58e6662';
import { burstJar, flyToJar, renderJar, showStickers } from './rewards.mjs?v=58e6662';
import { box, game, helpLines, settingsPanel, status, todayKey } from './state.mjs?v=58e6662';

let wrongStreak = 0;

let lastWrongAt = -Infinity;

let inviteTimer;

const tapQueue = [];

function acceptTap(key) {
  if (settingsPanel()?.open) return;
  tapQueue.push(key);
  while (tapQueue.length) hit(tapQueue.shift());
}

const pressTimers = new Map();

const singAt = new Map();

function friendSings(el) {
  if (!el) return;
  const now = performance.now();
  if (now - (singAt.get(el) ?? -1e9) < 180 || document.querySelectorAll('.key-note').length >= 6) return;
  singAt.set(el, now);
  const r = el.getBoundingClientRect(),
    n = document.createElement('img');
  n.className = 'key-note';
  n.src = './art/valley/music-note.png';
  n.alt = '';
  n.style.left = `${r.left + r.width * (0.5 + (Math.random() - 0.5) * 0.3)}px`;
  n.style.top = `${r.top + r.height * 0.42}px`;
  n.style.setProperty('--sway', `${Math.round(Math.random() * 30 - 15)}px`);
  document.body.append(n);
  setTimeout(() => n.remove(), 1100);
}

function hit(key) {
  if (game.playback.length) silencePiano();
  activity();
  const pressed = box.querySelector(`[data-note="${key}"]`);
  if (pressed) {
    clearTimeout(pressTimers.get(pressed));
    pressed.classList.remove('pressed');
    void pressed.offsetWidth;
    pressed.classList.add('pressed');
    pressTimers.set(
      pressed,
      setTimeout(() => {
        pressed.classList.remove('pressed');
        pressTimers.delete(pressed);
      }, 340),
    );
    friendSings(pressed);
  }
  if (game.free || game.state.complete || game.practiceFinished) {
    sound(key);
    return;
  }
  let prior = game.state,
    nudgePending = false;
  const wanted = PHRASES[prior.phrase]?.[prior.note],
    correct = prior.stage === 1 && key === wanted,
    phraseEnd = prior.note === PHRASES[prior.phrase].length - 1;
  if (prior.stage === 1) {
    game.songTapCount++;
    if (correct) game.songHitCount++;
    const oldFlies = game.incentive.fireflies;
    game.incentive = magicIncentive(game.incentive, wanted, key, phraseEnd);
    renderJar();
    if (correct && (game.incentive.fireflies > oldFlies || oldFlies >= JAR_FULL)) flyToJar(pressed);
    const now = Date.now();
    wrongStreak = correct ? 0 : now - lastWrongAt < 1200 ? wrongStreak + 1 : 1;
    if (!correct) lastWrongAt = now;
    if (wrongStreak >= 3) {
      wrongStreak = 0;
      nudgePending = true;
    }
    if (correct && game.incentive.fireflies >= JAR_FULL) burstJar();
    if (game.incentive.invite && !game.hasInvited) {
      game.hasInvited = true;
      document.querySelector('#stages').classList.add('has-news');
    }
  }
  let result = game.state.stage === 1 ? press(game.state, key) : practicePress(game.state, key);
  game.state = result.state;
  copyAfterTap(prior, result);
  if (prior.stage > 1) {
    const tnow = performance.now();
    if (game.lastTapAt) game.songMaxGap = Math.max(game.songMaxGap, tnow - game.lastTapAt);
    game.lastTapAt = tnow;
    if (!result.advanced) game.songWrong++;
    else if (prior.mistakes === 0 && !prior.complete) {
      const before = game.incentive.fireflies;
      game.incentive = { ...game.incentive, fireflies: Math.min(JAR_FULL, Math.min(before, JAR_FULL) + 1) };
      if (game.incentive.fireflies > before || before >= JAR_FULL) {
        renderJar();
        flyToJar(pressed);
        if (game.incentive.fireflies >= JAR_FULL) burstJar();
      }
    }
    if (result.advanced && prior.stage === 4 && prior.note === PHRASES[prior.phrase].length - 1)
      game.helpWait = helpLines.has(prior.phrase)
        ? Math.max(1500, game.helpWait - 1000)
        : Math.min(6000, game.helpWait + 500);
  }
  if (prior.stage > 1 && game.state.extraHelp && !prior.extraHelp) helpLines.add(prior.phrase);
  if (result.sound && result.advanced && !prior.complete && game.captureEligible) {
    const now = performance.now();
    if (game.sessionNotes.length === 0) game.startedAt = now;
    let ms = now - game.startedAt;
    if (game.sessionNotes.length < 400 && ms <= 600000)
      game.sessionNotes.push({ key: result.sound, ms: Math.round(ms) });
    else game.tooLong = true;
  }
  if (result.advanced) {
    words(prior.phrase, prior.note);
    if (prior.phrase === 2 && prior.note === 5) guestHop(true);
    if (prior.note === PHRASES[prior.phrase].length - 1 && SONG_ID === 'twinkle') {
      lightStar(prior.phrase, pressed);
      guestHop(true);
      singNote();
    } else if (prior.note === PHRASES[prior.phrase].length - 1) {
      game.candles[prior.phrase] = true;
      game.justLit = prior.phrase;
      guestHop(true);
      singNote();
      if (game.candles.every(Boolean)) game.cakeReady = game.state.stage === 1 || game.state.complete;
      renderCandles();
      flyFlame(pressed, prior.phrase);
    }
  }
  if (result.sound)
    sound(
      result.sound,
      prior.stage === 1 ? correct : result.advanced,
      (prior.stage === 1 && !correct) || (prior.stage > 1 && !result.advanced),
    );
  let el = box.querySelector(`[data-note="${result.sound}"]`);
  if (el && game.state.stage === 1) {
    game.cueNote = result.sound;
    showCue();
  }
  if (el) {
    const now = performance.now();
    if (now - game.lastGlowAt >= 1000) {
      game.lastGlowAt = now;
      el.classList.add('lit');
      clearTimeout(game.lightTimers.get(el));
      game.lightTimers.set(
        el,
        setTimeout(() => {
          el.classList.remove('lit');
          game.lightTimers.delete(el);
        }, 150),
      );
    }
  }
  const completedNow =
    (game.state.stage === 1 && !prior.complete && game.state.complete) ||
    (game.state.stage > 1 && result.completed === true);
  if (completedNow) {
    if (game.state.stage > 1) game.practiceFinished = true;
    {
      const who = document.querySelector('#who').value;
      if (game.playedToday.date !== todayKey()) game.playedToday = { date: todayKey(), who: [] };
      if (!game.playedToday.who.includes(who)) game.playedToday.who.push(who);
    }
    const playedByHeart = game.state.stage === 4 && helpLines.size === 0;
    if (playedByHeart) game.byHeart = todayKey();
    if (game.autoMove && game.state.stage >= 1 && game.state.stage <= 4) {
      const song =
        game.state.stage === 1
          ? game.songTapCount >= PHRASES.flat().length
            ? { hitPercent: Math.round((100 * game.songHitCount) / game.songTapCount) }
            : null
          : {
              wrong: game.songWrong,
              maxGapMs: Math.round(game.songMaxGap),
              rescuedLines: helpLines.size,
              lines: PHRASES.length,
            };
      if (song) {
        const moved = autoStageAfterSong(game.state.stage, game.songHits, song);
        game.songHits = moved.songHits;
        game.nextStage = moved.stage !== game.state.stage ? moved.stage : null;
      }
    }
    if (SONG_ID === 'twinkle') starryFinale();
    else {
      if (game.candles.every(Boolean)) {
        game.cakeReady = true;
        renderCandles();
      }
      if (game.cakeReady) startCelebration();
    }
    if (playedByHeart) shootingStars();
    game.completedStages = markStageCompleted(game.completedStages, game.state.stage);
    let recorded;
    if (
      game.captureEligible &&
      game.sessionNotes.length === PHRASES.flat().length &&
      game.sessionNotes.every((n, i) => n.key === PHRASES.flat()[i])
    )
      recorded = validPerformance(game.sessionNotes);
    if (recorded && !game.tooLong && game.captureEligible) game.performances[game.state.stage] = recorded;
    game.sessionNotes = [];
    game.tooLong = false;
    game.captureEligible = true;
    showStickers();
  }
  if (game.state.complete || completedNow) status.textContent = 'Happy birthday!';
  else
    status.textContent = ['', 'Magic play', 'Glow follow', 'Follow the friend', 'By heart', 'By heart'][
      game.state.stage
    ];
  document
    .querySelector('#birthday-guest')
    ?.classList.toggle('guest-dear', !game.state.complete && game.state.phrase === 2 && game.state.note >= 4);
  // Wrong notes do not restart the By Heart pause or interrupt a friend already calling.
  const needsByHeartHelp =
    game.state.extraHelp && !prior.extraHelp && !box.querySelector('.key.call');
  if (prior.stage !== 4 || result.advanced || needsByHeartHelp) hints();
  refreshNextCue();
  if (nudgePending && !game.state.complete && !game.cakeReady) {
    showPaw();
    const target = box.querySelector(`[data-note="${PHRASES[game.state.phrase]?.[game.state.note]}"]`);
    if (target) {
      target.classList.add('nudge');
      setTimeout(() => target.classList.remove('nudge'), 700);
    }
  }
  updateParentNote();
  save();
}

export { acceptTap, friendSings };
