import { emit, songDetail } from './events.mjs?v=783668f';
import { observeTap } from './learn_progress.mjs?v=783668f';
import {
  JAR_FULL,
  SONG_ID,
  PHRASES,

  autoStageAfterSong,
  magicIncentive,
  markStageCompleted,
  practicePress,
  press,
  validPerformance,
} from '../song.mjs?v=783668f';
import { silencePiano, sound } from './audio.mjs?v=783668f';
import { scene, startScene, resetScene } from './song_scenes.mjs?v=783668f';
import { guestHop, singNote } from './family.mjs?v=783668f';
import { showCue } from './keyboard.mjs?v=783668f';
import { consumeEchoKey } from './together.mjs?v=783668f';
import { activity, copyAfterTap, glowAfterMiss, hints, refreshNextCue, showPaw, updateParentNote } from './ladder.mjs?v=783668f';
import { save, words } from './main.mjs?v=783668f';
import { shootingStars } from './party.mjs?v=783668f';
import { burstJar, flyToJar, renderJar, showStickers } from './rewards.mjs?v=783668f';
import { box, game, helpLines, settingsPanel, songCompletionStatus, status, todayKey } from './state.mjs?v=783668f';

let wrongStreak = 0;

let lastWrongAt = -Infinity;

let inviteTimer;

const tapQueue = [];

function acceptTap(key, keyboardOrigin = null) {
  if (settingsPanel()?.open) return;
  tapQueue.push([key, keyboardOrigin]);
  while (tapQueue.length) hit(...tapQueue.shift());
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

function hit(key, keyboardOrigin) {
  const struckAt=performance.now();
  if (game.songbookPlaying) silencePiano();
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
  if (consumeEchoKey(key)) return;
  if (game.free || game.state.complete || game.practiceFinished) {
    sound(key);
    if (!game.free && document.body.matches('.celebrating')) emit('partykey', {key, ...songDetail()});
    return;
  }
  let prior = game.state,
    nudgePending = false;
  // Step 2 may hold the glow back a moment. What she presses then is a try, not a mistake.
  const cueBefore = game.nextCue,
    glowShowing = !(cueBefore?.stage === 2 && cueBefore.waiting),
    glowAt = cueBefore?.revealedAt || 0;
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
  // Magic play carries the melody on any key.
  let result = prior.stage === 1 ? press(prior, key) : practicePress(prior, key);
  game.state = result.state;
  if (result.sound)
    sound(
      result.sound,
      SONG_ID !== 'twinkle' && (prior.stage === 1 ? correct : result.advanced),
      SONG_ID === 'twinkle' || (prior.stage === 1 && !correct) || (prior.stage > 1 && !result.advanced),
    );
  const lineEnd = !!result.advanced && phraseEnd;
  emit('note', { key, struckAt, correct: key === wanted, advanced: !!result.advanced, phrase: prior.phrase,
    note: prior.note, lineEnd, ...songDetail(), stage: prior.stage });
  const unaided = observeTap(prior,key,result.advanced,lineEnd,game.state);
  if (lineEnd) emit('lineend', { phrase: prior.phrase, lines: PHRASES.length, ...songDetail() });
  copyAfterTap(prior, result);
  if (prior.stage > 1) {
    const tnow = performance.now();
    // Her pause runs from her last note, or from when the step-2 glow lit if that came later.
    const from = prior.stage === 2 && glowAt > game.lastTapAt ? glowAt : game.lastTapAt;
    if (game.lastTapAt) game.songMaxGap = Math.max(game.songMaxGap, tnow - from);
    game.lastTapAt = tnow;
    if (!result.advanced) {
      if (glowShowing) game.songWrong++;
    } else if (prior.mistakes === 0 && !prior.complete) {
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
    scene().note?.(prior);
    if (lineEnd) {
      scene().line(prior.phrase, pressed);
      if (SONG_ID !== 'twinkle' && SONG_ID !== 'anthem') { guestHop(true); singNote(); }
    }
  }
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
    const playedByHeart = game.wholeSongEvidence && game.state.stage === 4 && helpLines.size === 0;
    if (playedByHeart) game.byHeart = todayKey();
    if (game.wholeSongEvidence && game.autoMove && game.state.stage >= 1 && game.state.stage <= 4) {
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
              notes: PHRASES.flat().length,
            };
      if (song) {
        const moved = autoStageAfterSong(game.state.stage, game.songHits, song);
        game.songHits = moved.songHits;
        game.nextStage = moved.stage !== game.state.stage ? moved.stage : null;
      }
    }
    let recorded;
    if (
      game.captureEligible &&
      game.sessionNotes.length === PHRASES.flat().length &&
      game.sessionNotes.every((n, i) => n.key === PHRASES.flat()[i])
    )
      recorded = validPerformance(game.sessionNotes);
    if (recorded && !game.tooLong && game.captureEligible) game.performances[game.state.stage] = recorded;
    emit('songend', { ...songDetail(), stage: prior.stage, byHeart: playedByHeart, unaided,
      notes: recorded && !game.tooLong ? recorded : null });
    scene().end(keyboardOrigin);
    if (playedByHeart && SONG_ID !== 'twinkle') shootingStars();
    game.completedStages = markStageCompleted(game.completedStages, game.state.stage);
    game.sessionNotes = [];
    game.tooLong = false;
    game.captureEligible = true;
    showStickers();
  }
  if (game.state.complete || completedNow) status.textContent = songCompletionStatus();
  else
    status.textContent = ['', 'Magic play', 'Glow follow', 'Follow the friend', 'By heart', 'By heart'][
      game.state.stage
    ];
  // Wrong notes do not restart the By Heart pause or interrupt a friend already calling.
  const needsByHeartHelp =
    game.state.extraHelp && !prior.extraHelp && !box.querySelector('.key.call');
  if (prior.stage !== 4 || result.advanced || needsByHeartHelp) hints();
  refreshNextCue();
  if (prior.stage === 2 && !result.advanced) glowAfterMiss();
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

document.addEventListener('piano:songstart', () => startScene(false));
document.addEventListener('piano:reset', resetScene);
document.addEventListener('piano:picker', resetScene);
queueMicrotask(() => {
  if (!document.body.classList.contains('choosing')) startScene(true);
});
