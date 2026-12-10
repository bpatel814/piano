import { flyFlame, focusNextCandle, renderCandles } from './candles.mjs?v=e3f0024';
import { guestHop } from './family.mjs?v=e3f0024';
import { startCelebration } from './party.mjs?v=e3f0024';
import { game } from './state.mjs?v=e3f0024';
import { FAMILY } from '../song.mjs?v=e3f0024';
import { personImage } from './people.mjs?v=e3f0024';
import { birthdayToday } from './today_invite.mjs?v=e3f0024';

let visitors;
let sequence = 0;
let visitorOrder = [];
function arrive(lines) {
  if (!visitors) return;
  const here = visitorOrder.filter(who => !game.away.includes(who));
  const names = here.slice(0, Math.min(3, lines));
  for (const guest of visitors.querySelectorAll('img')) {
    if (!names.includes(guest.dataset.personId)) guest.remove();
  }
  for (const who of names) {
    if (![...visitors.children].some(img => img.dataset.personId === who))
      visitors.append(personImage(who, 'wave', 'garden-visitor'));
  }
}

export const birthday = {
  mood: 'dance',
  start(restored) {
    const who = document.querySelector('#who').value;
    if (!restored) sequence++;
    const candidates = FAMILY.filter(n => n !== who);
    const offset = Math.max(0, sequence - 1) % candidates.length;
    visitorOrder = candidates.slice(offset).concat(candidates.slice(0, offset));
    visitors = document.createElement('div');
    visitors.id = 'garden-visitors';
    visitors.setAttribute('aria-hidden','true');
    document.querySelector('#stage').append(visitors);
    document.body.classList.toggle('birthday-today',birthdayToday(who));
    arrive(game.candles.filter(Boolean).length);
    renderCandles();
  },
  reset() {
    visitors?.remove();
    visitors = null;
    document.body.classList.remove('birthday-today');
  },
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
    arrive(game.candles.filter(Boolean).length);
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

