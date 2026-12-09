import { PHRASES } from '../song.mjs?v=17ba9ee';
import { sound } from './audio.mjs?v=17ba9ee';
import { image, hotspot, world, particles, pulse } from './song_world.mjs?v=17ba9ee';

export const spider = world('dance', el => {
  image(el, 'cottage').dataset.partyObstacle = '';
  image(el, 'puddle');
  const friend = image(el, 'climber', 'squishy_spider_idle', true);
  friend.dataset.partyObstacle = '';
  const rain = particles(el, 'rainfall', 'drop', 17);
  const umbrella = image(document.querySelector('#birthday-guest'), 'song-prop umbrella', 'umbrella');
  image(el, 'rainbow');
  const seen = new Set();
  function weather(wet, toy) {
    el.classList.toggle('wet', wet);
    umbrella.hidden = !wet;
    rain.hidden = !wet;
    if (toy) {
      el.classList.add('sunrise');
      el.classList.toggle('puddled', wet);
      el.style.setProperty('--height', wet ? '.03' : '1');
      friend.src = './art/valley/' + (wet ? 'sing_spider' : 'squishy_spider_idle') + '.webp';
      pulse(friend, [{rotate:'0deg'},{rotate:'10deg'},{rotate:'-8deg'},{rotate:'0deg'}]);
      sound(wet ? 'G4' : 'E5', false, true);
      seen.add(wet);
      if (seen.size === 2) el.classList.add('has-rainbow');
    }
  }
  const cloud = hotspot(el, 'cloud', 'Make it rain', () => weather(true, true));
  const sun = hotspot(el, 'sun', 'Bring out the sun', () => weather(false, true));
  cloud.disabled = sun.disabled = true;
  return {
    draw(state) {
      const p = state.phrase, n = state.note / PHRASES[p].length;
      const height = [n * .5, .5 + n * .5, 1, 1 - n, .02, .02, n * .48, .48 + n * .52][p];
      el.style.setProperty('--height', String(state.complete ? 1 : height));
      el.classList.toggle('sunrise', p >= 4);
      el.classList.toggle('cloud-in', p >= 2 && p <= 3);
      el.classList.toggle('puddled', p >= 2 && p < 5);
      el.style.setProperty('--puddle-scale', p === 5 ? String(1 - n) : '1');
      if (p === 5) el.classList.add('puddled');
      weather(p === 2 || p === 3, false);
      friend.src = './art/valley/' + (p === 3 ? 'sing_spider' : 'squishy_spider_idle') + '.webp';
      if (p === 3) pulse(friend, [{rotate:'-7deg'},{rotate:'8deg'},{rotate:'0deg'}], 300);
    },
    toy() { cloud.disabled = sun.disabled = false; },
    cleanup() { umbrella.remove(); },
  };
});

