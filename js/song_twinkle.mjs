import { lightStar, starryFinale } from './party.mjs?v=4408dc5';
import { makeBedroom } from './bedtime.mjs?v=4408dc5';
import { game } from './state.mjs?v=4408dc5';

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
