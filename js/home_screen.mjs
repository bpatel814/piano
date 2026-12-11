// Full screen on iPad and iPhone. Balk, Dec 10, from her iPad: Safari's "It looks like you are typing while in full
// screen" alert "keeps coming up" while she plays. Safari scores every touch in a page that asked for its full screen
// (WebKit's FullscreenTouchSecheuristic: how far apart quick touches land, over the time between them) and a piano is
// quick touches all over the screen. No page setting turns it off. So on iPad and iPhone the Piano never asks Safari
// for full screen. The Home Screen Piano fills the screen without it, and Safari cannot clear its saves after a week.
//
// A Home Screen copy keeps its own saves, apart from Safari's, so a grown-up carries hers across: Copy her Piano in
// Safari, Add to Home Screen, then Paste her Piano in the new copy. Safari's copy is never changed by any of this.
import { isCarriedKey, pianoSaves, replacePianoSaves, startedEmpty } from './player_store.mjs?v=8e79ccd';

const HEAD = 'Rayna Piano saves v1';
const OUT = 'piano-carry-out', IN = 'piano-carry-in', SKIP = 'piano-carry-skip';

export const appleTouch = () =>
  /iPad|iPhone|iPod/i.test(navigator.userAgent) || (/Mac/i.test(navigator.platform) && navigator.maxTouchPoints > 1);
export const installedApp = () =>
  !!(matchMedia('(display-mode: fullscreen), (display-mode: standalone)').matches || navigator.standalone === true);
// A browser tab on an iPad or iPhone: full screen comes from the Home Screen, not from the page.
export const homeScreenRoute = () => appleTouch() && !installedApp();
const device = () => (/iPhone|iPod/i.test(navigator.userAgent) ? 'iPhone' : 'iPad');

