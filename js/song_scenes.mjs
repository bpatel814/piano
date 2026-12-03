import { SONG_ID } from '../song.mjs?v=faf7f7a';
import { birthday } from './song_birthday.mjs?v=faf7f7a';
import { twinkle } from './song_twinkle.mjs?v=faf7f7a';

import { spider } from './song_spider.mjs?v=faf7f7a';

import { jingle } from './song_jingle.mjs?v=faf7f7a';

import { bus } from './song_bus.mjs?v=faf7f7a';

import { lamb } from './song_lamb.mjs?v=faf7f7a';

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

