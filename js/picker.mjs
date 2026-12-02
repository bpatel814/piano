import { chooseSong, confirmSong, initShelf, syncShelf, wobbleSongChoice } from './shelf.mjs?v=bb9b349';
import { emit, songDetail } from './events.mjs?v=bb9b349';
import { PHRASES, SONG_ID } from '../song.mjs?v=bb9b349';
import { buildBirthdays, dailyInvite, decorateInvite, rememberPlay, resetTodayPlays, takeHatMoment } from './today_invite.mjs?v=bb9b349';
import { answerPerson, cancelWalk, startPickerIdle, stopPickerIdle, walkToStage } from './today_motion.mjs?v=bb9b349';
import { sfx } from './audio.mjs?v=bb9b349';
import { CELEBRATE_ART, showFamily } from './family.mjs?v=bb9b349';
import { interruptPiano } from './keyboard.mjs?v=bb9b349';
import {
  copy,
  copyActive,
  hints,
  refreshNextCue,
  scheduleIdleCue,
  startPiece,
  updateParentNote,
} from './ladder.mjs?v=bb9b349';
import { reset, save, words } from './main.mjs?v=bb9b349';
import { closeStageSettings, requestImmersive, syncPanel } from './panel.mjs?v=bb9b349';
import { endCelebration } from './party.mjs?v=bb9b349';
import { renderJar } from './rewards.mjs?v=bb9b349';
import { game, todayKey } from './state.mjs?v=bb9b349';

const picker = document.querySelector('#birthday-pictures');

const choices = [
  ['Rayna', 'characters_family_child1_card'],
  ['Mommy', 'family_adult1_idle'],
  ['Daddy', 'family_adult2_idle'],
  ['Ba', 'family_grandma_idle'],
  ['Grandpa', 'family_grandpa_idle'],
  ['Veer', 'family_child2_idle'],
  ['Ishan', 'family_ishan_idle'],
  ['Valley friend', 'characters_pip_idle'],
];

const MAIN_FAMILY = ['Rayna', 'Mommy', 'Daddy', 'Ba', 'Grandpa'];

const SIDE_FAMILY = ['Veer', 'Ishan', 'Valley friend'];

let hatTimers = [];
let knownHats = new Set();
let knownDay = '';

function clearHatMoment() {
  hatTimers.forEach(clearTimeout);
  hatTimers = [];
  picker.querySelectorAll('.family-hop,.hat-arrives').forEach(card => card.classList.remove('family-hop','hat-arrives'));
  document.querySelectorAll('.today-hat-visitor').forEach(node => node.remove());
}

function refreshPickerHats(preferredPerson) {
  const day = todayKey();
  if (game.playedToday.date !== day) game.playedToday = {date:day, who:[]};
  knownDay = day;
  knownHats = new Set(game.playedToday.who);
  clearHatMoment();
  const moment = takeHatMoment(day, MAIN_FAMILY.every(who => knownHats.has(who)));
  const resumeSecondPage = moment.dance && document.body.classList.contains('picker-group-2');
  if (resumeSecondPage) pickerGroup(1);
  for (const card of picker.children) {
    const who = card.dataset.who, hat = knownHats.has(who);
    card.classList.toggle('played', hat);
    const idle = './art/valley/' + choices.find(([name]) => name === who)[1] + '.webp';
    const art = hat ? './art/valley/celebrate_' + CELEBRATE_ART[who] + '.webp' : idle;
    const img = card.firstElementChild;
    img.src = art;
    if (moment.dance || !hat || moment.who !== who) continue;
    // A next-person invitation may explicitly lead to the other page.
    const visitor = !card.clientWidth;
    const target = visitor ? new Image() : img;
    target.src = idle;
    if (visitor) {
      target.className = 'today-hat-visitor';
      target.alt = '';
      document.body.append(target);
    }
    hatTimers.push(setTimeout(() => {
      target.src = art;
      const landing = visitor ? target : card;
      landing.classList.add('hat-arrives');
      hatTimers.push(setTimeout(() => landing.classList.remove('hat-arrives'), 650));
    }, 130));
    if (visitor) hatTimers.push(setTimeout(() => target.remove(), 1550));
  }
  if (moment.dance) {
    for (const card of picker.querySelectorAll('[data-group="1"]')) card.classList.add('family-hop');
    hatTimers.push(setTimeout(() => {
      clearHatMoment();
      if (resumeSecondPage && document.body.matches('.choosing:not(.selecting)')) {
        const restoreFocus = picker.contains(document.activeElement);
        pickerGroup(2);
        if (restoreFocus) {
          const next = Array.from(picker.children).find(card => card.dataset.who === preferredPerson && card.clientWidth)
            || picker.querySelector('.today-invited[data-group="2"]') || picker.querySelector('[data-group="2"]');
          next?.focus({preventScroll:true});
        }
      }
    }, 3020));
  }
}

