import { SONGS, SONG_ID } from '../song.mjs?v=4a09ef9';
import { dailyLine, learningOn, ownedLines, recordFor } from './learn_progress.mjs?v=4a09ef9';

const store = 'birthday-piano-x-teaching-v1';
function load() {
  try {
    const value = JSON.parse(localStorage.getItem(store));
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
let misses = load();
function save() { try { localStorage.setItem(store, JSON.stringify(misses)); } catch {} }
export function observeForTip({song, phrase, note, correct}) {
  if (correct || !learningOn() || !SONGS[song]?.phrases[phrase]?.[note]) return;
  if (misses[song]?.phrase === phrase && misses[song]?.note === note) return;
  misses[song] = {phrase, note};
  save();
}
export function clearTips() { misses = {}; save(); }
const keyName = note => {
  const label = document.querySelector('#keys [data-note="' + note + '"]')?.getAttribute('aria-label');
  const friend = label?.split(', ')[1];
  return friend ? friend + ' (' + note + ')' : note;
};
export function showTeachingTip() {
  const song = SONGS[SONG_ID], owned = learningOn() ? ownedLines(SONG_ID) : [];
  const miss = learningOn() && misses[SONG_ID];
  const knownMiss = Number.isInteger(miss?.phrase) && Number.isInteger(miss?.note) &&
    song.phrases[miss.phrase]?.[miss.note] && !owned.includes(miss.phrase);
  const line = knownMiss ? miss.phrase : learningOn() ? dailyLine(SONG_ID) : 0;
  const phrase = song.phrases[line], note = phrase[knownMiss ? miss.note : 0];
  const why = knownMiss ? 'She tried a different key here on an earlier turn.' :
    owned.length === song.phrases.length ? 'She has played every line independently.' :
    owned.length ? 'She has played ' + owned.length + (owned.length === 1 ? ' line' : ' lines') + ' independently.' :
    learningOn() && Object.keys(recordFor(SONG_ID).days).length ? 'She has started this song.' : 'Start with one short turn.';
  document.getElementById('together-tip').textContent = song.title + ', line ' + (line + 1) +
    '. ' + why + ' Find ' + keyName(note) + ' together, then trade the first three notes.';
  document.getElementById('together-paper').textContent = 'At a real piano, put Pip on the white G between the first two black keys in a group of three. Play ' +
    phrase.slice(0,3).map(n => n[0]).join(' · ') + ' for her on the strip, then give her a turn.';
}
