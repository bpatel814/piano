import { SONG_ID } from '../song.mjs?v=b9e8c28';
import { birthday } from './song_birthday.mjs?v=b9e8c28';
import { twinkle } from './song_twinkle.mjs?v=b9e8c28';

import { spider } from './song_spider.mjs?v=b9e8c28';

import { jingle } from './song_jingle.mjs?v=b9e8c28';

import { bus } from './song_bus.mjs?v=b9e8c28';

import { lamb } from './song_lamb.mjs?v=b9e8c28';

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

