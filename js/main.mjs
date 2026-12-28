// Must stay first: it decides whose save every other module opens.
import { ownSaveKeys } from './player_store.mjs?v=5109452';
import { handleVisitHistory, initTreehouseSetup, restoreVisit, restoreQuiet, stopVisitForBreak } from './visit.mjs?v=5109452';
import { initPlayers } from './player_view.mjs?v=5109452';
import { shopInPiano } from './shop_orders.mjs?v=5109452';
import { readKeyboardSave, writeKeyboardSave } from './keyboard_save.mjs?v=5109452';
import { displayName } from './people.mjs?v=5109452';
import { abandonTake } from './learn_progress.mjs?v=5109452';
import { initLineView } from './learn_view.mjs?v=5109452';
import { initTogether } from './together.mjs?v=5109452';
import { emit, songStart } from './events.mjs?v=5109452';
import { initSeason } from './season.mjs?v=5109452';
import { initAgainTakeover } from './again_takeover.mjs?v=5109452';
import { appleTouch, initHomeScreen, installedApp } from './home_screen.mjs?v=5109452';
import { initGarden } from './garden.mjs?v=5109452';
import {
  FAMILY,
  JAR_FULL,
  SONG_ID,
  compatibleSave,
  markStageCompleted,
  migrateSave,
  newPractice,
  newSong,
  restoreProgress,
  validAway,
  validFinalDraft,
  validIncentive,
  validPerformance,
  validPlayedToday,
  validSongHits,
} from '../song.mjs?v=5109452';
import { initMute, sfx } from './audio.mjs?v=5109452';
import { initCandles, renderCandles } from './candles.mjs?v=5109452';
import { initFamily } from './family.mjs?v=5109452';
import { initFreePlay, initKeyboard, interruptPiano } from './keyboard.mjs?v=5109452';
import {
  activity,
  handCue,
  hints,
  initAutoMove,
  initIdle,
  pinStage,
  positionHandCue,
  refreshNextCue,
  startPiece,
  syncAutoSwitch,
  updateParentNote,
} from './ladder.mjs?v=5109452';
import { initFullscreen, initPanel, initStages, openStageSettings, updateStagePictures } from './panel.mjs?v=5109452';
import { endCelebration, renderStars, restoreFinale } from './party.mjs?v=5109452';
import { chooseSong, initPicker, openPicker, wobbleSongChoice } from './picker.mjs?v=5109452';
import { renderJar, showStickers } from './rewards.mjs?v=5109452';
import { game, helpLines, songCompletionStatus, status, todayKey } from './state.mjs?v=5109452';
import { mountSettings } from './settings-view.mjs?v=5109452';
import { installBreakTimer } from './break.mjs?v=5109452';
import { setBreakAudio } from './audio.mjs?v=5109452';
// The Piano's ice cream shop is retired (see js/shop_orders.mjs). It loads only when switched back on.
if (shopInPiano) import('./shop.mjs?v=5109452');

const lines = [
  ['Hap', 'py', 'birth', 'day', 'to', 'you'],
  ['Hap', 'py', 'birth', 'day', 'to', 'you'],
  ['Hap', 'py', 'birth', 'day', 'dear', 'Ray', 'na'],
  ['Hap', 'py', 'birth', 'day', 'to', 'you'],
];

const lyric = document.querySelector('#lyrics');

function words(phrase, note) {
  if (SONG_ID !== 'birthday' || !lines[phrase]) {
    lyric.replaceChildren();
    return;
  }
  const line = [...lines[phrase]];
  if (phrase === 2) {
    line[5] = displayName(document.querySelector('#who').value);
    line[6] = '♪';
  }
  lyric.replaceChildren(
    ...line.map((word, i) => {
      let s = document.createElement('span');
      s.textContent = word + ' ';
      if (i === note) s.style.fontWeight = 'bold';
      return s;
    }),
  );
}

