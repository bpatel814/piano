import { SONG_ID } from '../song.mjs?v=4408dc5';
import { birthday } from './song_birthday.mjs?v=4408dc5';
import { twinkle } from './song_twinkle.mjs?v=4408dc5';

import { spider } from './song_spider.mjs?v=4408dc5';

import { jingle } from './song_jingle.mjs?v=4408dc5';

import { bus } from './song_bus.mjs?v=4408dc5';

import { lamb } from './song_lamb.mjs?v=4408dc5';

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

