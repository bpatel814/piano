import { startSongParty } from './party.mjs?v=464d2ba';
import { game } from './state.mjs?v=464d2ba';

export function image(parent, name, source = name, valley = false) {
  const img = new Image();
  img.alt = '';
  img.draggable = false;
  img.className = name;
  img.src = './art/' + (valley ? 'valley/' : 'songs/') + source + '.webp';
  parent.append(img);
  return img;
}
export function hotspot(parent, name, label, fn, source = name) {
  const b = document.createElement('button');
  b.className = name + '-target';
  b.type = 'button';
  b.dataset.partyObstacle = '';
  b.setAttribute('aria-label', label);
  if (source) image(b, 'target-art', source);
  b.addEventListener('click', fn);
  parent.append(b);
  return b;
}
export function pulse(el, frames, ms = 520) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  el.getAnimations().forEach(a => a.cancel());
  el.animate(frames, {duration: ms, easing: 'ease-out'});
}
export function world(mood, build) {
  let current;
  const ready = () => { current.el.dataset.finished = 'true'; current.toy?.(); };
  return {
    mood,
    start() {
      const el = document.createElement('div');
      el.className = 'song-world';
      document.querySelector('#stage-scene').append(el);
      current = {el, ...build(el)};
      current.draw?.(game.state);
      if (game.state.complete) ready();
    },
    note(prior) { current?.draw?.(game.state, prior); },
    line(index) { current?.line?.(index); },
    end() { ready(); startSongParty(); },
    reset() {
      if (current) { current.cleanup?.(); current.el.remove(); current = undefined; }
    },
  };
}
export function particles(parent, kind, art, count) {
  const layer = document.createElement('div');
  layer.className = kind;
  for (let i = 0; i < count; i++) {
    const img = image(layer, 'particle', art);
    img.style.left = (5 + (i * 43) % 92) + '%';
    img.style.setProperty('--delay', -(i * .37) + 's');
    img.style.setProperty('--fall', (2 + (i % 5) * .28) + 's');
  }
  parent.append(layer);
  return layer;
}