// Give the standalone activity one history entry so device Back returns to Valley.
// Stress report, Nov 16: a stray Back or a resting finger must never drop her out of the game mid-song.
// Back (and holding Home) during the song or the ending goes to the picker; only from the picker does it leave.
const homeDoor = document.querySelector('.topbar a');
const valley = new URL(homeDoor.href);
const world = new URLSearchParams(location.search).get('world');
const validWorld = id => typeof id === 'string' && /^[a-z]{1,16}$/.test(id);
let worldId = validWorld(world) ? world : null;
try {
  if (worldId) sessionStorage.setItem('piano-valley-world', worldId);
  else if (world === null) worldId = sessionStorage.getItem('piano-valley-world');
  else sessionStorage.removeItem('piano-valley-world');
} catch {}
if (validWorld(worldId)) valley.searchParams.set('world', worldId);
homeDoor.href = valley.href;

function leaveOrPicker() {
  if (document.body.matches('.choosing:not(.selecting)')) {
    // The Home Screen Piano on iPad keeps its own saves; the Valley opened from inside it may not show hers, so she
    // stays on the song hill there. She leaves with the iPad's own Home gesture.
    if (appleTouch() && installedApp()) return;
    interruptPiano();
    window.location?.assign(homeDoor.href);
    return;
  }
  openPicker('home');
}

function reset(persist = true) {
  abandonTake(persist);
  interruptPiano();
  endCelebration();
  if (game.jarResetTimer) {
    clearTimeout(game.jarResetTimer);
    game.jarResetTimer = 0;
    document.querySelector('#firefly-jar')?.classList.remove('jar-full');
    if (game.incentive.fireflies >= JAR_FULL) game.incentive = { ...game.incentive, fireflies: 0 };
  }
  game.nextStage = null;
  game.wholeSongEvidence = true;
  game.songTapCount = 0;
  game.songHitCount = 0;
  game.songWrong = 0;
  game.songMaxGap = 0;
  game.lastTapAt = 0;
  helpLines.clear();
  document.querySelector('#tone-choices').hidden = true;
  document.querySelector('#child-free').setAttribute('aria-label', 'Free play');
  game.practiceFinished = false;
  game.pendingHintScroll = false;
  game.cueNote = null;
  document.querySelector('#key-cue').textContent = '';
  const wasFree = game.free;
  game.free = false;
  document.body.classList.remove('free-play');
  if (wasFree) emit('free', { on: false });
  document.querySelector('#free').innerHTML =
    '<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4"><rect x="7" y="17" width="50" height="34" rx="7"/><path d="M20 18v32M32 18v32M44 18v32"/></svg><span>Free play</span>';
  let stage = Number(document.querySelector('#learning-stage').value);
  game.state = stage === 1 ? newSong(stage) : newPractice(stage);
  if (stage >= 4) handCue.hidden = true;
  updateStagePictures();
  renderJar();
  updateParentNote();
  game.sessionNotes = [];
  game.tooLong = false;
  game.captureEligible = true;
  game.candles = [false, false, false, false];
  game.cakeReady = false;
  endCelebration();
  renderCandles();
  renderStars();
  words(0, 0);
  status.textContent = ['', 'Magic play', 'Follow', 'Follow the friend', 'By heart'][game.state.stage] || '';
  hints();
  refreshNextCue();
  activity();
  showStickers();
  if (persist) {
    save();
    songStart();
  }
  if (game.state.stage === 3) startPiece(900);
}

const KEY = 'birthday-piano-prototype-v1';

let writable = true;

// An unreadable save or incompatible format is copied
// once to KEY.bad-<time>. Additional top-level fields do not invalidate known progress.
function quarantineSave(raw) {
  try {
    for (const k of ownSaveKeys()) if (k.startsWith(KEY + '.bad-')) localStorage.removeItem(k);
    localStorage.setItem(`${KEY}.bad-${Date.now()}`, String(raw));
    localStorage.removeItem(KEY);
  } catch {
    writable = false;
  }
}

