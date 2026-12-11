// The way back, the same painted doorway the Valley now uses (Dec 10 night). Balk: "make the back buttons almost
// everywhere a lot more easy to notice, and they're all just weird looking ... she never knows like what it is."
// The Valley's builder painted one wooden doorway with its red door open (art by Astra, Dec 10, copied into
// art/doorway/), and through it she sees where it takes her. The Piano uses the same doorway, so a child who knows
// the Valley's way back knows this one:
//   valley - the path into her valley under its sun (snowy Dec to Feb), from the song hill;
//   hill   - the song hill's rainbow bridge in this season's painting, from a song or any room on the hill;
//   wall   - the concert wall's frame, from a concert replaying on the wall.
// (A Christmas picture is put away with the painted cross below, not a doorway: Dec 11.)
// One doorway per view. The Valley's palm guard is for drawing; nothing here is drawn, so the Piano keeps its own
// rule instead: Home needs a 1 s hold (P09), the room doorways a tap.
import { sfx } from './audio.mjs?v=8e79ccd';

const hillArt = () => {
  const body = document.body.dataset;
  return body.season === 'xmas' ? './art/xmas/winter-hill.webp' : './art/hill/' + (body.hill || 'winter') + '.webp';
};
const VIEWS = {
  valley: () => ({ land: ['./art/doorway/valley-' + ((document.body.dataset.hill || 'winter') === 'winter' ? 'snow' : 'green') + '.webp', 'cover', '50% 0%'] }),
  // The bridge under its rainbow, in the middle of every season's hill painting.
  hill: () => ({ land: [hillArt(), '440% auto', '49% 31%'] }),
  wall: () => ({ backdrop: 'wall', thing: './art/keepsake/open.webp' }),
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

// ---- The rest of the Valley's family (Dec 11): the painted cross and the painted arrows ----
// Balk, Dec 11: "she understands the arrow and stuff. It's just like weirdly off center". The Valley's builder
// painted one honey-wood disc (Astra, Dec 11, copied into art/doorway/) in two kinds, each exactly centred:
//   - put a pop-up card or picture away and stay here: the disc with a coral cross, on the card's top-right corner;
//   - turn a page: the disc with a green arrow, left = the page before, right = the next one.
// The painting is the whole button: no frame, fill or glyph of the button's own, so nothing sits off centre.
const DISC = {
  back: './art/doorway/page-arrow-left.webp',
  next: './art/doorway/page-arrow-right.webp',
  close: './art/doorway/close-x.webp',
};
function paintDisc(button, kind, cls) {
  if (!button) return button;
  const img = Object.assign(document.createElement('img'), { src: DISC[kind], alt: '', draggable: false, className: 'control-disc-art' });
  img.setAttribute('aria-hidden', 'true');
  button.replaceChildren(img);
  button.classList.add('control-disc', cls);
  button.dataset.disc = kind;
  if (kind === 'close') installCloseGuard();
  return button;
}
// A page turner: dir 'back' (the page before) or 'next'.
export function paintArrow(button, dir = 'next') { return paintDisc(button, dir === 'back' ? 'back' : 'next', 'page-arrow'); }
// Put a pop-up card away: the painted cross, for the card's top-right corner.
export function paintClose(button) { return paintDisc(button, 'close', 'card-close'); }

// A five-year-old double-taps. When the cross puts the card away, the second tap of the pair must not land on what
// was under it (a song cover on the hill, a piano key, the picture frame it came from). For 450 ms after a cross is
// tapped, other touches are let go (the Valley's closeEchoBlocked, js/world/way-back.js).
const AFTER_CLOSE_MS = 450;
let shieldUntil = -Infinity, guarded = false;
const onCross = target => Boolean(target?.closest?.('.card-close'));
export function closeEchoBlocked(target, at = performance.now()) { return at < shieldUntil && !onCross(target); }
// A card put away some other way (a tap beside it): the same short guard.
export function noteCardClosed(at = performance.now()) { installCloseGuard(); shieldUntil = at + AFTER_CLOSE_MS; }
function installCloseGuard() {
  if (guarded) return;
  guarded = true;
  const shield = event => {
    if (!closeEchoBlocked(event.target)) return;
    event.stopImmediatePropagation();
    event.preventDefault();
  };
  for (const type of ['pointerdown', 'pointerup', 'touchstart', 'mousedown']) document.addEventListener(type, shield, { capture: true, passive: false });
  document.addEventListener('click', event => {
    if (onCross(event.target)) { noteCardClosed(); return; }
    shield(event);
  }, true);
}

// The season can change the painting behind a doorway (Christmas, a new month): repaint what shows.
document.addEventListener('piano:season', () => {
  for (const button of document.querySelectorAll('.way-back')) {
    const to = button.dataset.wayTo;
    delete button.dataset.wayTo;
    setWayTo(button, to);
  }
});
