import { displayName } from './people.mjs?v=a1a2212';
import { emit, songDetail } from './events.mjs?v=a1a2212';
import { askForGlow, introductoryWait, offerFind, markShown } from './learn_progress.mjs?v=a1a2212';
import { KEYS, PHRASES, SONG_ID, visualDelay } from '../song.mjs?v=a1a2212';
import { sfx, sound } from './audio.mjs?v=a1a2212';
import { save } from './main.mjs?v=a1a2212';
import { friendSings } from './play.mjs?v=a1a2212';
import { box, game, helpLines, todayKey } from './state.mjs?v=a1a2212';

let hintTimer;

let clearTimer;

let idleTimer;

let lastVisualAt = -Infinity;
let panelPaused = false;
const panelOpen = () => !!document.querySelector('#settings')?.open || document.body.dataset.together === 'echo';
const phonePortrait = window.matchMedia('(orientation: portrait) and (max-width: 560px)');
const byHeartCovered = () =>
  game.state.stage === 4 && (document.hidden || phonePortrait.matches || document.body.classList.contains('choosing'));

const handCue = document.querySelector('#hand-cue');
const findHelp = document.createElement('button');
findHelp.id = 'find-help';
findHelp.type = 'button';
findHelp.hidden = true;
findHelp.setAttribute('aria-label','Show me the piano key');
const helpArt = new Image();
helpArt.alt = '';
helpArt.draggable = false;

document.body.append(findHelp);
let nudgeTimer;
function showFind(cue) {
  // A steady picture on the music ledge names the friend without indicating
  // its position on the keyboard. By heart shows a generic piano instead.
  helpArt.src = cue.stage===4 ? './art/valley/piano-controls.webp' : cue.key.querySelector('img.idle').src;
  if (!helpArt.parentNode) findHelp.append(helpArt);
  findHelp.hidden=false;
  findHelp.dataset.step=String(cue.stage);
  findHelp.classList.remove('inviting');
  clearTimeout(nudgeTimer);
  nudgeTimer=setTimeout(()=>{
    if (game.nextCue===cue && !findHelp.hidden) findHelp.classList.add('inviting');
  },1600);
  emit('findturn',{...songDetail(),stage:cue.stage,phrase:cue.phrase,note:cue.note,key:cue.key.dataset.note});
}
function requestLocation() {
  const cue = game.nextCue;
  if (!cue || findHelp.hidden || panelOpen() || document.hidden) return;
  askForGlow(game.state);
  findHelp.hidden=true;
  if (cue.stage===2) revealGlow(cue,true);
  else if (cue.stage===3) rescue();
  else {
    helpLines.add(game.state.phrase);
    hints();
    // Make the requested position visible immediately.
    callFriend(PHRASES[cue.phrase][cue.note],true);
  }
}
findHelp.addEventListener('click',requestLocation);

function positionHandCue() {
  const note = game.free ? KEYS[0] : PHRASES[game.state.phrase]?.[game.state.note],
    key = note && box.querySelector(`[data-note="${note}"]`);
  if (!key) return;
  const size = Math.round(Math.max(44, Math.min(84, key.offsetWidth * 0.72, key.offsetHeight * 0.34)));
  handCue.style.width = handCue.style.height = `${size}px`;
  handCue.style.left = `${Math.max(0, Math.min(box.clientWidth - size, key.offsetLeft + key.offsetWidth / 2 - size / 2))}px`;
  handCue.style.top = `${Math.max(0, key.offsetTop + key.offsetHeight * 0.25 - size / 2)}px`;
  handCue.style.bottom = 'auto';
  handCue.dataset.note = note;
}

// P06: the one way to show the paw. Always called after the song state has moved on, so paw and glow agree.
function showPaw() {
  markShown(game.state);
  positionHandCue();
  handCue.hidden = false;
  handCue.classList.remove('demonstrate');
  void handCue.offsetWidth;
  handCue.classList.add('demonstrate');
}

function pawAllowed() {
  return (
    // Step 2: the hand never shows before the glow does.
    !(game.state.stage === 2 && game.nextCue?.waiting) &&
    !document.hidden &&
    !byHeartCovered() &&
    !panelOpen() &&
    !document.body.classList.contains('choosing') &&
    (game.free ||
      (!game.cakeReady &&
        !game.state.complete &&
        !game.practiceFinished &&
        (game.state.stage < 3 || game.state.extraHelp)))
  );
}

