import { PHRASES } from '../song.mjs?v=c1312d1';
import { anthemPose, makeAnthemMast } from './anthem_art.mjs?v=c1312d1';
import { personImage } from './people.mjs?v=c1312d1';
import { particles, world } from './song_world.mjs?v=c1312d1';
import { game } from './state.mjs?v=c1312d1';

export const anthem = world('still', el => {
  el.classList.add('anthem-world');
  const mast = makeAnthemMast();
  const company = document.createElement('div');
  company.className = 'anthem-company';
  const listener = document.querySelector('#who').value;
  // Keep the selected person in the group exactly once, even when a grandparent is picked.
  for (const name of new Set(['Ba', listener, 'Rayna', 'Grandpa'])) {
    if (name !== listener && game.away.includes(name)) continue;
    const person = personImage(name, anthemPose(name), name === listener ? 'anthem-listener' : '');
    person.alt = name === 'Grandpa' ? 'Dada' : name;
    company.append(person);
  }
  el.append(mast, company);
  return {
    draw(state) {
      const finishedLines = state.complete ? PHRASES.length : state.phrase;
      el.style.setProperty('--raised', String(finishedLines / PHRASES.length));
    },
    toy() {
      if (!mast.querySelector('.anthem-petals')) particles(mast, 'anthem-petals', 'petal', 11);
    },
  };
});
