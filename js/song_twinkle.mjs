import { lightStar, starryFinale } from './party.mjs?v=f820c31';
import { game } from './state.mjs?v=f820c31';
import { image } from './song_world.mjs?v=f820c31';

let props = [];
function bedtime(phrase) {
  const guest = document.querySelector('#birthday-guest');
  guest.classList.toggle('cloud-bedtime', phrase >= 1);
  guest.classList.toggle('tucked-in', phrase >= 3);
  guest.classList.toggle('wearing-cap', phrase >= 4);
  guest.classList.toggle('sleep-breath', phrase >= 5);
}
export const twinkle = {
  mood: 'sleepy',
  start() {
    const guest = document.querySelector('#birthday-guest');
    props = ['bed','blanket','cap','sleepy-z'].map(name => image(guest,'song-prop bedtime-'+name,name));
    const stage = document.querySelector('#stage-scene');
    for (const [pose,art] of [['bedtime-moon','moon-awake'],['dreaming-moon','moon']]) {
      const moon=image(stage,'song-prop '+pose,art);
      moon.dataset.partyObstacle='';
      props.push(moon);
    }
    bedtime(game.state.complete ? 6 : game.state.phrase);
  },
  line(index, key) { lightStar(index, key); bedtime(index+1); },
  end(keyboardOrigin) { starryFinale(keyboardOrigin); },
  reset() {
    props.forEach(el=>el.remove()); props = [];
    bedtime(0);
    document.body.classList.remove('moon-asleep');
  },
};