function scheduleIdleCue(delay) {
  clearTimeout(idleTimer);
  idleTimer = setTimeout(() => {
    if (!pawAllowed()) return;
    const remaining = 3000 - (performance.now() - game.lastCueAt);
    if (remaining > 0) {
      scheduleIdleCue(remaining);
      return;
    }
    game.lastCueAt = performance.now();
    showPaw();
    scheduleIdleCue(3000);
  }, delay);
}

function activity() {
  handCue.hidden = true;
  handCue.classList.remove('demonstrate');
  game.lastCueAt = performance.now();
  scheduleIdleCue(3000);
}

// Step 3, Follow the friend (docs/LEARNING_STEPS_20261120.md; replaced Copy me on Nov 20). No glow: the friend on the next
// key calls her (hops, opens its singing mouth, sings its own note softly) and keeps bobbing until she taps it. After two
// wrong keys, or a wait that adapts (2 s to start, 1.2-3.5 s: +0.3 s per line she manages alone, -0.5 s when she needed
// help), the soft step-2 glow joins the friend. Step 4 uses the same call, only after its own pause (helpWait).
// The copy* names stay so the save/resume/picker hooks did not have to move.
const copy = { phase: null, wrong: 0, rescued: false, lineRescued: false, timers: [] };

let callWait = 2000;

function copyClear() {
  copy.timers.splice(0).forEach(clearTimeout);
  box.querySelectorAll('.key.call').forEach((k) => k.classList.remove('call'));
}

function copyStop() {
  copyClear();
  copy.phase = null;
  copy.rescued = false;
}

function copyLater(fn, ms) {
  copy.timers.push(setTimeout(fn, ms));
}

function copyActive() {
  return (
    game.state.stage === 3 &&
    !panelOpen() &&
    !game.free &&
    !game.state.complete &&
    !game.practiceFinished &&
    !document.body.classList.contains('choosing')
  );
}

// The friend calls visually. Delayed help can whisper after a touch has unlocked audio.
function callFriend(note, whisper = false) {
  if (panelOpen()) return;
  const key = note && box.querySelector(`[data-note="${note}"]`);
  if (!key) return;
  markShown(game.state);
  key.classList.remove('call');
  void key.offsetWidth;
  key.classList.add('call');
  friendSings(key);
  if (whisper && !game.muted && game.audio?.state === 'running') sound(note, false, true);
}

function startPiece(delay = 450) {
  copyStop();
  if (!copyActive()) return;
  copy.phase = 'call';
  copy.wrong = 0;
  refreshNextCue();
  hints();
  const note = PHRASES[game.state.phrase][game.state.note];
  if (offerFind(game.state)) return;
  copyLater(() => {
    if (copy.phase === 'call' && !copy.rescued) callFriend(note);
  }, delay);
  copyLater(rescue, delay + callWait);
}

function rescue() {
  if (copy.phase !== 'call' || copy.rescued || !copyActive()) return;
  findHelp.hidden=true;
  copy.rescued = true;
  copy.lineRescued = true;
  helpLines.add(game.state.phrase);
  callFriend(PHRASES[game.state.phrase][game.state.note], true);
  hints();
}

function copyAfterTap(prior, result) {
  if (prior.stage !== 3) return;
  if (!result.advanced) {
    copy.wrong++;
    if (copy.wrong >= 2) rescue();
    return;
  }
  const lineDone = game.state.complete || game.state.phrase !== prior.phrase;
  if (lineDone) {
    callWait = copy.lineRescued ? Math.max(1200, callWait - 500) : Math.min(3500, callWait + 300);
    copy.lineRescued = false;
  }
  copyStop();
  if (copyActive()) startPiece(lineDone ? 700 : 380);
}

