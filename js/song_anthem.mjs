import { PHRASES } from '../song.mjs?v=c4a4d08';
import { image, particles, pulse, world } from './song_world.mjs?v=c4a4d08';
import { personImage, setPersonArt } from './people.mjs?v=c4a4d08';

// Jana Gana Mana is played straight. Nobody dances: Ba and Dada stand beside the flagpole,
// the flag climbs one step for each line she plays, and when the anthem is finished
// marigold petals drift down from the flag, as they do when a flag is unfurled at home in India.
export const anthem = world('still', el => {
  el.classList.add('anthem-world');
  // The family who gather after the anthem stand clear of the flag and its pole.
  image(el, 'anthem-pole', 'flagpole').dataset.partyObstacle = '';
  const flag = image(el, 'anthem-flag', 'flag');
  flag.dataset.partyObstacle = '';
  const who = document.querySelector('#who')?.value;
  const elders = document.createElement('div');
  elders.className = 'anthem-elders';
  for (const name of ['Ba', 'Grandpa'].filter(n => n !== who)) elders.append(personImage(name, 'proud', 'anthem-elder', 'winter-proud'));
  el.append(elders);
  let petals;
  return {
    draw(state) {
      const lines = state.complete ? PHRASES.length : state.phrase;
      el.style.setProperty('--raised', String(lines / PHRASES.length));
    },
    line() { pulse(flag, [{rotate:'0deg'}, {rotate:'-1.5deg'}, {rotate:'0deg'}], 900); },
    toy() {
      if (petals) return;
      petals = [particles(el, 'anthem-petals', 'petal', 8), particles(el, 'anthem-petals late', 'petal-gold', 6)];
      for (const img of elders.querySelectorAll('img')) {
        delete img.dataset.winterPose;
        setPersonArt(img, img.dataset.personId, 'clap');
      }
    },
  };
});