function save() {
  if (!writable) {
    status.textContent = 'Saved progress cannot be safely updated on this device.';
    return;
  }
  try {
    writeKeyboardSave(localStorage, KEY, {
        v: 1,
        stage: Number(document.querySelector('#learning-stage').value),
        who: document.querySelector('#who').value,
        state: game.state,
        completedStages: game.completedStages,
        performances: game.performances,
        candles: game.candles,
        cakeReady: game.cakeReady,
        // The burst timer is visual only after a reload. Save the emptied jar immediately.
        incentive: game.jarResetTimer ? { ...game.incentive, fireflies: 0 } : game.incentive,
        sound: document.querySelector('#sound').value,
        fullscreenPreference: game.fullscreenPreference,
        autoMove: game.autoMove,
        songHits: game.songHits,
        playedToday: game.playedToday,
        volume: game.volume,
        panelTheme: game.panelTheme,
        song: SONG_ID,
        ...(game.away.length ? { away: game.away } : {}),
        ...(game.byHeart ? { byHeart: game.byHeart } : {}),
        ...(game.nextStage ? { nextStage: game.nextStage } : {}),
        ...(validFinalDraft(game.state, game.sessionNotes) ? { finalDraft: game.sessionNotes } : {}),
    });
  } catch {
    status.textContent = 'Saving is unavailable on this device.';
  }
}

function initWords() {
  words(0, 0);
}

function initHistory() {
  try {
    if (!history.state?.birthdayPiano) window.history?.pushState({ birthdayPiano: true }, '');
    window.addEventListener('popstate', event => {
      if (handleVisitHistory(event.state)) return;
      const choosing = document.body.classList.contains('choosing');
      leaveOrPicker();
      if (!choosing)
        try {
          window.history.pushState({ birthdayPiano: true }, '');
        } catch {}
    });
  } catch {}
}

function initProgress() {
  document.querySelector('#next').onclick = () => {
    if (game.state.stage < 5 && game.completedStages.includes(game.state.stage)) {
      if (document.querySelector('#learning-stage').disabled) {
        openStageSettings();
        status.textContent = 'A grown-up can unlock the next stage.';
        return;
      }
      pinStage();
      document.querySelector('#learning-stage').value = String(game.state.stage + 1);
      reset();
    }
  };

  document.querySelector('#again').onclick = reset;

  document.querySelector('#child-again').onclick = (e) => {
    const returnToKeys = e.detail === 0 && document.activeElement === e.currentTarget;
    sfx('again');
    reset();
    if (returnToKeys) document.querySelector('#keys .key')?.focus();
  };

  document.querySelector('#learning-stage').onchange = () => {
    pinStage();
    reset();
  };
}

