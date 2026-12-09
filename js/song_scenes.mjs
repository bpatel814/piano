import { SONG_ID } from '../song.mjs?v=f2761dd';
import { birthday } from './song_birthday.mjs?v=f2761dd';
import { twinkle } from './song_twinkle.mjs?v=f2761dd';

import { spider } from './song_spider.mjs?v=f2761dd';

import { jingle } from './song_jingle.mjs?v=f2761dd';

import { bus } from './song_bus.mjs?v=f2761dd';

import { lamb } from './song_lamb.mjs?v=f2761dd';
import { anthem } from './song_anthem.mjs?v=f2761dd';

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

