import { SONG_ID } from '../song.mjs?v=5173a9c';
import { birthday } from './song_birthday.mjs?v=5173a9c';
import { twinkle } from './song_twinkle.mjs?v=5173a9c';

import { spider } from './song_spider.mjs?v=5173a9c';

import { jingle } from './song_jingle.mjs?v=5173a9c';

import { bus } from './song_bus.mjs?v=5173a9c';

import { lamb } from './song_lamb.mjs?v=5173a9c';

const scenes = { lamb, bus, jingle, spider, birthday, twinkle };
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

