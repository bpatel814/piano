import { lightStar, starryFinale } from './party.mjs?v=cf50a0b';
import { makeBedroom } from './bedtime.mjs?v=cf50a0b';
import { game } from './state.mjs?v=cf50a0b';

let room;
export const twinkle = {
  mood: 'sleepy',
  start() {
    room=makeBedroom();
    room.line(game.state.phrase);
    if (game.state.complete) room.finish();
  },
  line(index,key) { lightStar(index,key); room?.line(index+1); },
  end(keyboardOrigin) { starryFinale(keyboardOrigin); room?.finish(); },
  reset() {
    room?.remove();
    room=undefined;
    document.body.classList.remove('moon-asleep');
  },
};
