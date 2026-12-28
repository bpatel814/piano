import { game } from './state.mjs?v=5109452';
import { currentPlayer } from './player_store.mjs?v=5109452';
import { currentSeason } from './season.mjs?v=5109452';
import { stopPreview, restoreCover } from './shelf.mjs?v=5109452';
import { openPicker, restHill } from './picker.mjs?v=5109452';
import { setQuiet, sleepPiano } from './audio.mjs?v=5109452';

let visit = null;
const pocket = Object.create(null);
const scratch = {};
const reserveKey = 'treehouse.temp.' + Math.random().toString(36).slice(2);
let warning;
function showSaveStatus() {
  if (!Object.keys(pocket).length) { warning?.remove(); return; }
  if (!warning) {
    warning = document.createElement('div');
    warning.className = 'house-save-warning';
    warning.setAttribute('role', 'alert');
    warning.textContent = 'Storage full or unavailable. Keep this tab open to keep your changes.';
  }
  (visit?.dialog || document.body).append(warning);
}
// A nonsecret hint only. The sibling app owns pairing and all access checks.
export function paired() {
  try { return localStorage.getItem('treehouse.paired.v1') === 'yes'; } catch { return false; }
}

// An installed Piano can have a different storage container than Safari.
// Let Treehouse pair its own device inside the existing grown-up gate.
export function initTreehouseSetup() {
  const settings = document.querySelector('#settings');
  const row = document.querySelector('#christmas-settings');
  const button = document.createElement('button');
  button.type = 'button';
  button.id = 'pair-house';
  const update = () => {
    button.disabled = paired();
    button.textContent = button.disabled ? 'Treehouse connected on this device' : 'Connect Treehouse';
  };
  button.onclick = () => {
    if (!settings.open || document.querySelector('#settings-view').hidden || document.querySelector('dialog[open]')) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'house-setup';
    dialog.setAttribute('aria-label', 'Connect Treehouse');
    dialog.innerHTML = '<button type="button">Back to settings</button><p role="status">Opening Treehouse…</p>';
    const frame = document.createElement('iframe');
    frame.title = 'Treehouse family setup';
    const status = dialog.querySelector('p');
    const failed = () => {
      frame.remove();
      status.hidden = false;
      status.textContent = 'Could not open Treehouse. Check the connection and try again.';
    };
    const timer = setTimeout(failed, 20000);
    dialog.querySelector('button').onclick = () => dialog.close();
    dialog.onclose = () => {
      clearTimeout(timer);
      dialog.remove();
      update();
      document.dispatchEvent(new Event('piano:pairing'));
    };
    frame.visit = {
      pairOnly:true,
      ready() { if (paired()) dialog.close(); else failed(); },
      failed
    };
    frame.onload = () => {
      clearTimeout(timer);
      if (!frame.contentDocument?.getElementById('pair')) failed();
      else status.hidden = true;
    };
    frame.src = '../treehouse/';
    document.body.append(dialog);
    dialog.showModal();
    dialog.append(frame);
  };
  update();
  row.append(button);
  row.addEventListener('toggle', update);
  window.addEventListener('storage', update);
  document.addEventListener('piano:pairing', update);
}
function treeKey(key) {
  const who = currentPlayer();
  return (who === 'Rayna' ? '' : 'piano-player:' + who + ':') + 'treehouse.v1.' + key;
}
function read(key, fallback) {
  let value = pocket[key];
  if (value === undefined) {
    try { value = JSON.parse(localStorage.getItem(treeKey(key))); } catch {}
  }
  if (key === 'postcard' && !(typeof value === 'string' && /^data:image\/png;base64,[a-zA-Z0-9+/]+=*$/.test(value))) return fallback;
  return value ?? fallback;
}
function save(key, value) {
  const name = treeKey(key);
  try {
    // Leave space for future piano progress. A failed replacement keeps the old drawing.
    // If mailing failed, keep the on-disk draft until a postcard can be saved.
    if (key === 'draft' && !value && pocket.postcard) return;
    if (value == null) localStorage.removeItem(name);
    else {
      const data = JSON.stringify(value);
      const reserve = (key === 'draft' || key === 'postcard') && data.length > (localStorage.getItem(name)?.length || 0);
      if (reserve) localStorage.setItem(reserveKey, ' '.repeat(128 * 1024));
      try { localStorage.setItem(name, data); }
      finally { if (reserve) localStorage.removeItem(reserveKey); }
    }
    delete pocket[key];
  } catch { pocket[key] = value; }
  showSaveStatus();
  if (key === 'quiet') setQuiet(value);
}

