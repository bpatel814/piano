import { lightStar, starryFinale } from './party.mjs?v=5173a9c';
import { makeBedroom } from './bedtime.mjs?v=5173a9c';
import { game } from './state.mjs?v=5173a9c';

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
