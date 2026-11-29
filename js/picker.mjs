import { PHRASES, SONG_ID, useSong } from '../song.mjs?v=24f9470';
import { sfx } from './audio.mjs?v=24f9470';
import { CELEBRATE_ART, showFamily } from './family.mjs?v=24f9470';
import { interruptPiano } from './keyboard.mjs?v=24f9470';
import {
  copy,
  copyActive,
  refreshNextCue,
  scheduleIdleCue,
  startPiece,
  updateParentNote,
} from './ladder.mjs?v=24f9470';
import { reset, save, words } from './main.mjs?v=24f9470';
import { closeStageSettings, requestImmersive, syncPanel } from './panel.mjs?v=24f9470';
import { endCelebration } from './party.mjs?v=24f9470';
import { renderJar } from './rewards.mjs?v=24f9470';
import { game, todayKey } from './state.mjs?v=24f9470';

let pendingSong;

function markSongChoice(id) {
  document
    .querySelectorAll('#song-choices button')
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.song === id)));
}

function chooseSong(id) {
  useSong(id);
  document.body.classList.toggle('twinkle', SONG_ID === 'twinkle');
  pendingSong = SONG_ID;
  markSongChoice(pendingSong);
}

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

// Anyone she has played for today wears their party hat; all four family members in hats is a little family party.
function refreshPickerHats() {
  if (game.playedToday.date !== todayKey()) game.playedToday = { date: todayKey(), who: [] };
  Array.from(picker.children).forEach((b) => {
    const who = b.dataset.who,
      art = choices.find(([n]) => n === who)?.[1],
      hat = game.playedToday.who.includes(who);
    b.classList.toggle('played', hat);
    b.querySelector('img').src = hat
      ? `./art/valley/celebrate_${CELEBRATE_ART[who]}.webp`
      : `./art/valley/${art}.webp`;
  });
  if (MAIN_FAMILY.every((n) => game.playedToday.who.includes(n))) {
    const cards = Array.from(picker.children);
    cards.forEach((c, k) =>
      setTimeout(
        () => {
          c.classList.remove('family-hop');
          void c.offsetWidth;
          c.classList.add('family-hop');
        },
        300 + k * 160,
      ),
    );
    setTimeout(() => sfx('jarfull'), 300);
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
  b.setAttribute(
    'aria-label',
    g === 2 ? 'Back to Rayna, Mommy, Daddy, Ba and Grandpa' : 'More family: Veer, Ishan and Pip',
  );
  b.innerHTML =
    g === 2
      ? '<img src="./art/valley/family_adult1_idle.webp" alt=""><img src="./art/valley/family_grandma_idle.webp" alt="">'
      : '<img src="./art/valley/family_child2_idle.webp" alt=""><img src="./art/valley/family_ishan_idle.webp" alt="">';
}

function openPicker() {
  pendingSong = SONG_ID;
  markSongChoice(pendingSong);
  const who = document.querySelector('#who').value;
  pickerGroup(SIDE_FAMILY.includes(who) ? 2 : 1);
  interruptPiano();
  endCelebration();
  document.body?.classList.add('choosing');
  closeStageSettings(false);
  Array.from(picker.children).find((card) => card.dataset.who === who)?.focus({ preventScroll: true });
  refreshPickerHats();
  schedulePickerHint(2400);
  wobbleSongChoice();
}

// Once per visit, the song she isn't on gives a little wobble on the picker (reduced motion: no wobble).
let songWobbled = false;

function wobbleSongChoice() {
  if (songWobbled) return;
  songWobbled = true;
  setTimeout(() => {
    const b = document.querySelector('#song-choices button[aria-pressed="false"]');
    if (!b || !document.body.classList.contains('choosing')) return;
    b.classList.add('wobble');
    setTimeout(() => b.classList.remove('wobble'), 1200);
  }, 1200);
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
  document.querySelector('#song-choices').addEventListener('click', (e) => {
    const b = e.target.closest('button[data-song]');
    if (!b || !document.body.classList.contains('choosing') || document.body.classList.contains('selecting')) return;
    sfx('hello');
    pendingSong = b.dataset.song;
    markSongChoice(pendingSong);
  });

  document.querySelector('#child-pick').onclick = () => {
    sfx('hello');
    openPicker();
  };

  choices.forEach(([who, art]) => {
    const b = document.createElement('button');
    b.dataset.group = SIDE_FAMILY.includes(who) ? '2' : '1';
    b.innerHTML = `<img src="./art/valley/${art}.webp" alt="" draggable="false">`;
    b.dataset.who = who;
    b.setAttribute('aria-label', who);
    b.onclick = () => {
      clearPickerHints();
      setTimeout(() => sfx('hello'), 0);
      requestImmersive();
      if (!game.muted) {
        try {
          game.audio ??= new AudioContext();
          if (game.audio.state === 'suspended') game.audio.resume()?.catch?.(() => {});
        } catch {}
      }
      chooseSong(pendingSong ?? SONG_ID);
      document.querySelector('#who').value = who;
      game.hasInvited = false;
      game.incentive = { hits: 0, taps: 0, fireflies: 0, lineHits: 0, lineTaps: 0, invite: false };
      renderJar();
      reset();
      refreshBirthdayPictures();
      b.classList.add('chosen');
      document.body?.classList.add('selecting');
      setTimeout(() => {
        const returnFocus = document.activeElement === b;
        document.body?.classList.remove('choosing');
        document.body?.classList.remove('selecting');
        b.classList.remove('chosen');
        refreshNextCue();
        if (returnFocus) {
          const note = PHRASES[game.state.phrase]?.[game.state.note];
          const nextKey = Array.from(document.querySelectorAll('#keys button')).find((key) => key.dataset.note === note);
          nextKey?.focus({ preventScroll: true });
        }
        game.lastCueAt = performance.now();
        scheduleIdleCue(3000);
        if (copyActive() && copy.phase !== 'turn') startPiece(300);
      }, 650);
    };
    picker.append(b);
  });

  picker.addEventListener('pointerdown', (e) => {
    if (e.target !== picker) return;
    const choices = Array.from(picker.children)
      .map((button) => ({ button, rect: button.getBoundingClientRect() }))
      .filter(
        ({ rect }) =>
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

  picker.addEventListener('pointerdown', () => schedulePickerHint(20000));

  document.querySelector('#picker-more').onclick = () => {
    sfx('hello');
    pickerGroup(document.body.classList.contains('picker-group-2') ? 1 : 2);
  };

  pickerGroup(SIDE_FAMILY.includes(document.querySelector('#who').value) ? 2 : 1);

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
