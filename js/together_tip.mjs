import { SONGS, SONG_ID } from '../song.mjs?v=a1a2212';
import { dailyLine, learningOn, ownedLines, recordFor } from './learn_progress.mjs?v=a1a2212';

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
export function teachingTip(id = SONG_ID) {
  const song = SONGS[id], owned = learningOn() ? ownedLines(id) : [];
  const miss = learningOn() && misses[id];
  const knownMiss = Number.isInteger(miss?.phrase) && Number.isInteger(miss?.note) &&
    song.phrases[miss.phrase]?.[miss.note] && !owned.includes(miss.phrase);
  const line = knownMiss ? miss.phrase : learningOn() ? dailyLine(id) : 0;
  const phrase = song.phrases[line], note = phrase[knownMiss ? miss.note : 0];
  const why = knownMiss ? 'She tried a different key here on an earlier turn.' :
    owned.length === song.phrases.length ? 'She has found every section of this song.' :
    owned.length ? 'She has played ' + owned.length + (owned.length === 1 ? ' line' : ' lines') + ' in gold.' :
    learningOn() && Object.keys(recordFor(id).days).length ? 'She has started this song.' : 'Start with one short turn.';
  const full = song.title + ', line ' + (line + 1) +
    '. ' + why + ' Find ' + keyName(note) + ' together, then trade the first three notes.';
  const paper = 'At a real piano, put Pip on the white G between the first two black keys in a group of three. Play ' +
    phrase.slice(0,3).map(n => n[0]).join(' · ') + ' for her on the strip, then give her a turn.';
  const opening = song.phrases[0];
  const landmark = {
    G4:'Pip’s G between the first two black keys of a group of three',
    E5:'Unicorn Kitty’s E just right of a pair of black keys',
    C5:'Chellar’s C just left of a pair of black keys',
  }[opening[0]] || keyName(opening[0]);
  const tip = owned.length && !knownMiss && owned.length < song.phrases.length
    ? 'On the home keyboard, find ' + landmark + '. Play ' + opening.slice(0,3).map(n=>n[0]).join(' · ') + ' for her, then give her a turn.'
    : owned.length === song.phrases.length
    ? 'Invite her to play this one for the family. Let her start.'
    : 'Find ' + keyName(note) + ' together for line ' + (line+1) + ', then take your hand away and let her try.';
  return {full, paper, tip};
}
export function showTeachingTip() {
  const {full, paper}=teachingTip();
  document.getElementById('together-tip').textContent=full;
  document.getElementById('together-paper').textContent=paper;
}