function nextPerson() {
  const all = [...MAIN_FAMILY, 'Veer', 'Ishan'],
    here = all.filter((name) => !game.away.includes(name));
  const cycle = here.length ? here : all,
    current = document.querySelector('#who').value;
  return (
    cycle.find((name) => name !== current && !game.playedToday.who.includes(name)) ||
    cycle.find((name) => name !== current)
  );
}

function pickerGroup(g) {
  document.body.classList.toggle('picker-group-2', g === 2);
  const b = document.querySelector('#picker-more');
  startPickerIdle(picker);
  b.setAttribute(
    'aria-label',
    g === 2 ? 'Back to Rayna, Mommy, Daddy, Ba and Grandpa' : 'More family: Veer, Ishan and Pip',
  );
  const peeking = g === 2 ? ['Mommy', 'Ba', 'Rayna'] : SIDE_FAMILY;
  b.replaceChildren(...peeking.map(who => {
    const frame = document.createElement('span');
    frame.className = 'today-peek';
    const img = new Image();
    img.alt = '';
    img.draggable = false;
    img.src = './art/valley/' + choices.find(([name]) => name === who)[1] + '.webp';
    frame.append(img);
    return frame;
  }));
}

let pickerCloseTimer;
const phonePortrait = window.matchMedia('(orientation: portrait) and (max-width: 560px)');
const pickerControls = '#birthday-pictures, #song-choices, #picker-more';
let pickerHadFocus = false;
let pickerWasHidden = false;
let restoreKeyAfterRotation = false;

function focusNextKey() {
  const note = PHRASES[game.state.phrase]?.[game.state.note];
  const nextKey = Array.from(document.querySelectorAll('#keys button')).find((key) => key.dataset.note === note);
  nextKey?.focus({ preventScroll: true });
}

function openPicker(reason = 'choose', preferredPerson) {
  clearTimeout(pickerCloseTimer);
  cancelWalk();
  restoreKeyAfterRotation = false;
  document.body.classList.remove('selecting');
  picker.querySelectorAll('.chosen').forEach((card) => card.classList.remove('chosen'));
  syncShelf();
  const who = preferredPerson || document.querySelector('#who').value;
  document.body.classList.add('choosing');
  showInvitation(preferredPerson);
  interruptPiano();
  endCelebration();
  document.body?.classList.add('choosing');
  closeStageSettings(false);
  refreshPickerHats(who);
  const visible = Array.from(picker.children).filter(card => card.clientWidth);
  const focused = visible.find(card => card.dataset.who === who) || visible.find(card => card.classList.contains('today-invited'));
  (focused || visible[0])?.focus({ preventScroll: true });
  schedulePickerHint(2400);
  emit('picker', { reason });
  wobbleSongChoice();
}

function showInvitation(preferredPerson) {
  const { who, birthday } = dailyInvite(choices.map(([name]) => name), MAIN_FAMILY, game.playedToday);
  pickerGroup(SIDE_FAMILY.includes(preferredPerson || who) ? 2 : 1);
  decorateInvite(picker, who, birthday);
}

function buildWhoChoices() {
  const ticks = document.querySelector('#party-ticks');
  if (ticks && !ticks.children.length)
    choices.forEach(([who, art]) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.who = who;
      b.setAttribute('aria-label', `${who} comes to the party`);
      b.innerHTML = `<img src="./art/valley/${art}.webp" alt="">`;
      b.onclick = () => {
        game.away = game.away.includes(who) ? game.away.filter((n) => n !== who) : [...game.away, who];
        save();
        syncPanel();
        if (document.querySelector('#family-scene')) showFamily();
      };
      ticks.append(b);
    });
  const row = document.querySelector('#who-choices');
  if (!row || row.children.length) return;
  choices.forEach(([who, art]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.dataset.who = who;
    b.setAttribute('aria-label', who);
    b.innerHTML = `<img src="./art/valley/${art}.webp" alt="">`;
    b.onclick = () => {
      document.querySelector('#who').value = who;
      refreshBirthdayPictures();
      reset();
      save();
      syncPanel();
      updateParentNote();
    };
    row.append(b);
  });
}

