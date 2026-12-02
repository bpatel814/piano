import { SONG_ID } from '../song.mjs?v=cfc49ae';
import { birthday } from './song_birthday.mjs?v=cfc49ae';
import { twinkle } from './song_twinkle.mjs?v=cfc49ae';

import { spider } from './song_spider.mjs?v=cfc49ae';

import { jingle } from './song_jingle.mjs?v=cfc49ae';

import { bus } from './song_bus.mjs?v=cfc49ae';

import { lamb } from './song_lamb.mjs?v=cfc49ae';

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