function hints() {
  clearTimeout(hintTimer);
  clearTimeout(clearTimer);
  if (byHeartCovered()) {
    box.querySelectorAll('.key.call,.key.hint').forEach((key) => key.classList.remove('call', 'hint'));
    return;
  }
  if (panelOpen()) return;
  const now = performance.now();
  const wait = visualDelay(now, lastVisualAt);
  const render = (showHint) => {
    if (panelOpen() || byHeartCovered()) return;
    lastVisualAt = performance.now();
    box
      .querySelectorAll('.key')
      .forEach((b) => b.classList.remove('hint', 'peek', ...(game.state.stage === 3 ? [] : ['call'])));
    if (game.state.complete || game.practiceFinished || game.free) return;
    const notes = PHRASES[game.state.phrase];
    if (!showHint) return;
    markShown(game.state);
    const current = box.querySelector(`[data-note="${notes[game.state.note]}"]`);
    if (game.state.stage === 4 && current) {
      callFriend(notes[game.state.note], true);
      helpLines.add(game.state.phrase);
      hintTimer = setTimeout(() => {
        if (!panelOpen() && !byHeartCovered()) current.classList.add('hint');
      }, 1500);
      return;
    }
    current?.classList.add('hint');
  };
  // Step 2's glow belongs to refreshNextCue, which may hold it back a moment. Here it only clears old marks.
  const visible =
    (game.state.stage === 3 && copy.rescued) ||
    (game.state.stage !== 3 && game.state.extraHelp);
  if (visible) {
    if (wait) hintTimer = setTimeout(() => render(true), wait);
    else render(true);
  } else if (game.state.stage === 4 && !game.state.complete) {
    if (wait) clearTimer = setTimeout(() => render(false), wait);
    else render(false);
    if (!offerFind(game.state)) hintTimer = setTimeout(() => render(true), Math.max(wait + 350, game.helpWait));
  } else {
    if (wait) hintTimer = setTimeout(() => render(false), wait);
    else render(false);
  }
}

let glowWarmTimer;

let glowStrongTimer;
let turnTimer;

function clearGlowRamp() {
  clearTimeout(nudgeTimer);
  findHelp.hidden=true;
  clearTimeout(turnTimer);
  clearTimeout(glowWarmTimer);
  clearTimeout(glowStrongTimer);
  game.nextCue?.key.classList.remove('glow-warm', 'glow-strong');
}

// Step 2: the glow appears softly, warms at 1.5 s and is at full strength with the hand at 3 s.
// After a wrong key it starts warm and is at full strength 1.5 s later.
function revealGlow(cue, boosted = false) {
  clearTimeout(turnTimer);
  if (game.nextCue !== cue) return;
  const { key } = cue;
  if (panelOpen() || document.hidden || phonePortrait.matches || document.body.matches('.choosing,.free-play')) {
    // Out of sight: keep it waiting. Coming back reveals it at once (initIdle).
    cue.waiting = true;
    key.classList.add('quiet-cue');
    return;
  }
  findHelp.hidden=true;
  cue.waiting = false;
  cue.revealedAt = performance.now();
  key.classList.remove('quiet-cue');
  key.classList.add('soft-cue');
  markShown(game.state, boosted);
  // The idle hand counts from when the glow appeared, never from the quiet moment before it.
  game.lastCueAt = Math.max(game.lastCueAt || 0, cue.revealedAt);
  clearTimeout(glowWarmTimer);
  clearTimeout(glowStrongTimer);
  const warm = () => {
    if (!panelOpen() && game.nextCue === cue) key.classList.add('glow-warm');
  };
  if (boosted) warm();
  else glowWarmTimer = setTimeout(warm, 1500);
  glowStrongTimer = setTimeout(() => strongGlow(cue), boosted ? 1500 : 3000);
}

function strongGlow(cue) {
  if (panelOpen() || game.nextCue !== cue || cue.waiting) return;
  clearTimeout(glowWarmTimer);
  clearTimeout(glowStrongTimer);
  cue.key.classList.remove('glow-warm');
  cue.key.classList.add('glow-strong');
  if (pawAllowed() && performance.now() - game.lastCueAt >= 3000 && handCue.hidden) {
    game.lastCueAt = performance.now();
    showPaw();
    scheduleIdleCue(3000);
  }
}

