import { SONG_ID } from '../song.mjs?v=c4a4d08';
import { birthday } from './song_birthday.mjs?v=c4a4d08';
import { twinkle } from './song_twinkle.mjs?v=c4a4d08';

import { spider } from './song_spider.mjs?v=c4a4d08';

import { jingle } from './song_jingle.mjs?v=c4a4d08';

import { bus } from './song_bus.mjs?v=c4a4d08';

import { lamb } from './song_lamb.mjs?v=c4a4d08';
import { anthem } from './song_anthem.mjs?v=c4a4d08';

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