export function restoreQuiet() {
  try {
    if (!paired() || currentSeason().season !== 'xmas') return;
    const piano = localStorage.getItem('birthday-piano-x-quiet');
    if (piano === 'true' || (piano === null && read('quiet',false) === true)) setQuiet(true,false);
  } catch {}
}
function onHill() {
  return currentSeason().season === 'xmas' && document.body.matches('.choosing:not(.selecting)');
}
function stopFrame(v) {
  clearTimeout(v.loading);
  const frame = v.frame;
  v.frame = null;
  try { frame?.visit?.stop?.(); } catch {} finally { frame?.remove(); }
}
function finish() {
  const v = visit;
  if (!v) return;
  visit = null;
  clearTimeout(v.escape);
  stopFrame(v);
  v.dialog.close();
  v.dialog.remove();
  game.visitingTreehouse = false;
  document.body.removeAttribute('data-visiting');
  showSaveStatus();
  restHill(false);
  document.dispatchEvent(new Event('piano:pairing'));
  (document.querySelector('.hill-tree') || document.querySelector('.song-choice[aria-pressed=true]'))?.focus({preventScroll:true});
}
function returnToPiano() {
  const v = visit;
  if (!v || v.leaving) return;
  v.leaving = true;
  if (!history.state?.treeVisit) return finish();
  // Consume exactly the entry made by this visit, even after a reload.
  v.escape = setTimeout(() => {
    if (visit !== v) return;
    try { history.replaceState({birthdayPiano:true}, ''); } catch {}
    finish();
  }, 1200);
  try { history.back(); } catch { finish(); }
}
function mount(v) {
  stopFrame(v);
  v.message.hidden = false;
  v.message.textContent = 'Opening the treehouse…';
  v.retry.hidden = true;
  const frame = document.createElement('iframe');
  frame.allow = 'autoplay';
  frame.id = 'treehouse-game';
  frame.title = 'Rayna’s Treehouse';
  // Keep real dimensions while loading so the house checks the correct orientation.
  frame.style.visibility = 'hidden';
  v.frame = frame;
  const active = () => visit === v && frame === v.frame;
  function failed() {
    if (!active()) return;
    stopFrame(v);
    v.message.hidden = false;
    v.message.textContent = 'The treehouse didn’t open.';
    v.retry.hidden = !paired();
    if (v.retry.hidden) {
      v.message.textContent = 'Open Treehouse with the family code first.';
      v.dialog.querySelector('#back-to-piano').focus();
    } else v.retry.focus();
  }
  v.failed = failed;
  frame.visit = {
    scratch, read, save, muted:game.muted, exit:returnToPiano,
    keep(values) { Object.assign(scratch, window.structuredClone ? structuredClone(values) : JSON.parse(JSON.stringify(values))); },
    failed,
    ready() {
      if (!active()) return;
      clearTimeout(v.loading);
      v.message.hidden = true;
      if (frame.style.visibility === 'hidden') {
        document.dispatchEvent(new CustomEvent('piano:visit-ready', {detail:frame.contentWindow}));
      }
      frame.style.visibility = 'visible';
    }
  };
  v.loading = setTimeout(failed, 20000);
  frame.src = '../treehouse/';
  v.dialog.append(frame);
}
function begin() {
  if (visit || !onHill() || document.querySelector('dialog[open]')) return;
  const dialog = document.createElement('dialog');
  dialog.id = 'treehouse';
  dialog.setAttribute('aria-label', 'Rayna’s Treehouse');
  dialog.innerHTML = '<button type="button" class="tree-close" id="back-to-piano" aria-label="Back to the piano">' +
    '<img alt="" draggable="false" src="./art/doorway/page-arrow-left.webp"><span>Piano</span></button>' +
    '<div class="house-status"><div role="status"></div><button type="button" hidden>Try again</button></div>';
  const v = visit = { dialog, message:dialog.querySelector('[role=status]'), retry:dialog.querySelector('.house-status button') };
  game.visitingTreehouse = true;
  document.body.dataset.visiting = 'treehouse';
  stopPreview();
  restHill(true);
  sleepPiano();
  document.body.append(dialog);
  dialog.querySelector('#back-to-piano').onclick = returnToPiano;
  v.retry.onclick = () => mount(v);
  dialog.oncancel = event => {event.preventDefault(); returnToPiano();};
  dialog.showModal();
  showSaveStatus();
  mount(v);
}
export function visitTreehouse() {
  if (visit || !onHill() || document.querySelector('dialog[open]')) return;
  if (!paired()) { document.dispatchEvent(new Event('piano:pairing')); return; }
  const treeVisit = {song:document.body.dataset.shelfSong, player:currentPlayer()};
  try { history.pushState({birthdayPiano:true, treeVisit}, ''); } catch {}
  begin();
}
export function restoreVisit(state) {
  const at = state?.treeVisit;
  if (!at) return;
  if (!paired() || document.querySelector('#play-rest[open]') || currentSeason().season !== 'xmas' || at.player !== currentPlayer()) {
    history.replaceState({birthdayPiano:true}, '');
    return;
  }
  if (!onHill()) openPicker('home');
  restoreCover(at.song);
  begin();
}
export function handleVisitHistory(state) {
  const setup = document.querySelector('#house-setup[open]');
  if (setup) {
    setup.close();
    try { history.pushState({birthdayPiano:true}, ''); } catch {}
    return true;
  }
  if (visit) {finish(); return true;}
  // A delayed Back after the escape timeout still lands on the picker.
  if (state?.birthdayPiano && !state.treeVisit && onHill()) return true;
  if (!state?.treeVisit) return false;
  restoreVisit(state);
  return true;
}
export function stopVisitForBreak() {
  document.querySelector('#house-setup[open]')?.close();
  if (!visit) return;
  stopFrame(visit);
  returnToPiano();
}
window.addEventListener('storage', () => {
  if (visit?.frame && !paired()) visit.failed();
});
document.addEventListener('piano:season', () => {
  if (visit && !onHill()) returnToPiano();
});
window.addEventListener('pagehide', () => {
  if (visit) finish();
});
window.addEventListener('pageshow', e => { if (e.persisted) restoreVisit(history.state); });