// One slip lets her find her own way back, however long it takes. A second
// miss or touching the friend on the ledge requests the actual key.
function glowAfterMiss() {
  const cue = game.nextCue;
  if (!cue || cue.stage !== 2 || game.state.complete || game.state.stage !== 2) return;
  if (cue.waiting) {
    if (cue.missed) requestLocation();
    else {
      cue.missed = true;
      clearTimeout(turnTimer);
    }
    return;
  }
  if (cue.key.classList.contains('glow-strong')) return;
  if (cue.key.classList.contains('glow-warm')) {
    strongGlow(cue);
    return;
  }
  clearTimeout(glowWarmTimer);
  clearTimeout(glowStrongTimer);
  cue.key.classList.add('glow-warm');
  glowStrongTimer = setTimeout(() => strongGlow(cue), 1500);
}

function refreshNextCue() {
  const { stage, phrase, note } = game.state;
  const expected =
    !panelOpen() &&
    !game.free &&
    !game.state.complete &&
    !game.practiceFinished &&
    !document.body.classList.contains('choosing') &&
    PHRASES[phrase]?.[note];
  const key = expected && box.querySelector(`[data-note="${expected}"]`);
  if (
    game.nextCue &&
    game.nextCue.key === key &&
    game.nextCue.stage === stage &&
    game.nextCue.phrase === phrase &&
    game.nextCue.note === note
  ) {
    if (game.glowNow) {
      game.glowNow = false;
      if (game.nextCue.waiting && stage === 2) revealGlow(game.nextCue);
    }
    return;
  }
  clearGlowRamp();
  game.nextCue?.key.classList.remove('cue-active', 'quiet-cue', 'soft-cue');
  game.nextCue = key ? { key, stage, phrase, note, waiting: false, revealedAt: 0 } : null;
  const returning = game.glowNow;
  if (key) game.glowNow = false;
  if (!key) return;
  key.classList.add('cue-active');
  if (stage >= 3) key.classList.add('quiet-cue');
  const cue = game.nextCue;
  if (stage >= 2 && (stage !== 2 || !returning) && offerFind(game.state)) {
    cue.waiting=true;
    key.classList.remove('hop');
    key.classList.add('quiet-cue');
    showFind(cue);
    const delay=introductoryWait(game.state);
    if (delay) turnTimer=setTimeout(()=>{
      if (game.nextCue===cue && cue.waiting && !panelOpen() && !document.hidden) requestLocation();
    },delay);
  } else if (stage===2) revealGlow(cue);

}

// Grown-up settings interrupt child guidance, not the song or the replay controls.
function syncChildCuesForPanel() {
  const open = panelOpen();
  if (open === panelPaused) return;
  panelPaused = open;
  activity();
  refreshNextCue();
  if (open) {
    clearTimeout(idleTimer);
    clearTimeout(hintTimer);
    clearTimeout(clearTimer);
    copyClear();
    box.querySelectorAll('.key.hint,.key.peek').forEach((key) => key.classList.remove('hint', 'peek'));
    return;
  }
  hints();
  if (!copyActive()) return;
  if (copy.phase !== 'call') {
    startPiece();
    return;
  }
  if (offerFind(game.state)) return;
  const note = PHRASES[game.state.phrase]?.[game.state.note];
  copyLater(() => callFriend(note), 450);
  if (!copy.rescued) copyLater(rescue, 450 + callWait);
}

function syncAutoSwitch() {
  const box = document.querySelector('#auto-move');
  if (box) box.checked = game.autoMove;
}

function pinStage() {
  game.autoMove = false;
  game.nextStage = null;
  game.songHits = [];
  syncAutoSwitch();
}

const STEP_WORDS = [
  '',
  'any key plays the song',
  'the first key lights. She can match the pictured friend or touch its picture to light the key',
  'she finds the pictured friend on the keys, with a light when she asks',
  'by heart, with a hand she can touch for help',
];

function updateParentNote() {
  const pct = game.incentive.taps ? Math.round((100 * game.incentive.hits) / game.incentive.taps) : 0,
    who = document.querySelector('#who').value;
  let t = `She's on step ${game.state.stage}: ${STEP_WORDS[game.state.stage]}.`;
  if (game.state.stage === 1 && game.incentive.taps)
    t += ` Across saved Magic play: ${game.incentive.hits} of ${game.incentive.taps} taps matched the glowing key (${pct}%).`;
  t += ' You choose when to change steps.';
  if (game.byHeart) t += ` Last played a song by heart on ${game.byHeart}.`;
  t += ` Playing for ${displayName(who)}.`;
  if (game.playedToday.date === todayKey() && game.playedToday.who.length)
    t += ` Played for today: ${game.playedToday.who.map(displayName).join(', ')}.`;
  document.querySelector('#parent-note').textContent = t;
}

