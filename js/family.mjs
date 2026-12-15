import { anthemPose } from './anthem_art.mjs?v=48a8dc7';
import { initPartyTouches } from './party_moves.mjs?v=48a8dc7';
import { initDance } from './party_dance.mjs?v=48a8dc7';
import { seatFamily } from './party_layout.mjs?v=48a8dc7';
import { FAMILY } from '../song.mjs?v=48a8dc7';
import { game } from './state.mjs?v=48a8dc7';

import { personArt, setPersonArt } from './people.mjs?v=48a8dc7';

function guestArt(party) {
  const who = document.querySelector('#who').value;
  const img = document.querySelector('#birthday-guest-art');
  // After the anthem the listener looks proud rather than wearing a party hat.
  const anthem = document.body.dataset.songScene === 'anthem';
  if (img) setPersonArt(img, who, anthem ? anthemPose(who) : party ? 'cheer' : 'wave');
}

// Family scene (Balk, Nov 16): when the song ends, everyone else at the party pops in around the band, smaller than the
// birthday person, and cheers. They stand in whatever room is free above the piano (measured each time, one row or two),
// so they never cover the candles, cake, keys, buttons or the birthday person. Grown-ups tick who is coming (save: away).
const FAMILY_ART = {
  Rayna: [304, 440],
  Mommy: [240, 440],
  Daddy: [260, 440],
  Ba: [254, 440],
  Grandpa: [224, 440],
  Hiralba: [285, 440],
  Veer: [275, 440],
  Ishan: [252, 330],
  Fia: [273, 666],
  'Valley friend': [422, 440],
};

function partyPeople() {
  const who = document.querySelector('#who').value;
  const seated = new Set(Array.from(document.querySelectorAll('.song-world [data-party-rider]:not([hidden])'),
    seat => seat.dataset.partyRider));
  return FAMILY.filter((n) => n !== who && !game.away.includes(n) && !seated.has(n));
}

function hideFamily() {
  document.querySelector('#family-scene')?.remove();
}

function showFamily(restored = false) {
  hideFamily();
  if (game.free) return;
  const people = partyPeople();
  if (!people.length) return;
  const layer = document.createElement('div');
  layer.id = 'family-scene';
  if (restored) layer.dataset.restored = '';
  layer.setAttribute('aria-hidden', 'true');
  people.forEach((n, i) => {
    const img = document.createElement('img');
    setPersonArt(img, n, document.body.dataset.songScene === 'anthem' ? anthemPose(n, true) : 'cheer');
    img.alt = '';
    img.className = 'fam';
    img.dataset.who = n;
    img.style.setProperty('--d', `${(0.10 + i * 0.12).toFixed(2)}s`);
    layer.append(img);
  });
  document.querySelector('#stage').append(layer);
  layoutFamily();
  [120, 450, 1000].forEach((t) => setTimeout(layoutFamily, t));
}

// Pictures count only where they are drawn (object-fit: contain), so people can stand close beside the cake and the birthday person.
function drawnRect(e) {
  if (e.id === 'birthday-guest-art' && document.body.matches('.celebrating')) {
    // A replay hop or a touch should never change the host's reserved seat.
    const host = document.querySelector('#birthday-guest'), style = getComputedStyle(host);
    const left = parseFloat(style.left), top = parseFloat(style.top), width = host.offsetWidth, height = host.offsetHeight;
    return {left, top, width, height, right:left+width, bottom:top+height};
  }
  const r = e.getBoundingClientRect();
  if (e.tagName !== 'IMG' || !e.naturalWidth) return r;
  const k = Math.min(r.width / e.naturalWidth, r.height / e.naturalHeight),
    w = e.naturalWidth * k,
    h = e.naturalHeight * k,
    [px, py] = getComputedStyle(e)
      .objectPosition.split(' ')
      .map((v) => parseFloat(v) / 100),
    l = r.left + (r.width - w) * (isNaN(px) ? 0.5 : px),
    t = r.top + (r.height - h) * (isNaN(py) ? 0.5 : py);
  return { left: l, right: l + w, top: t, bottom: t + h, width: w, height: h };
}

