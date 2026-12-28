import { anthemPose, makeAnthemMast } from './anthem_art.mjs?v=5109452';
import { KEYS, SONGS } from '../song.mjs?v=5109452';
import { musicBox } from './keepsake_voice.mjs?v=5109452';
import { keepConcert } from './keepsake_store.mjs?v=5109452';
import { learningOn, ownedLines, recordFor } from './learn_progress.mjs?v=5109452';
import { displayName, personArt, personImage } from './people.mjs?v=5109452';
import { closeStageSettings } from './panel.mjs?v=5109452';
import { game } from './state.mjs?v=5109452';
import { roomDoor } from './way_back.mjs?v=5109452';

const cast = ['Mommy', 'Daddy', 'Grandpa', 'Hiralba', 'Ba'];
const relatives = ['Veer', 'Ishan', 'Fia', 'Valley friend'];
const valley = file => './art/valley/' + file;
const standArt = './art/keepsake/stand.webp';

function image(src) {
  const img = new Image();
  img.alt = '';
  img.draggable = false;
  img.src = src;
  return img;
}

function control(label, cls, action, src) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = cls;
  button.setAttribute('aria-label', label);
  if (src) button.append(image(src));
  button.onclick = action;
  return button;
}

function stand(song) {
  const picture = document.createElement('span');
  picture.className = 'concert-stand';
  picture.append(image(standArt), image(SONGS[song].picture));
  return picture;
}

// On later visits the most recently earned line is still an invitation even
// if the shelf happens to have opened on a song she hasn't played yet.
function invitedSong(preferred) {
  if (!learningOn()) return null;
  const songs = Object.keys(SONGS).filter(id => ownedLines(id).length);
  if (songs.includes(preferred)) return preferred;
  const lastEarned = id => Object.values(recordFor(id).gold).map(days => days[0]).sort().at(-1);
  return songs.sort((a,b) => lastEarned(b).localeCompare(lastEarned(a)))[0] || null;
}

export function initTreeConcert() {
  const dialog = document.createElement('dialog');
  dialog.id = 'tree-concert';
  const progressSong = document.querySelector('#line-progress-song');
  const parent = control('Play the family concert', '', () => open(progressSong.value, document.querySelector('#stages')));
  parent.id = 'encore-parent';
  parent.removeAttribute('aria-label');
  document.querySelector('#line-progress')?.append(parent);
  const hill = control('Play with your family', 'hill-concert', () => open(hillSong, hill));
  hill.hidden = true;
  document.body.append(hill, dialog);
  let session, origin, hillSong, newest;
  const onHill = () => document.body.matches('.choosing:not(.selecting)');
  function refresh() {
    hillSong = invitedSong(newest || document.body.dataset.shelfSong);
    hill.hidden = !hillSong || !onHill();
    const reviewed = progressSong.value;
    parent.hidden = !onHill() || !learningOn() || !reviewed || !ownedLines(reviewed).length;
    if (!parent.hidden) {
      parent.textContent = 'Play ' + SONGS[reviewed].title + ' with your family · Rayna plays ' +
        ownedLines(reviewed).length + ' of ' + SONGS[reviewed].phrases.length + ' lines';
    }
    if (hillSong) {
      if (hill.dataset.song !== hillSong || hill.dataset.season !== document.body.dataset.season) {
        hill.dataset.song = hillSong;
        hill.dataset.season = document.body.dataset.season;
        hill.replaceChildren(stand(hillSong));
      }
      const title = 'Play ' + SONGS[hillSong].title + ' with your family';
      hill.setAttribute('aria-label', title);
    }
    if (dialog.open && (!onHill() || !learningOn() || !ownedLines(dialog.dataset.song).length)) dialog.close();
  }
  function open(song, button) {
    if (!song || !onHill() || !learningOn() || !ownedLines(song).length || dialog.open) return;
    origin = button;
    if (document.querySelector('#settings').open) closeStageSettings(false);
    document.dispatchEvent(new CustomEvent('piano:concertopen'));
    dialog.dataset.song = song;
    dialog.setAttribute('aria-label', SONGS[song].title + ' family concert');
    dialog.showModal();
    session = concert(dialog, song, new Set(ownedLines(song)));
  }
  function invitation(room) {
    const song = invitedSong('jingle');
    if (!song || !onHill()) return;
    const button = control('Play ' + SONGS[song].title + ' with your family', 'tree-concert-invite', () => open(song, button));
    button.append(stand(song));
    room.append(button);
  }
  dialog.addEventListener('close', () => {
    session?.clean();
    session = null;
    dialog.replaceChildren();
    // The close event may run a frame after the player already moved to a new control.
    if (document.activeElement === document.body || dialog.contains(document.activeElement))
      (origin?.isConnected ? origin : document.querySelector('#stages'))?.focus({preventScroll:true});
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) session?.pause(); });
  window.addEventListener('blur', () => session?.pause());
  window.addEventListener('pagehide', () => { if (dialog.open) { session?.clean(); dialog.close(); } });
  document.addEventListener('piano:lineowned', e => {
    if (e.detail.first) newest = e.detail.song;
    refresh();
  });
  for (const e of ['season','picker','songstart','reset']) document.addEventListener('piano:' + e, refresh);
  document.addEventListener('piano:songchoice', e => {
    newest = e.detail.song;
    queueMicrotask(refresh);
  });
  progressSong.addEventListener('change',refresh);
  document.querySelector('#settings')?.addEventListener('toggle', refresh);
  document.querySelector('#line-learning-on')?.addEventListener('change', () => queueMicrotask(refresh));
  refresh();
  return { invitation, hasInvitation: () => Boolean(invitedSong('jingle')) };
}

