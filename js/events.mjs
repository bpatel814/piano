import { SONG_ID } from '../song.mjs?v=464d2ba';
import { game } from './state.mjs?v=464d2ba';

export function emit(name, detail) {
  document.dispatchEvent(new CustomEvent('piano:' + name, { detail }));
}
export function songDetail() {
  return { who: document.querySelector('#who').value, song: SONG_ID };
}
export function songStart() {
  emit('songstart', { ...songDetail(), stage: game.state.stage });
}
export function tuneBack(on) {
  if (Boolean(game.tuningBack) === on) return;
  game.tuningBack = on;
  emit('tuneback', { state: on ? 'start' : 'end' });
}
