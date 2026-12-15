import { personArt } from './people.mjs?v=48a8dc7';

// The toes and hair move in the winter paintings. Coordinates are percentages
// of the painted figure, independent of the size of the guest's place on stage.
// First costume, then everyday and winter [head x, ear y, ear offset, left toe x, right toe x].
const fittings = {
  Daddy:          ['hat',     [38,25,32,20,75], [50,28,32,32,79]],
  Mommy:          ['slippers',[42,24,31,34,65], [48,29,28,34,79]],
  Grandpa:        ['ears',    [54,21,31,31,66], [51,25,27,32,66]],
  Ba:             ['slippers',[50,23,26,36,65], [50,28,25,36,64]],
  Hiralba:        ['hat',     [50,24,26,36,64], [49,27,27,35,65]],
  Veer:           ['ears',    [52,27,31,32,64], [48,32,35,34,66]],
  Ishan:          ['hat',     [47,34,35,20,80], [47,39,35,21,79]],
  Fia:            ['slippers',[50,26,35,27,69], [50,30,35,28,70]],
  Rayna:          ['ears',    [51,28,26,37,63], [48,31,26,36,62]],
  'Valley friend':['slippers',[50,47,30,39,61], [50,47,30,39,61]],
};
const toys = {
  hat: 'squishy_spider_idle',
  slippers: 'stories_rabbit',
  ears: 'plush_bear_idle',
};
const order = Object.keys(toys);
const nextCostume = new Map();
let current, timer;

function toyImage(name) {
  const img = new Image();
  img.src = './art/valley/' + toys[name] + '.webp';
  img.alt = '';
  return img;
}

// Fetch the three small toys while she plays, including on a resumed song.
document.addEventListener('piano:songstart', () => order.forEach(toyImage), {once:true});

export function clearCostume() {
  clearTimeout(timer);
  current?.remove();
  current = null;
  document.querySelector('#birthday-guest')?.removeEventListener('pointerdown', clearCostume);
}

export function wearToy(who) {
  clearCostume();
  const fitting = fittings[who];
  if (!fitting) return;
  const winter = document.body.dataset.season === 'xmas';
  const [headX, earY, earOffset, leftToe, rightToe] = fitting[winter ? 2 : 1];
  const costume = nextCostume.get(who) || fitting[0];
  const layer = document.createElement('div');
  layer.className = 'toy-costume';
  layer.dataset.costume = costume;
  layer.setAttribute('aria-hidden', 'true');
  const dancer = new Image();
  dancer.src = personArt(who, winter ? 'winter-dance-finish' : 'dance-finish');
  dancer.alt = '';
  layer.append(dancer);
  function putToy(x, y, mirror = false) {
    const toy = toyImage(costume);
    toy.className = 'worn-toy';
    toy.style.left = x + '%';
    toy.style.top = y + '%';
    if (mirror) toy.classList.add('mirror');
    layer.append(toy);
  }
  if (costume === 'hat') putToy(headX, who === 'Valley friend' ? 14 : 5);
  if (costume === 'slippers') {
    putToy(leftToe, 89);
    putToy(rightToe, 89, true);
  }
  if (costume === 'ears') {
    putToy(headX - earOffset, earY);
    putToy(headX + earOffset, earY, true);
  }
  current = layer;
  const guest = document.querySelector('#birthday-guest');
  guest.append(layer);
  // A touch on the guest starts their dance. Extra fingers on the keys can finish landing.
  guest.addEventListener('pointerdown', clearCostume, {once:true});
  timer = setTimeout(clearCostume, 1250);
  // Keep the ordinary person visible until the entire costume can be painted.
  Promise.all([...layer.children].map(img => img.decode())).then(() => {
    if (current !== layer) return;
    layer.style.setProperty('--pose-ratio', dancer.naturalWidth / dancer.naturalHeight);
    layer.classList.add('dressed');
    nextCostume.set(who, order[(order.indexOf(costume) + 1) % order.length]);
  }).catch(() => { if (current === layer) clearCostume(); });
}
