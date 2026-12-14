import { SONG_ID } from '../song.mjs?v=cf50a0b';
import { birthday } from './song_birthday.mjs?v=cf50a0b';
import { twinkle } from './song_twinkle.mjs?v=cf50a0b';

import { spider } from './song_spider.mjs?v=cf50a0b';

import { jingle } from './song_jingle.mjs?v=cf50a0b';

import { bus } from './song_bus.mjs?v=cf50a0b';

import { lamb } from './song_lamb.mjs?v=cf50a0b';
import { anthem } from './song_anthem.mjs?v=cf50a0b';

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

