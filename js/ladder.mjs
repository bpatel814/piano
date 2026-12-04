import { displayName } from './people.mjs?v=feba61a';
import { hasSeenHelp, isHerTurn, markShown, missedHere, turnWait } from './learn_progress.mjs?v=feba61a';
import { emit, songDetail } from './events.mjs?v=feba61a';
import { KEYS, PHRASES, visualDelay } from '../song.mjs?v=feba61a';
import { sound } from './audio.mjs?v=feba61a';
import { save } from './main.mjs?v=feba61a';
import { friendSings } from './play.mjs?v=feba61a';
import { box, game, helpLines, todayKey } from './state.mjs?v=feba61a';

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
    (!isHerTurn(game.state) || hasSeenHelp(game.state)) &&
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
    !isHerTurn(game.state) &&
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
  copyLater(() => {
    if (copy.phase === 'call' && !copy.rescued) callFriend(note);
  }, delay);
  copyLater(rescue, delay + callWait);
}

function rescue() {
  if (copy.phase !== 'call' || copy.rescued || !copyActive()) return;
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
  if (isHerTurn(game.state)) {
    box.querySelectorAll('.key.hint,.key.peek,.key.call').forEach(k=>k.classList.remove('hint','peek','call'));
    return;
  }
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
  const visible =
    game.state.stage === 2 ||
    (game.state.stage === 3 && copy.rescued) ||
    (game.state.stage !== 3 && game.state.extraHelp);
  if (visible) {
    if (wait) hintTimer = setTimeout(() => render(true), wait);
    else render(true);
  } else if (game.state.stage === 4 && !game.state.complete) {
    if (wait) clearTimer = setTimeout(() => render(false), wait);
    else render(false);
    hintTimer = setTimeout(() => render(true), Math.max(wait + 350, game.helpWait));
  } else {
    if (wait) hintTimer = setTimeout(() => render(false), wait);
    else render(false);
  }
}

let glowWarmTimer;

let glowStrongTimer;
let turnTimer;

function clearGlowRamp() {
  clearTimeout(turnTimer);
  clearTimeout(glowWarmTimer);
  clearTimeout(glowStrongTimer);
  game.nextCue?.key.classList.remove('glow-warm', 'glow-strong');
}

function announceTurn(waiting) {
  emit('lineturn',{...songDetail(),phrase:game.state.phrase,note:game.state.note,waiting});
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
  const turn = !!key && isHerTurn(game.state);
  if (
    game.nextCue &&
    game.nextCue.key === key &&
    game.nextCue.stage === stage &&
    game.nextCue.turn === turn &&
    game.nextCue.phrase === phrase &&
    game.nextCue.note === note
  )
    return;
  clearGlowRamp();
  game.nextCue?.key.classList.remove('cue-active', 'quiet-cue', 'soft-cue');
  game.nextCue = key ? { key, stage, phrase, note, turn } : null;
  if (!key) { announceTurn(false); return; }
  key.classList.add('cue-active');
  if (turn) {
    const cue=game.nextCue;
    const reveal=()=>{
      if (game.nextCue!==cue || panelOpen() || document.hidden || phonePortrait.matches ||
          document.body.matches('.choosing,.free-play')) return;
      key.classList.remove('quiet-cue');
      key.classList.add('soft-cue');
      markShown(game.state);
      announceTurn(false);
      if (stage >= 3) helpLines.add(phrase);
    };
    key.classList.remove('call','hint','peek');
    key.classList.add('quiet-cue');
    if (hasSeenHelp(game.state)) reveal();
    else {
      announceTurn(true);
      turnTimer=setTimeout(reveal,turnWait(game.state));
    }
    return;
  }
  announceTurn(false);
  if (stage >= 3) key.classList.add('quiet-cue');
  if (stage !== 2) return;
  markShown(game.state);
  key.classList.add('soft-cue');
  glowWarmTimer = setTimeout(() => {
    if (!panelOpen()) key.classList.add('glow-warm');
  }, 1500);
  glowStrongTimer = setTimeout(() => {
    if (panelOpen()) return;
    key.classList.remove('glow-warm');
    key.classList.add('glow-strong');
    if (pawAllowed() && performance.now() - game.lastCueAt >= 3000 && handCue.hidden) {
      game.lastCueAt = performance.now();
      showPaw();
      scheduleIdleCue(3000);
    }
  }, 3000);
}

// One exploratory miss leaves room for a correction. A second miss invites help.
function helpAfterMiss(state) {
  if (!isHerTurn(state) || !missedHere(state) || hasSeenHelp(state)) return;
  markShown(state);
  if (game.nextCue) game.nextCue.turn=false;
  refreshNextCue();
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
  'she follows the softly glowing key',
  'she follows the friend who calls her (no glow unless she needs it)',
  'by heart, a friend calls only after a pause',
];

function updateParentNote() {
  const pct = game.incentive.taps ? Math.round((100 * game.incentive.hits) / game.incentive.taps) : 0,
    who = document.querySelector('#who').value;
  let t = `She's on step ${game.state.stage}: ${STEP_WORDS[game.state.stage]}.`;
  if (game.state.stage === 1 && game.incentive.taps)
    t += ` Across saved Magic play: ${game.incentive.hits} of ${game.incentive.taps} taps matched the glowing key (${pct}%).`;
  const nextLabel = ['', 'Magic play', 'Glow follow', 'Follow the friend', 'By heart'][game.nextStage];
  if (!game.autoMove) t += ' Step chosen by you.';
  else if (nextLabel) t += ` Next song: ${nextLabel} (step ${game.nextStage}).`;
  else t += ' Automatic step changes start with the next song.';
  if (game.byHeart) t += ` Last played a song by heart on ${game.byHeart}.`;
  t += ` Playing for ${displayName(who)}.`;
  if (game.playedToday.date === todayKey() && game.playedToday.who.length)
    t += ` Played for today: ${game.playedToday.who.map(displayName).join(', ')}.`;
  document.querySelector('#parent-note').textContent = t;
}

function initIdle() {
  function resumeTurn() {
    if (document.hidden || phonePortrait.matches || !game.nextCue?.turn) return;
    game.nextCue.turn = false;
    refreshNextCue();
  }
  document.addEventListener('visibilitychange',resumeTurn);
  phonePortrait.addEventListener('change',resumeTurn);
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
      if (!e.target?.closest?.('.key')) activity();
    });
}

function initAutoMove() {
  document.querySelector('#auto-move').addEventListener('change', (e) => {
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
  helpAfterMiss,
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