function familyObstacles(kbTop) {
  const out = [];
  if (document.documentElement.dataset.ipadChrome) {
    // Leave headroom for the tallest guest's upward cheer below the status strip.
    const top = document.querySelector('.topbar').getBoundingClientRect().top;
    out.push({ l: 0, r: innerWidth, t: 0, b: top + 20 });
  }
  document
    .querySelectorAll(
      'button,[data-party-obstacle],.topbar a,#cake .cake-art,#candles .reward-flame,#birthday-guest-art,#firefly-jar,body.twinkle #star-row .song-star',
    )
    .forEach((e) => {
      if (e.closest('#settings,.keyboard-window,#family-scene,#birthday-pictures,.panel-data,#party-plates button')) return;
      const r = drawnRect(e);
      if (!r.width || !r.height || r.top >= kbTop || r.width > innerWidth * 0.7) return;
      const cs = getComputedStyle(e);
      // A toy briefly replaces the portrait, but the guest still needs the same seat.
      if (cs.visibility === 'hidden' || cs.display === 'none' || (cs.opacity === '0' && e.id !== 'birthday-guest-art')) return;
      const pad = e.matches('.song-star,[data-party-obstacle]') ? 12 : 6;
      out.push({ l:r.left-pad, r:r.right+pad, t:r.top-pad, b:r.bottom+pad });
    });
  return out;
}

function layoutFamily() {
  const layer = document.querySelector('#family-scene'),
    keyboard = document.querySelector('.keyboard-window');
  if (!layer?.getClientRects().length || !keyboard || document.body.dataset.songScene === 'anthem') return;
  const base = keyboard.getBoundingClientRect().top - 2;
  if (base < 60) return;
  const obstacles = familyObstacles(base + 2),
    gap = 5;
  if (matchMedia('(orientation: landscape)').matches && seatFamily(layer, base, obstacles, FAMILY_ART)) return;
  const people = [...layer.children]
    .map((img) => {
      const [width, height] = FAMILY_ART[img.dataset.who];
      const scale = Math.max(440, height);
      return { img, width: width / scale, height: height / scale };
    })
    .sort((a, b) => b.width - a.width);
  const gaps = (top, bottom, blocked) => {
    let free = [[8, innerWidth - 8]];
    for (const { l, r, t, b } of blocked) {
      if (b <= top || t >= bottom) continue;
      free = free.flatMap(([left, right]) =>
        r <= left || l >= right
          ? [[left, right]]
          : [
              [left, l],
              [r, right],
            ].filter(([start, end]) => end - start > gap),
      );
    }
    return free;
  };
  const row = (group, bottom, height, blocked, back = false) => {
    const slots = gaps(bottom - height, bottom, blocked).map(([left, right]) => ({
      left,
      right,
      used: 0,
      people: [],
    }));
    for (const person of group) {
      const width = person.width * height;
      const slot = slots
        .filter((s) => s.right - s.left - s.used >= width + (s.used ? gap : 0))
        .sort((a, b) => b.right - b.left - b.used - (a.right - a.left - a.used))[0];
      if (!slot) return null;
      slot.used += width + (slot.used ? gap : 0);
      slot.people.push({ ...person, width, height: person.height * height });
    }
    return slots.flatMap((slot) => {
      let x = (slot.left + slot.right - slot.used) / 2;
      return slot.people.map((person) => {
        const placed = { ...person, x, y: bottom - person.height, bottom, back };
        x += person.width + gap;
        return placed;
      });
    });
  };
  const twoRows = (height) => {
    // Keep Pip and wings at the front. Keep the back row away from heads in that row.
    for (let mask = 1; mask < (1 << people.length) - 1; mask++) {
      const front = people.filter((_, i) => mask & (1 << i));
      const back = people.filter((_, i) => !(mask & (1 << i)));
      if (back.some((p) => p.img.dataset.who === 'Valley friend')) continue;
      const low = row(front, base, height, obstacles);
      if (!low) continue;
      const heads = low.map((p) => ({
        l: p.x + p.width * 0.18,
        r: p.x + p.width * 0.82,
        t: p.y - 3,
        b: p.y + p.height * 0.56,
      }));
      const high = row(back, base - height * 0.52, height * 0.88, [...obstacles, ...heads], true);
      if (high) return [...low, ...high];
    }
    return null;
  };
  const guestHeight = document.querySelector('#birthday-guest').getBoundingClientRect().height || base;
  const maxHeight = Math.min(base * 0.66, guestHeight * 0.62, 180),
    comfortable = Math.max(38, base * 0.24);
  let plan = null;
  for (let h = maxHeight; h >= comfortable && !plan; h *= 0.92) plan = row(people, base, h, obstacles);
  for (let h = maxHeight; h >= 24 && !plan; h *= 0.92) plan = twoRows(h) || row(people, base, h, obstacles);
  if (!plan) return;
  for (const p of plan)
    Object.assign(p.img.style, {
      left: `${p.x}px`,
      top: `${p.y}px`,
      width: `${p.width}px`,
      height: `${p.height}px`,
      zIndex: p.back ? '20' : '22',
    });
}