function refreshBirthdayPictures() {
  const who = document.querySelector('#who').value;
  Array.from(picker.children).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.who === who)));
  const art = choices.find(([name]) => name === who)?.[1] || choices[0][1],
    img = document.querySelector('#birthday-guest-art');
  img.src = `./art/valley/${art}.webp`;
  img.alt = who;
  document.querySelector('#birthday-guest').setAttribute('aria-label', `Birthday for ${who}`);
}

let pickerHintTimer;

let pickerIdleTimer;

function clearPickerHints() {
  clearTimeout(pickerHintTimer);
  clearTimeout(pickerIdleTimer);
  Array.from(picker.children).forEach((card) => card.classList.remove('picker-hint'));
}

function showPickerHint() {
  if (!document.body?.classList.contains('choosing') || document.body.classList.contains('selecting')) return;
  const cards = Array.from(picker.children);
  cards.forEach((card) => card.classList.add('picker-hint'));
  clearTimeout(pickerHintTimer);
  pickerHintTimer = setTimeout(() => cards.forEach((card) => card.classList.remove('picker-hint')), 1200);
  schedulePickerHint(20000);
}

function schedulePickerHint(delay) {
  clearTimeout(pickerIdleTimer);
  pickerIdleTimer = setTimeout(showPickerHint, delay);
}

