import { SONG_ID } from '../song.mjs?v=896654e';
import { birthday } from './song_birthday.mjs?v=896654e';
import { twinkle } from './song_twinkle.mjs?v=896654e';

import { spider } from './song_spider.mjs?v=896654e';

import { jingle } from './song_jingle.mjs?v=896654e';

import { bus } from './song_bus.mjs?v=896654e';

import { lamb } from './song_lamb.mjs?v=896654e';
import { anthem } from './song_anthem.mjs?v=896654e';

const scenes = { lamb, bus, jingle, spider, birthday, twinkle, anthem };
let active;
export function scene() { return scenes[SONG_ID]; }
export function resetScene() {
  active?.reset?.();
  active = undefined;
  delete document.body.dataset.songScene;
  delete document.body.dataset.guestMood;
}
export function startScene(restored) {
  resetScene();
  active = scene();
  document.body.dataset.songScene = SONG_ID;
  document.body.dataset.guestMood = active.mood;
  active.start?.(restored);
}