function concert(dialog, song, lines) {
  const tune = SONGS[song], beat = tune.beatMs || 360;
  const solo = lines.size === tune.phrases.length;
  const winter = song === 'jingle' && document.body.dataset.season === 'xmas';
  function dress(actor, name, pose) {
    if (song === 'anthem') pose = anthemPose(name, finished);
    actor.dataset.personPose = pose;
    const seasonal = winter && ['proud','dance-finish'].includes(pose) ? 'winter-' + pose : pose;
    const src = personArt(name, seasonal, winter ? 'xmas' : '');
    if (actor.getAttribute('src') !== src) actor.src = src;
  }
  let phrase = 0, note = 0, paused = false, finished = false, muted = game.muted;
  let nextTimer, helpTimer, flashTimer, clapTimer, ctx, voice, wantedAt;
  let handoff = false, notes = [], takeStart, pauseAt;
  const stage = document.createElement('div');
  stage.className = 'encore-stage';
  if (song === 'anthem') stage.append(makeAnthemMast());
  dialog.dataset.solo = String(solo);
  if (song === 'jingle') {
    const tree = document.querySelector('#tree-room .practice-tree,.hill-tree .practice-tree')?.cloneNode(true) || image('./art/season/tree-bare.webp');
    tree.classList.remove('large');
    tree.classList.add('encore-tree');
    stage.append(tree);
  }
  const family = cast.filter(who => !game.away.includes(who));
  if (!family.length) family.push(...relatives.filter(who => !game.away.includes(who)));
  const lineup = document.createElement('div');
  lineup.className = 'encore-family';
  const people = new Map();
  for (const who of ['Rayna', ...family]) {
    const place = document.createElement('div');
    place.className = 'encore-place';
    place.dataset.who = who;
    const actor = personImage(who, 'wave', 'encore-person');
    place.append(actor);
    lineup.append(place);
    people.set(who, {place, actor});
  }
  stage.append(lineup);
  const nav = document.createElement('nav');
  nav.className = 'encore-nav';
  nav.setAttribute('aria-label', 'Concert controls');
  // The Valley's doorway back to the song hill (js/way_back.mjs).
  const exit = roomDoor(control('Back from the concert','encore-close', () => { clean(); dialog.close(); }), 'hill');
  const pauseButton = control('Pause concert','encore-pause', () => paused ? resume() : pause());
  const muteButton = control('Mute concert','encore-mute', () => { muted = !muted; muteIcon(); if (muted) quiet(); else unlock(); });
  nav.append(exit,pauseButton,muteButton);
  stage.append(nav);
  const status = document.createElement('div');
  status.className = 'sr';
  status.setAttribute('role','status');
  stage.append(status);
  const piano = document.createElement('div');
  piano.className = 'encore-piano';
  piano.setAttribute('aria-label','Concert piano');
  const keys = new Map();
  for (const name of KEYS) {
    const original = document.querySelector('#keys .key[data-note="'+name+'"]');
    const b = control(original.getAttribute('aria-label'),'encore-key', e => { if (e.detail === 0) touch(name); });
    b.dataset.pitch = name;
    b.style.backgroundImage = getComputedStyle(original).backgroundImage;
    b.append(original.querySelector('img.idle').cloneNode(true));
    b.onpointerdown = e => {
      if (e.isPrimary && e.button === 0 && !(e.pointerType === 'touch' && (e.width > 90 || e.height > 90))) {
        e.preventDefault(); touch(name);
      }
    };
    keys.set(name,b);
    piano.append(b);
  }
  const hand = image(valley('ui_hand.webp'));
  hand.className = 'encore-hand';
  hand.hidden = true;
  const cue = document.createElement('span');
  cue.className = 'encore-wanted-friend';
  const friend = new Image();
  friend.alt = '';
  cue.append(friend);
  people.get('Rayna').place.append(cue);
  const again = control('Play the family concert again','encore-again',restart,valley('play-again.webp'));
  again.hidden = true;
  stage.append(again);
  dialog.replaceChildren(stage,piano);
  const helpers = tune.phrases.map((_,i) => i).filter(i => !lines.has(i));
  const owner = () => lines.has(phrase) ? 'Rayna' : family[helpers.indexOf(phrase) % family.length] || 'Piano';
  function muteIcon() {
    muteButton.replaceChildren(image(valley(muted ? 'ui_sound_off.webp' : 'ui_sound_on.webp')));
    muteButton.setAttribute('aria-label',muted ? 'Turn concert sound on' : 'Mute concert');
  }
  function unlock() {
    if (muted || !window.AudioContext) return;
    try {
      if (!ctx) { ctx = new AudioContext(); voice = musicBox(ctx, game.volume); }
      if (ctx.state !== 'running') ctx.resume().catch(() => {});
    } catch { quiet(); }
  }
  function quiet() {
    const old = ctx;
    ctx = voice = null;
    if (old && old.state !== 'closed') old.close().catch(() => {});
  }
  function play(key) { if (!muted && ctx && ctx.state !== 'closed') voice(key,ctx.currentTime + .005); }
  function record(key) {
    // Long thinking time before the very first note is not part of her song.
    takeStart ??= performance.now();
    if (notes.length < 401) notes.push({key, ms:Math.round(performance.now() - takeStart)});
  }
  function clearTimers() {
    clearTimeout(nextTimer); clearTimeout(helpTimer); clearTimeout(flashTimer); clearTimeout(clapTimer);
  }
  function clean() { clearTimers(); quiet(); paused = true; }
  function clearKeys() {
    for (const b of keys.values()) b.classList.remove('encore-cue','encore-played');
    hand.hidden = true;
  }
  function showPeople(who) {
    for (const [name,{place,actor}] of people) {
      const active = who === name;
      place.classList.toggle('taking-turn', active);
      let pose = 'wave';
      if (finished) pose = solo && name === 'Rayna' ? 'dance-finish' : 'clap';
      else if (handoff) pose = name === 'Rayna' ? 'proud' : 'clap';
      else if (active) pose = 'cheer';
      else if (name !== 'Rayna' && who === 'Rayna') {
        pose = solo && winter ? 'sit' : solo && song === 'twinkle' ? 'bed-sit' : 'proud';
      }
      dress(actor, name, pose);
    }
  }
  function indicate() {
    clearTimers(); clearKeys();
    if (paused || finished) return;
    dialog.dataset.line = String(phrase);
    dialog.dataset.note = String(note);
    const who = owner(), child = who === 'Rayna', pitch = tune.phrases[phrase][note];
    if (dialog.dataset.turn !== who) status.textContent = child ? 'Rayna’s turn' : displayName(who) + ' plays this line';
    dialog.dataset.turn = who;
    showPeople(who);
    const key = keys.get(pitch);
    if (child) {
      friend.src = key.querySelector('.idle').src;
      key.classList.add('encore-cue');
      key.append(hand);
      helpTimer = setTimeout(() => { hand.hidden = false; }, 1700);
    } else {
      play(pitch); record(pitch); key.classList.add('encore-played');
      const length = tune.beats[phrase][note] * beat;
      flashTimer = setTimeout(() => key.classList.remove('encore-played'), Math.min(235,length * .72));
      wantedAt += length;
      nextTimer = setTimeout(advance, Math.max(40, wantedAt - performance.now()));
    }
  }
  function advance() {
    if (paused || finished) return;
    note++;
    if (note === tune.phrases[phrase].length) { note = 0; phrase++; }
    if (phrase === tune.phrases.length) {
      finished = true;
      clearTimers(); clearKeys(); showPeople(null);
      dialog.dataset.turn = 'finished';
      pauseButton.hidden = true; again.hidden = false;
      status.textContent = solo ? 'Rayna played the whole song. Her family stands and applauds.' : 'The family applauds.';
      keepConcert({detail:{who:'Rayna', song, family:true, notes}});
      return;
    }
    indicate();
  }
  function finishHandoff() {
    handoff = false;
    wantedAt = performance.now();
    advance();
  }
  function touch(pitch) {
    if (paused || finished) return;
    if (handoff) {
      if (!lines.has(phrase + 1)) return;
      clearTimeout(nextTimer);
      finishHandoff();
    }
    if (owner() !== 'Rayna') {
      const child = people.get('Rayna').actor;
      dress(child, 'Rayna', 'clap');
      clearTimeout(clapTimer);
      clapTimer = setTimeout(() => dress(child, 'Rayna', 'wave'), 300);
      return;
    }
    unlock();
    const expected = tune.phrases[phrase][note];
    play(pitch); record(pitch);
    if (pitch !== expected) { hand.hidden = false; return; }
    const key = keys.get(pitch);
    if (!solo && note === tune.phrases[phrase].length - 1 && phrase < tune.phrases.length - 1) {
      clearKeys(); clearTimers(); key.classList.add('encore-played');
      handoff = true;
      showPeople(null);
      dialog.dataset.turn = 'handoff';
      nextTimer = setTimeout(finishHandoff, Math.max(420, tune.beats[phrase][note] * beat));
    } else { wantedAt = performance.now(); advance(); }
  }
  function pause() {
    if (paused || finished) return;
    paused = true; pauseAt = performance.now(); clearTimers(); quiet(); hand.hidden = true;
    dialog.dataset.paused = 'true';
    pauseButton.setAttribute('aria-label','Resume concert');
    status.textContent = 'Concert paused.';
  }
  function resume() {
    if (!paused || finished) return;
    paused = false;
    if (takeStart != null) takeStart += performance.now() - pauseAt;
    delete dialog.dataset.paused; pauseButton.setAttribute('aria-label','Pause concert');
    unlock(); wantedAt = performance.now();
    if (handoff) finishHandoff(); else if (owner() === 'Rayna') indicate(); else {
      // This relative's note sounded before the pause. Move to the next one once.
      advance();
    }
  }
  function restart() {
    phrase = note = 0;
    paused = finished = handoff = false;
    takeStart = undefined; notes = [];
    delete dialog.dataset.paused; pauseButton.hidden = false; again.hidden = true;
    muteIcon(); unlock(); wantedAt = performance.now(); indicate();
  }
  restart();
  return {clean,pause};
}
