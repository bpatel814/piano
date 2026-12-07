import { SONG_ID } from '../song.mjs?v=a1a2212';
import { birthday } from './song_birthday.mjs?v=a1a2212';
import { twinkle } from './song_twinkle.mjs?v=a1a2212';

import { spider } from './song_spider.mjs?v=a1a2212';

import { jingle } from './song_jingle.mjs?v=a1a2212';

import { bus } from './song_bus.mjs?v=a1a2212';

import { lamb } from './song_lamb.mjs?v=a1a2212';
import { anthem } from './song_anthem.mjs?v=a1a2212';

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

