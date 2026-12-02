import { SONG_ID } from '../song.mjs?v=6d6a59d';
import { birthday } from './song_birthday.mjs?v=6d6a59d';
import { twinkle } from './song_twinkle.mjs?v=6d6a59d';

import { spider } from './song_spider.mjs?v=6d6a59d';

import { jingle } from './song_jingle.mjs?v=6d6a59d';

import { bus } from './song_bus.mjs?v=6d6a59d';

import { lamb } from './song_lamb.mjs?v=6d6a59d';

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

