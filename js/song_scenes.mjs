import { SONG_ID } from '../song.mjs?v=feba61a';
import { birthday } from './song_birthday.mjs?v=feba61a';
import { twinkle } from './song_twinkle.mjs?v=feba61a';

import { spider } from './song_spider.mjs?v=feba61a';

import { jingle } from './song_jingle.mjs?v=feba61a';

import { bus } from './song_bus.mjs?v=feba61a';

import { lamb } from './song_lamb.mjs?v=feba61a';
import { anthem } from './song_anthem.mjs?v=feba61a';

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

