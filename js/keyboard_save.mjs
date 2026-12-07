import { SONGS, validPerformance } from '../song.mjs?v=66437af';

const extendedKey = 'birthday-piano-x-high-notes-v1';
const lower = { A5:'A4', B5:'B4', C6:'C5' };
const oldClimax = ['B4','B4','C5','A4','A4','B4','G4','G4','A4'];
const melody = SONGS.anthem.phrases.flat();
const start = SONGS.anthem.phrases.slice(0, 3).flat().length;
const oldMelody = melody.map((key, i) => oldClimax[i - start] ?? key);

// Keep the original main-save format readable when an older release reopens it.
// The extra pitches are retained separately. A take replaced on that older
// release must take precedence over any saved high-note copy.
function lowerTake(notes) {
  return notes.map(({key, ms}) => ({key:lower[key] ?? key, ms}));
}

export function writeKeyboardSave(storage, key, save) {
  const high = {}, legacy = {...save, performances:{...save.performances}};
  for (const [stage, notes] of Object.entries(legacy.performances)) {
    if (notes.some(note => Object.hasOwn(lower, note.key))) {
      high[stage] = notes;
      legacy.performances[stage] = lowerTake(notes);
    }
  }
  if (save.song === 'anthem' && save.finalDraft) {
    legacy.finalDraft = save.finalDraft.map(({ms}, i) => ({key:oldMelody[i], ms}));
  }
  if (Object.keys(high).length) storage.setItem(extendedKey, JSON.stringify(high));
  else storage.removeItem(extendedKey);
  storage.setItem(key, JSON.stringify(legacy));
}

export function readKeyboardSave(storage, saved) {
  if (!saved || typeof saved !== 'object') return saved;
  let high;
  try { high = JSON.parse(storage.getItem(extendedKey)); } catch {}
  if (high && saved.performances) {
    for (const [stage, notes] of Object.entries(high)) {
      if (validPerformance(notes) && JSON.stringify(lowerTake(notes)) === JSON.stringify(saved.performances[stage])) {
        saved.performances[stage] = notes;
      }
    }
  }
  const draft = saved.finalDraft;
  if (saved.song === 'anthem' && validPerformance(draft) && draft.every((note, i) => note.key === oldMelody[i])) {
    saved.finalDraft = draft.map(({ms}, i) => ({key:melody[i], ms}));
  }
  return saved;
}