function restoreSession() {
  try {
    const raw = localStorage.getItem(KEY);
    let saved = null;
    if (raw != null && raw !== '') {
      try {
        saved = readKeyboardSave(localStorage, JSON.parse(raw));
      } catch {
        saved = undefined;
      }
      if (saved === undefined || (saved !== null && !compatibleSave(saved))) {
        quarantineSave(raw);
        saved = null;
      }
    }
    if (writable && saved) saved = migrateSave(saved);
    if (writable && saved) chooseSong(saved.song || 'birthday');
    if (writable && saved) {
      if (['sine', 'triangle', 'bell'].includes(saved.sound))
        document.querySelector('#sound').value = saved.sound;
      game.fullscreenPreference = saved.fullscreenPreference === true;
      game.autoMove = saved.autoMove !== false;
      if (validAway(saved.away)) game.away = [...saved.away];
      if (typeof saved.byHeart === 'string') game.byHeart = saved.byHeart;
      if (typeof saved.volume === 'number' && saved.volume >= 0.2 && saved.volume <= 1)
        game.volume = saved.volume;
      if (['auto', 'light', 'dark'].includes(saved.panelTheme)) game.panelTheme = saved.panelTheme;
      if (validPlayedToday(saved.playedToday) && saved.playedToday.date === todayKey())
        game.playedToday = { date: saved.playedToday.date, who: [...saved.playedToday.who] };
      if (validSongHits(saved.songHits)) game.songHits = [...saved.songHits];
    }
    if (writable && saved && validIncentive(saved.incentive)) {
      game.incentive = { ...saved.incentive };
      renderJar();
    }
    if (
      writable &&
      saved &&
      saved.v === 1 &&
      Number.isInteger(saved.stage) &&
      saved.stage >= 1 &&
      saved.stage <= 5
    ) {
      document.querySelector('#learning-stage').value = String(saved.stage);
      game.completedStages = markStageCompleted(saved.completedStages, 0);
      if (
        Array.isArray(saved.candles) &&
        saved.candles.length === 4 &&
        saved.candles.every((x) => typeof x === 'boolean')
      ) {
        game.candles = [...saved.candles];
        game.cakeReady = saved.cakeReady === true && (saved.stage === 1 || saved.state?.complete === true);
        renderCandles();
      }
      if (saved.performances && typeof saved.performances === 'object')
        for (const st of [1, 2, 3, 4, 5]) {
          const notes = validPerformance(saved.performances[st]);
          if (notes) game.performances[st] = notes;
        }
      showStickers();
      if (FAMILY.includes(saved.who)) document.querySelector('#who').value = saved.who;
      reset(false);
      let restored = restoreProgress(saved);
      if (restored && restored.stage === saved.stage) {
        game.state = restored;
        document.body?.classList.remove('choosing');
        status.textContent = game.state.complete
          ? songCompletionStatus()
          : ['', 'Magic play', 'Glow follow', 'Follow the friend', 'By heart', 'By heart'][game.state.stage];
        // Saved progress restores the tune, not the difficulty or help history from before reload.
        game.wholeSongEvidence = !restored.phrase && !restored.note && !restored.mistakes;
        game.captureEligible = game.state.phrase === 0 && game.state.note === 0;
        const restoredDraft = validFinalDraft(game.state, saved.finalDraft);
        if (restoredDraft) {
          game.sessionNotes = restoredDraft;
          game.startedAt = performance.now() - restoredDraft.at(-1).ms;
          game.captureEligible = true;
        }
        if (
          Array.isArray(saved.candles) &&
          saved.candles.length === 4 &&
          saved.candles.every((x) => typeof x === 'boolean')
        ) {
          game.candles = [...saved.candles];
          game.cakeReady = saved.cakeReady === true && (saved.stage === 1 || saved.state?.complete === true);
          renderCandles();
        }
        words(game.state.phrase, game.state.note);
        hints();
        refreshNextCue();
        activity();
        showStickers();
      }
    }
    // A queued step from an older build is never applied without a grown-up.
    game.nextStage = null;
  } catch {
    writable = false;
  }

  syncAutoSwitch();

  renderStars();

  if (game.state.stage === 3 && !game.state.complete && !document.body.classList.contains('choosing')) {
    refreshNextCue();
    startPiece(900);
  }

  if (game.cakeReady || game.state.complete) handCue.hidden = true;
  else positionHandCue();

  document.querySelector('#learning-stage').addEventListener('change', save);

  document.querySelector('#sound').addEventListener('change', save);
}

function finishBoot() {
  restoreFinale();

  window.__pianoReady = true;

  document.documentElement.classList.add('boot-ok');
  // Item 9: offline support once the game is running (never blocks play; ignored where unsupported).
  try {
    if ('serviceWorker' in navigator && location.protocol !== 'file:')
      navigator.serviceWorker.register('./sw.js').catch(() => {});
  } catch {}

  try {
    sessionStorage.removeItem('piano-boot-reload');
    const u = new URL(location.href);
    if (u.searchParams.has('fresh')) {
      u.searchParams.delete('fresh');
      history.replaceState(history.state, '', u.toString());
    }
  } catch {}

  if (document.body.classList.contains('choosing')) {
    emit('picker', { reason: 'open' });
    wobbleSongChoice();
  } else if (!game.state.complete && !game.state.phrase && !game.state.note) songStart();
}

export { leaveOrPicker, reset, save, words };

mountSettings();
initPlayers();
initSeason();
initAgainTakeover();
initWords();
initIdle();
initHistory();
initAutoMove();
initKeyboard();
initMute();
restoreQuiet();
initFamily();
initCandles();
initPanel();
initTreehouseSetup();
initFreePlay();
initStages();
initProgress();
restoreSession();
initFullscreen();
initHomeScreen();
initPicker();
initLineView();
initGarden();
initTogether();
finishBoot();

installBreakTimer({
  key: 'birthday-piano-play-session-v2', parent: document.querySelector('#settings-view'),
  checked: true, pause(locked) {
    setBreakAudio(locked);
    if (locked) stopVisitForBreak();
  }
});
restoreVisit(history.state);