function readJSON(key) {
  try { return JSON.parse(localStorage.getItem(key)); } catch { return null; }
}
function day(ms) {
  const d = new Date(ms);
  return isNaN(d) ? '' : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

// What a copy holds, in a grown-up's words: her step, gold lines, ornaments and anyone else's saves.
function describe(saves) {
  const parts = [];
  let gold = 0, ornaments = 0;
  const others = new Set();
  for (const [key, value] of Object.entries(saves)) {
    if (key.startsWith('piano-player:')) { others.add(key.split(':')[1]); continue; }
    try {
      if (key === 'birthday-piano-x-lines-v1')
        for (const song of Object.values(JSON.parse(value)?.songs || {})) gold += Object.keys(song?.gold || {}).length;
      if (/^birthday-piano-x-tree-\d{4}$/.test(key)) ornaments += JSON.parse(value)?.ornaments?.length || 0;
    } catch {}
  }
  if (saves['birthday-piano-prototype-v1']) parts.push('her songs and step');
  if (gold) parts.push(gold + ' gold line' + (gold === 1 ? '' : 's'));
  if (ornaments) parts.push(ornaments + ' ornament' + (ornaments === 1 ? '' : 's'));
  if (others.size) parts.push(others.size + ' other player' + (others.size === 1 ? '' : 's'));
  return parts.length ? parts.join(', ') : Object.keys(saves).length + ' saves';
}

function carryText() {
  return HEAD + '\n' + JSON.stringify({ made: Date.now(), saves: pianoSaves() });
}

export function readCarry(text) {
  const at = String(text || '').indexOf(HEAD);
  if (at < 0) return null;
  try {
    const data = JSON.parse(String(text).slice(at + HEAD.length).trim());
    const entries = Object.entries(data?.saves || {});
    if (!entries.length || entries.some(([key, value]) => !isCarriedKey(key) || typeof value !== 'string')) return null;
    return { made: data.made, saves: data.saves };
  } catch { return null; }
}

function legacyCopy(text) {
  const box = document.createElement('textarea');
  box.value = text;
  box.setAttribute('readonly', '');
  box.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0';
  document.body.append(box);
  box.select();
  box.setSelectionRange(0, text.length);
  let ok = false;
  try { ok = document.execCommand('copy'); } catch {}
  box.remove();
  return ok;
}

async function copySaves(status) {
  const text = carryText(), saves = pianoSaves();
  let ok = false;
  try { await navigator.clipboard.writeText(text); ok = true; } catch {}
  if (!ok) ok = legacyCopy(text);
  if (!ok) {
    status.textContent = 'This browser would not copy. Try again in Safari.';
    return;
  }
  try { localStorage.setItem(OUT, String(Date.now())); } catch {}
  status.textContent = `Copied: ${describe(saves)}. Nothing here changed. Now tap Share, then Add to Home Screen.`;
}

// Paste: the system Paste button first; if that is not offered, a box to hold and paste into.
async function pasteSaves(status, button, boxRow) {
  let text = '';
  try { text = (await navigator.clipboard?.readText?.()) || ''; } catch {}
  if (!readCarry(text)) {
    boxRow.hidden = false;
    status.textContent = text
      ? 'That is not a Piano copy. In Safari, open Grown-ups and tap Copy her Piano, then come back.'
      : 'Hold in the box, tap Paste, and her Piano comes over.';
    boxRow.querySelector('textarea').focus({ preventScroll: true });
    return;
  }
  takeSaves(text, status, button);
}

function takeSaves(text, status, button) {
  const carry = readCarry(text);
  if (!carry) {
    status.textContent = 'That is not a Piano copy. In Safari, open Grown-ups and tap Copy her Piano, then come back.';
    return;
  }
  // A copy that has been played in already asks once more before its progress is replaced.
  if (!startedEmpty && Object.keys(pianoSaves()).length && button.dataset.sure !== 'yes') {
    button.dataset.sure = 'yes';
    button.textContent = 'Replace the progress here';
    status.textContent = `This Home Screen Piano already has progress. Tap again to replace it with the copy (${describe(carry.saves)}).`;
    return;
  }
  try {
    replacePianoSaves(carry.saves);
    localStorage.setItem(IN, JSON.stringify({ at: Date.now(), made: carry.made }));
  } catch {
    status.textContent = 'There was not enough room on this ' + device() + '. Nothing changed.';
    return;
  }
  status.textContent = `Her Piano is here: ${describe(carry.saves)}. Opening it...`;
  setTimeout(() => location.reload(), 700);
}

function pasteControls(label) {
  const wrap = document.createElement('div');
  wrap.className = 'carry-paste';
  wrap.innerHTML = `<button type="button" class="carry-paste-button">${label}</button>
    <label class="carry-box-row" hidden>Or hold here and tap Paste:
      <textarea class="carry-box" rows="2" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea></label>
    <p class="carry-status" role="status"></p>`;
  const button = wrap.querySelector('button'), row = wrap.querySelector('.carry-box-row');
  const box = wrap.querySelector('textarea'), status = wrap.querySelector('.carry-status');
  button.addEventListener('click', () => pasteSaves(status, button, row));
  const fromBox = (text) => { if (text) { box.value = ''; takeSaves(text, status, button); } };
  box.addEventListener('paste', (e) => { e.preventDefault(); fromBox(e.clipboardData?.getData('text/plain')); });
  box.addEventListener('input', () => fromBox(box.value));
  return wrap;
}

function renderSection(section) {
  const body = section.querySelector('.home-screen-body');
  section.querySelector('summary').textContent = 'Full screen on this ' + device();
  if (installedApp()) {
    const came = readJSON(IN);
    body.innerHTML = `<p>This is the Home Screen Piano: it fills the screen, and its saves stay put.${
      came?.at ? ' Her Piano came over on ' + day(came.at) + '.' : ''}</p>
      <p>To bring her Piano over again from Safari, tap Copy her Piano there, then:</p>`;
    body.append(pasteControls('Paste her Piano'));
    return;
  }
  const out = Number(localStorage.getItem(OUT));
  body.innerHTML = `<p>Safari stops her with "typing while in full screen" when she plays fast, so on ${device()} the Piano
      no longer uses Safari's full screen. The Home Screen Piano fills the screen with no message, and Safari can't clear
      its saves.</p>
    <ol>
      <li><button type="button" id="carry-copy">Copy her Piano</button> Copies every Piano save on this ${device()}. Nothing here changes.</li>
      <li>Tap Share, then Add to Home Screen, then Add.</li>
      <li>Open the new Piano icon and tap Paste her Piano.</li>
    </ol>
    <p id="carry-copy-status" role="status">${out ? 'Copied on ' + day(out) + '. Play from the Piano icon so her progress stays in one place.' : ''}</p>`;
  body.querySelector('#carry-copy').addEventListener('click', () => copySaves(body.querySelector('#carry-copy-status')));
}

// A brand-new Home Screen copy asks once, before anything else, whether to bring her Piano over.
function welcome() {
  const dialog = document.createElement('dialog');
  dialog.id = 'carry-welcome';
  dialog.setAttribute('aria-labelledby', 'carry-welcome-title');
  dialog.innerHTML = `<h2 id="carry-welcome-title">Bring her Piano here</h2>
    <p>For grown-ups: if you tapped Copy her Piano in Safari, tap Paste her Piano. Her songs, gold lines and tree come over.</p>
    <button type="button" class="carry-skip">Start fresh</button>`;
  dialog.insertBefore(pasteControls('Paste her Piano'), dialog.querySelector('.carry-skip'));
  dialog.querySelector('.carry-skip').addEventListener('click', () => {
    try { localStorage.setItem(SKIP, String(Date.now())); } catch {}
    dialog.close();
  });
  dialog.addEventListener('cancel', (e) => e.preventDefault());
  document.body.append(dialog);
  try { dialog.showModal(); } catch { dialog.setAttribute('open', ''); }
}

export function showHomeScreenSteps() {
  const section = document.querySelector('#home-screen');
  if (!section || section.hidden) return;
  section.open = true;
  section.scrollIntoView?.({ block: 'start' });
  section.querySelector('summary')?.focus({ preventScroll: true });
}

export function initHomeScreen() {
  const section = document.querySelector('#home-screen');
  if (!section || !appleTouch()) return;
  if (installedApp()) document.documentElement.dataset.homeScreenApp = '';
  section.hidden = false;
  renderSection(section);
  if (installedApp() && startedEmpty && !localStorage.getItem(SKIP) && !localStorage.getItem(IN)) welcome();
}
