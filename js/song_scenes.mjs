import { SONG_ID } from '../song.mjs?v=c1312d1';
import { birthday } from './song_birthday.mjs?v=c1312d1';
import { twinkle } from './song_twinkle.mjs?v=c1312d1';

import { spider } from './song_spider.mjs?v=c1312d1';

import { jingle } from './song_jingle.mjs?v=c1312d1';

import { bus } from './song_bus.mjs?v=c1312d1';

import { lamb } from './song_lamb.mjs?v=c1312d1';
import { anthem } from './song_anthem.mjs?v=c1312d1';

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