// Batch B row 11: the cheer runs as its own Web Animation on top of the CSS ones. Swapping a .cheer class used to replace and
// then restart the entry animation (famIn, delayed, filled backwards), so each person vanished for up to 1.2 s.
function familyCheer() {
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  document.querySelectorAll('#family-scene .fam').forEach((img, k) => {
    try {
      // A tall guest beside the sleeping stars has only a small gap above their head.
      const lift = document.body.matches('.twinkle.night') ? 'translateY(-6px)' : 'translateY(-12%)';
      img.animate(
        [{ transform: 'none' }, { transform: lift, offset: 0.4 }, { transform: 'none' }],
        { duration: 700, delay: 80 + k * 90, easing: 'cubic-bezier(.3,.7,.4,1)' },
      );
    } catch {}
  });
}

let beatSide = 1;
function familyBeat() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  beatSide *= -1;
  document.querySelectorAll('#family-scene .fam').forEach(img => {
    img.animate([{translate:'0 -2%'},{translate:'0 -6%',rotate:beatSide+'deg',offset:.42},{translate:'0 0'}],
      {duration:240,easing:'ease-out'});
  });
}
function guestHop(big = false) {
  const g = document.querySelector('#birthday-guest');
  if (!g) return;
  g.classList.remove('guest-hop', 'guest-cheer');
  void g.offsetWidth;
  g.classList.add(big ? 'guest-cheer' : 'guest-hop');
}

function singNote() {
  const g = document.querySelector('#birthday-guest')?.getBoundingClientRect?.();
  if (!g || !g.width) return;
  const n = document.createElement('img');
  n.className = 'sung-note';
  n.src = './art/valley/music-note.png';
  n.alt = '';
  n.style.left = `${g.left + g.width * (0.25 + Math.random() * 0.5)}px`;
  n.style.top = `${g.top + g.height * 0.2}px`;
  n.style.setProperty('--sway', `${Math.round(Math.random() * 40 - 20)}px`);
  document.body.append(n);
  setTimeout(() => n.remove(), 1700);
}

function initFamily() {
  initDance(guestArt);
  initPartyTouches();
  FAMILY.forEach((n) => {
    const i = new Image();
    i.src = personArt(n, 'cheer');
  });

  new MutationObserver(() => requestAnimationFrame(layoutFamily)).observe(document.querySelector('#stage-scene'), { childList: true, subtree: true });
  window.addEventListener('resize', () => layoutFamily());
  document.addEventListener('piano:ipadlayout', layoutFamily);

  if (typeof ResizeObserver !== 'undefined' && document.querySelector('.keyboard-window'))
    new ResizeObserver(() => layoutFamily()).observe(document.querySelector('.keyboard-window'));

  document.querySelector('.keyboard-window')?.addEventListener('transitionend', () => layoutFamily());
}

export {
  familyCheer,
  familyBeat,
  guestArt,
  guestHop,
  hideFamily,
  initFamily,
  layoutFamily,
  showFamily,
  singNote,
};
