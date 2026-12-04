import { SONGS } from '../song.mjs?v=feba61a';
import { ownedLines, recordFor } from './learn_progress.mjs?v=feba61a';
import { currentSeason } from './season.mjs?v=feba61a';

const gardenKey = 'birthday-piano-x-garden-v1';
const photoKey = 'birthday-piano-x-tree-picture-';
const memory = new Map();
export const bedSize = 12;

function storage() {
  try {
    if (sessionStorage.getItem('birthday-piano-x-christmas-preview')) return sessionStorage;
    return localStorage;
  } catch { return null; }
}

export function flowers() {
  const store = storage();
  try {
    const saved = JSON.parse(store?.getItem(gardenKey));
    if (Array.isArray(saved)) return saved;
  } catch {}
  return memory.get(store) || [];
}

function save(garden) {
  const store = storage();
  memory.set(store, garden);
  try { store?.setItem(gardenKey, JSON.stringify(garden)); } catch {}
}

export function addFlower({ song, who }) {
  const { day, season } = currentSeason();
  if (season || !SONGS[song]) return;
  const garden = flowers();
  if (garden.filter(f => f.day === day && f.line === undefined).length < 3) {
    garden.push({ day, song, who });
    save(garden);
  }
}

export function growGold() {
  const garden = flowers();
  const learned = new Set(garden.filter(f => Number.isInteger(f.line)).map(f => f.song + '/' + f.line));
  const start = garden.length;
  for (const song of Object.keys(SONGS)) {
    for (const line of ownedLines(song)) {
      if (learned.has(song + '/' + line)) continue;
      garden.push({ song, line, day: recordFor(song).gold[line][0] });
      garden.at(-1).spot = nearestSpot(garden, garden.length - 1, (line % 6 + .5) / 6, .2);
    }
  }
  if (garden.length !== start) save(garden);
  return garden;
}

// Two staggered rows give each stem a distinct place, even after a near miss.
export function spotPosition(spot) {
  return [(.55 + spot % 6 + (spot < 6 ? .15 : 0)) / 6.3, spot < 6 ? .40 : .85];
}
function nearestSpot(garden, index, x, y) {
  const start = index - index % bedSize;
  const used = new Set(garden.slice(start, start + bedSize).map(f => f.spot));
  let best, distance = Infinity;
  for (let i = 0; i < bedSize; i++) {
    const [sx, sy] = spotPosition(i);
    const d = Math.hypot(sx - x, (sy - y) * .5);
    if (!used.has(i) && d < distance) { best = i; distance = d; }
  }
  return best;
}
export function plant(index, x, y) {
  const garden = flowers();
  if (!garden[index] || Number.isInteger(garden[index].spot)) return;
  garden[index].spot = nearestSpot(garden, index, x, y);
  save(garden);
}

function savePicture(store, year, tree, bells) {
  const photo = {year,tree,bells:[...new Set(bells)].filter(n => Number.isInteger(n) && n >= 0 && n < 5).sort()};
  try {
    const json = JSON.stringify(photo), key = photoKey + year;
    if (store?.getItem(key) !== json) store?.setItem(key,json);
  } catch {}
  return photo;
}

export function rememberTreePicture(tree, bells) {
  const {day, season} = currentSeason();
  if (!season || !(tree.ornaments.length || tree.star || bells.length)) return;
  const year = Number(day.slice(0,4)) - Number(day.endsWith('01-01'));
  savePicture(storage(),year,tree,bells);
}

export function pastTrees() {
  const { day } = currentSeason();
  const trees = new Map();
  const target = storage();
  // Pictures are frozen independently of both practice resets and next Christmas.
  // Earlier builds have only the tree and the dated learning record.
  try {
    for (const store of new Set([localStorage, target])) {
      if (!store) continue;
      const keys = Object.keys(store);
      for (const key of keys) {
        if (!key.startsWith(photoKey)) continue;
        const year = Number(key.slice(photoKey.length));
        if (!Number.isInteger(year) || day <= (year+1)+'-01-01') continue;
        let photo;
        try { photo=JSON.parse(store.getItem(key)); } catch { continue; }
        if (Array.isArray(photo?.tree?.ornaments) && Array.isArray(photo.bells)) trees.set(year,photo);
      }
      for (const key of keys) {
        const match = /^birthday-piano-x-tree-(\d{4})(-preview)?$/.exec(key);
        if (!match || (match[2] && store !== sessionStorage)) continue;
        const year = Number(match[1]), last = (year + 1) + '-01-01';
        if (day <= last || trees.has(year)) continue;
        let tree;
        try { tree = JSON.parse(store.getItem(key)); } catch { continue; }
        if (!Array.isArray(tree?.ornaments)) continue;
        const gold = new Set(Array.isArray(tree.gold) ? tree.gold : []);
        for (const [line, dates] of Object.entries(recordFor('jingle').gold)) {
          if (dates.some(d => d <= last)) gold.add(Number(line));
        }
        if (tree.ornaments.length || tree.star || gold.size) trees.set(year,savePicture(target,year,tree,gold));
      }
    }
  } catch {}
  return [...trees.values()].sort((a,b) => b.year - a.year);
}
