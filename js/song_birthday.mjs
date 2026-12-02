import { flyFlame, focusNextCandle, renderCandles } from './candles.mjs?v=f820c31';
import { guestHop } from './family.mjs?v=f820c31';
import { startCelebration } from './party.mjs?v=f820c31';
import { game } from './state.mjs?v=f820c31';

export const birthday = {
  mood: 'dance',
  note(prior) {
    if (prior.phrase === 2 && prior.note === 5) guestHop(true);
    document.querySelector('#birthday-guest').classList.toggle('guest-dear',
      !game.state.complete && game.state.phrase === 2 && game.state.note >= 4);
  },
  line(index, key) {
    game.candles[index] = true;
    game.justLit = index;
    if (game.candles.every(Boolean)) game.cakeReady = game.state.stage === 1 || game.state.complete;
    renderCandles();
    flyFlame(key, index);
  },
  end(keyboardOrigin) {
    if (game.candles.every(Boolean)) {
      game.cakeReady = true;
      renderCandles();
    }
    if (game.cakeReady) {
      startCelebration();
      if (keyboardOrigin && document.activeElement === keyboardOrigin) focusNextCandle();
    }
  },
};

