// The way back, the same painted doorway the Valley now uses (Dec 10 night). Balk: "make the back buttons almost
// everywhere a lot more easy to notice, and they're all just weird looking ... she never knows like what it is."
// The Valley's builder painted one wooden doorway with its red door open (art by Astra, Dec 10, copied into
// art/doorway/), and through it she sees where it takes her. The Piano uses the same doorway, so a child who knows
// the Valley's way back knows this one:
//   valley - the path into her valley under its sun (snowy Dec to Feb), from the song hill;
//   hill   - the song hill's rainbow bridge in this season's painting, from a song or any room on the hill;
//   wall   - the concert wall's frame, from a concert or a Christmas picture opened on the wall;
//   garden - the practice garden's greenhouse, from a Christmas picture opened in the garden.
// One doorway per view. The Valley's palm guard is for drawing; nothing here is drawn, so the Piano keeps its own
// rule instead: Home needs a 1 s hold (P09), the room doorways a tap.
import { sfx } from './audio.mjs?v=40b2fc9';

const hillArt = () => {
  const body = document.body.dataset;
  return body.season === 'xmas' ? './art/xmas/winter-hill.webp' : './art/hill/' + (body.hill || 'winter') + '.webp';
};
const VIEWS = {
  valley: () => ({ land: ['./art/doorway/valley-' + ((document.body.dataset.hill || 'winter') === 'winter' ? 'snow' : 'green') + '.webp', 'cover', '50% 0%'] }),
  // The bridge under its rainbow, in the middle of every season's hill painting.
  hill: () => ({ land: [hillArt(), '440% auto', '49% 31%'] }),
  wall: () => ({ backdrop: 'wall', thing: './art/keepsake/open.webp' }),
  garden: () => ({ backdrop: 'sky', thing: './art/hill/greenhouse.webp' }),
};

function span(cls) {
  const el = document.createElement('span');
  el.className = cls;
  el.setAttribute('aria-hidden', 'true');
  return el;
}

function fill(scene, to) {
  const view = (VIEWS[to] || VIEWS.hill)();
  scene.className = 'way-back-view' + (view.backdrop ? ' is-' + view.backdrop : '');
  scene.style.backgroundImage = view.land ? `url("${view.land[0]}")` : '';
  scene.style.backgroundSize = view.land?.[1] || '';
  scene.style.backgroundPosition = view.land?.[2] || '';
  const img = view.thing ? Object.assign(document.createElement('img'), { src: view.thing, alt: '', draggable: false, className: 'way-back-place' }) : null;
  scene.replaceChildren(...(img ? [img] : []), span('way-back-glow'));
}

// Make `button` the doorway back to `to`. Keeps the button's own listeners and label.
export function paintWayBack(button, to = 'hill') {
  if (!button) return button;
  const scene = span('way-back-view');
  button.replaceChildren(scene, span('way-back-frame'));
  button.classList.add('way-back');
  setWayTo(button, to);
  return button;
}

// Point an existing doorway somewhere else (the view changes; the doorway stays put).
export function setWayTo(button, to) {
  const scene = button?.querySelector(':scope > .way-back-view');
  if (!scene || button.dataset.wayTo === to && scene.dataset.art === hillArt()) return;
  button.dataset.wayTo = to;
  scene.dataset.art = hillArt();
  fill(scene, to);
}

// Two soft wooden taps as she goes through.
export function doorSound() { sfx('door'); }

// A room's doorway: paint it, and give the door sound to its tap.
export function roomDoor(button, to = 'hill') {
  paintWayBack(button, to);
  button.addEventListener('click', doorSound);
  return button;
}

// The season can change the painting behind a doorway (Christmas, a new month): repaint what shows.
document.addEventListener('piano:season', () => {
  for (const button of document.querySelectorAll('.way-back')) {
    const to = button.dataset.wayTo;
    delete button.dataset.wayTo;
    setWayTo(button, to);
  }
});
