// Who is learning on this iPad. Balk, Dec 9 2026: "make it have a different save profiles. So one for Reina and
// one for other people that want to play, so that the memory is not saved in between."
//
// Rayna's save stays exactly where it has always been, in the 'birthday-piano…' keys. While she is the player
// nothing here changes how storage works. When a grown-up picks someone else, that person's save is kept under
// 'piano-player:<name>:birthday-piano…' instead, so Rayna's keys are never read or written until she is picked again.
//
// This module must be the first import of main.mjs: every other module reads its save as it loads.
const ACTIVE = 'piano-player-v1';
const FAMILY_KEYS = 'birthday-piano';
export const PLAYERS = Object.freeze(['Rayna', 'Mommy', 'Daddy', 'Grandpa', 'Hiralba', 'Ba', 'Veer', 'Ishan']);

const proto = Object.getPrototypeOf(localStorage);
const raw = { get: proto.getItem, set: proto.setItem, remove: proto.removeItem };
function read(store, key) {
  try { return raw.get.call(store, key); } catch { return null; }
}

let player = 'Rayna';
{
  const saved = read(localStorage, ACTIVE);
  if (PLAYERS.includes(saved)) player = saved;
}
const prefixOf = name => 'piano-player:' + name + ':';
const mine = key => typeof key === 'string' && key.startsWith(FAMILY_KEYS) ? prefixOf(player) + key : key;

if (player !== 'Rayna') {
  proto.getItem = function (key) { return raw.get.call(this, mine(String(key))); };
  proto.setItem = function (key, value) { return raw.set.call(this, mine(String(key)), value); };
  proto.removeItem = function (key) { return raw.remove.call(this, mine(String(key))); };
  seedNewPlayer();
  document.documentElement.dataset.player = player;
}

// A new player starts with an empty save, but keeps how this iPad is set up: volume, sound, theme, who is away,
// the family's birthdays and the Christmas switch. No step, gold line, tree, garden or keepsake is copied.
function seedNewPlayer() {
  const main = FAMILY_KEYS + '-prototype-v1';
  if (read(localStorage, prefixOf(player) + main) !== null) return;
  try {
    const hers = JSON.parse(read(localStorage, main) || 'null');
    if (hers && typeof hers === 'object') {
      const start = { v: 1, stage: 1 };
      for (const field of ['volume', 'sound', 'panelTheme', 'fullscreenPreference', 'away'])
        if (hers[field] !== undefined) start[field] = hers[field];
      raw.set.call(localStorage, prefixOf(player) + main, JSON.stringify(start));
    }
    const today = JSON.parse(read(localStorage, FAMILY_KEYS + '-x-today') || 'null');
    if (today?.birthdays) raw.set.call(localStorage, prefixOf(player) + FAMILY_KEYS + '-x-today', JSON.stringify({ birthdays: today.birthdays }));
    const season = read(localStorage, FAMILY_KEYS + '-x-christmas');
    if (season !== null) raw.set.call(localStorage, prefixOf(player) + FAMILY_KEYS + '-x-christmas', season);
  } catch {}
}

export const currentPlayer = () => player;

// The active player's own saved keys, as the game names them (without the player prefix).
export function ownSaveKeys() {
  const out = [], prefix = player === 'Rayna' ? '' : prefixOf(player);
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const key = localStorage.key(i);
      if (key && key.startsWith(prefix + FAMILY_KEYS)) out.push(key.slice(prefix.length));
    }
  } catch {}
  return out;
}

// Who has a save on this iPad (Rayna always does).
export function playersWithSaves() {
  return PLAYERS.filter(name => name === 'Rayna' || read(localStorage, prefixOf(name) + FAMILY_KEYS + '-prototype-v1') !== null);
}

// Changing the player reloads the page so every part of the game opens that person's save.
export function switchPlayer(name) {
  if (!PLAYERS.includes(name) || name === player) return false;
  try {
    if (name === 'Rayna') raw.remove.call(localStorage, ACTIVE);
    else raw.set.call(localStorage, ACTIVE, name);
  } catch { return false; }
  location.reload();
  return true;
}