// A note she found before the glow: its friend gives a little hop. Skipped when the next note is the
// same key, so the hop never points at what comes next.
function cheerNote({ detail }) {
  if (game.free || detail.song==='anthem') return;
  const key = box.querySelector(`[data-note="${detail.key}"]`);
  if (!key || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (!game.state.complete && PHRASES[game.state.phrase]?.[game.state.note] === detail.key) return;
  setTimeout(() => {
    if (document.hidden || panelOpen() || detail.song!==SONG_ID ||
        (!game.state.complete && PHRASES[game.state.phrase]?.[game.state.note]===detail.key)) return;
    key.classList.remove('hop');
    void key.offsetWidth;
    key.classList.add('hop');
    setTimeout(() => key.classList.remove('hop'), 600);
  }, 340);
}

// A line she played all by herself: a rising music-box chime, and the friends hop in a wave along the keys.
function cheerLine({detail}) {
  if (detail.song==='twinkle' || detail.song==='anthem') return;
  sfx('won');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || game.state.complete) return;
  box.querySelectorAll('.key').forEach((key, i) =>
    setTimeout(() => {
      if (document.hidden || panelOpen() || game.free || detail.song!==SONG_ID ||
          (!game.state.complete && PHRASES[game.state.phrase]?.[game.state.note]===key.dataset.note)) return;
      key.classList.remove('hop');
      void key.offsetWidth;
      key.classList.add('hop');
      setTimeout(() => key.classList.remove('hop'), 600);
    }, 380 + i * 70),
  );
}

function initIdle() {
  // Back at the keys (app switch, phone turned, page restored): a waiting step-2 glow lights at once.
  function resumeTurn() {
    if (document.hidden || phonePortrait.matches) return;
    const cue = game.nextCue;
    if (cue?.waiting && cue.stage === 2) revealGlow(cue);
  }
  document.addEventListener('visibilitychange',resumeTurn);
  phonePortrait.addEventListener('change',resumeTurn);
  window.addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    game.glowNow = true;
    refreshNextCue();
  });
  document.addEventListener('piano:notefound', cheerNote);
  document.addEventListener('piano:lineowned', cheerLine);
  phonePortrait.addEventListener('change', () => {
    if (game.state.stage !== 4 || document.body.classList.contains('choosing')) return;
    // While the turn prompt covers the keyboard, stop By Heart guidance.
    // Returning to the keys starts the pause again on the same note.
    activity();
    hints();
  });
  let pawFrame;
  window.addEventListener('resize', () => {
    cancelAnimationFrame(pawFrame);
    pawFrame = requestAnimationFrame(() => {
      if (!handCue.hidden) positionHandCue();
    });
  });

  scheduleIdleCue(3000);

  for (const event of ['pointerdown', 'keydown'])
    document.addEventListener(event, (e) => {
      if (e.target?.closest?.('.key')) return;
      activity();
      // If the window lost focus without telling us it came back, her next touch brings the glow back.
      if (!game.nextCue) {
        game.glowNow = true;
        refreshNextCue();
        game.glowNow = false;
      }
    });
}

function initAutoMove() {
  document.querySelector('#auto-move')?.addEventListener('change', (e) => {
    game.autoMove = e.currentTarget.checked;
    game.nextStage = null;
    game.songHits = [];
    updateParentNote();
    save();
  });
}

export {
  activity,
  clearGlowRamp,
  clearTimer,
  copy,
  copyActive,
  copyAfterTap,
  copyStop,
  handCue,
  hintTimer,
  hints,
  glowAfterMiss,
  idleTimer,
  initAutoMove,
  initIdle,
  pinStage,
  positionHandCue,
  refreshNextCue,
  scheduleIdleCue,
  showPaw,
  startPiece,
  syncAutoSwitch,
  syncChildCuesForPanel,
  updateParentNote,
};