function initPicker() {
  document.addEventListener('focusin', (event) => {
    pickerHadFocus = !!event.target.closest(pickerControls);
    restoreKeyAfterRotation = false;
  });
  // A quick turn back can coalesce media changes even after Chrome has blurred the picker.
  document.addEventListener('focusout', (event) => {
    if (phonePortrait.matches && document.body.classList.contains('selecting') &&
        event.target.closest(pickerControls)) pickerWasHidden = true;
  });
  phonePortrait.addEventListener('change', () => {
    if (phonePortrait.matches) {
      if (document.body.classList.contains('selecting') && pickerHadFocus) pickerWasHidden = true;
      return;
    }
    if (!restoreKeyAfterRotation) return;
    requestAnimationFrame(() => {
      if (phonePortrait.matches || !restoreKeyAfterRotation) return;
      restoreKeyAfterRotation = false;
      if (document.activeElement === document.body &&
          !document.body.classList.contains('choosing') &&
          !document.querySelector('#settings').open) focusNextKey();
    });
  });
  // restoreSession has already validated the main save. Keep real progress and lit candles,
  // including across midnight. An untouched previous-day keyboard belongs on the hill.
  let savedDay;
  try { savedDay = JSON.parse(localStorage.getItem('birthday-piano-prototype-v1'))?.playedToday?.date; } catch {}
  const state = game.state;
  const litEnding = SONG_ID === 'birthday' && game.cakeReady && game.candles.some(Boolean);
  const previousDayStart = /^\d{4}-\d{2}-\d{2}$/.test(savedDay) && savedDay !== todayKey()
    && !state.phrase && !state.note && !state.mistakes && !(state.unlocked > 1) && !state.repetitions && !state.joining && !state.cycleComplete && !state.extraHelp;
  if (!litEnding && (state.complete || previousDayStart)) document.body.classList.add('choosing');
  initShelf();

  document.querySelector('#child-pick').onclick = event => {
    sfx('hello');
    openPicker('next-person', event.currentTarget.dataset.who);
  };

  choices.forEach(([who, art]) => {
    const b = document.createElement('button');
    const index = choices.findIndex(([name]) => name === who);
    b.style.setProperty('--breath-period', (3.1 + index * .19) + 's');
    b.style.setProperty('--breath-delay', (-index * .73) + 's');
    b.onpointerdown = e => {
      if (e.isPrimary && e.button === 0 && !document.body.classList.contains('selecting')) b.classList.add('touch-hop');
    };
    b.onpointercancel = () => b.classList.remove('touch-hop');
    b.onpointerup = () => setTimeout(() => b.classList.remove('touch-hop'), 260);
    b.dataset.group = SIDE_FAMILY.includes(who) ? '2' : '1';
    b.innerHTML = `<img src="./art/valley/${art}.webp" alt="" draggable="false">`;
    b.dataset.who = who;
    b.setAttribute('aria-label', who);
    b.onclick = () => {
      if (!document.body.classList.contains('choosing') || document.body.classList.contains('selecting')) return;
      // Lock the selection before fullscreen, save and audio side effects.
      const closeAt = performance.now() + 650;
      const departure = b.firstElementChild.getBoundingClientRect();
      document.body.classList.add('selecting');
      pickerHadFocus = !!document.activeElement?.closest(pickerControls);
      pickerWasHidden = false;
      clearPickerHints();
      stopPickerIdle(picker);
      clearHatMoment();
      requestImmersive();
      if (!game.muted) {
        try {
          game.audio ??= new AudioContext();
          if (game.audio.state === 'suspended') game.audio.resume()?.catch?.(() => {});
        } catch {}
      }
      confirmSong();
      document.querySelector('#who').value = who;
      emit('pick', songDetail());
      game.hasInvited = false;
      game.incentive = { hits: 0, taps: 0, fireflies: 0, lineHits: 0, lineTaps: 0, invite: false };
      renderJar();
      reset();
      answerPerson(index);
      refreshBirthdayPictures();
      b.classList.add('chosen');
      walkToStage(b.firstElementChild, departure);
      pickerCloseTimer = setTimeout(() => {
        // Move focus only if it would disappear with the closing picker.
        const active = document.activeElement;
        const returnFocus = active?.closest(pickerControls) ||
          (active === document.body && pickerHadFocus && (phonePortrait.matches || pickerWasHidden));
        document.body?.classList.remove('choosing');
        document.body?.classList.remove('selecting');
        cancelWalk();
        b.classList.remove('chosen');
        refreshNextCue();
        if (game.state.stage === 4) hints();
        if (returnFocus) {
          if (phonePortrait.matches) restoreKeyAfterRotation = true;
          else focusNextKey();
        }
        game.lastCueAt = performance.now();
        scheduleIdleCue(3000);
        if (copyActive() && copy.phase !== 'turn') startPiece(300);
      }, window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : Math.max(0, closeAt - performance.now()));
    };
    picker.append(b);
  });

  picker.addEventListener('pointerdown', (e) => {
    if (e.target !== picker) return;
    const choices = Array.from(picker.children)
      .map((button) => ({ button, rect: button.getBoundingClientRect() }))
      .filter(
        ({ rect }) =>
          rect.width > 0 && rect.height > 0 &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom &&
          e.clientX >= rect.left - 8 &&
          e.clientX <= rect.right + 8,
      );
    if (!choices.length) return;
    choices.sort(
      (a, b) =>
        Math.abs(e.clientX - (a.rect.left + a.rect.right) / 2) -
        Math.abs(e.clientX - (b.rect.left + b.rect.right) / 2),
    );
    e.preventDefault();
    choices[0].button.click();
  });

  refreshBirthdayPictures();

  buildWhoChoices();
  buildBirthdays(choices.map(([name]) => name), () => {
    if (document.body.classList.contains('choosing')) showInvitation();
  });

  picker.addEventListener('pointerdown', () => schedulePickerHint(20000));

  document.querySelector('#picker-more').onclick = () => {
    sfx('hello');
    if (picker.querySelector('.family-hop')) clearHatMoment();
    pickerGroup(document.body.classList.contains('picker-group-2') ? 1 : 2);
  };

  knownDay = game.playedToday.date;
  knownHats = new Set(game.playedToday.who);
  document.addEventListener('piano:reset', () => {
    knownDay = todayKey();
    knownHats.clear();
    clearHatMoment();
    resetTodayPlays();
    if (document.body.classList.contains('choosing')) refreshPickerHats();
  });
  document.addEventListener('piano:songend', event => {
    const who = event.detail.who, day = todayKey();
    if (knownDay !== day) knownHats.clear();
    rememberPlay(who, !knownHats.has(who));
    knownDay = day;
    knownHats.add(who);
  });
  let shownDate = todayKey();
  const refreshDate = () => {
    if (document.body.matches('.choosing:not(.selecting)') && shownDate !== todayKey()) {
      shownDate = todayKey();
      showInvitation();
      refreshPickerHats();
    }
  };
  const midnight = () => {
    const next = new Date();
    next.setHours(24,0,0,50);
    setTimeout(() => { refreshDate(); midnight(); }, Math.max(1000,next.getTime() - Date.now()));
  };
  midnight();
  document.addEventListener('visibilitychange', refreshDate);
  showInvitation();

  if (document.body?.classList.contains('choosing')) {
    schedulePickerHint(2400);
    refreshPickerHats();
  }

  document.querySelector('#who').addEventListener('change', () => {
    refreshBirthdayPictures();
    save();
    words(game.state.phrase, game.state.note);
  });
}

export { choices, chooseSong, initPicker, nextPerson, openPicker, wobbleSongChoice };
