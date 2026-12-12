import { SONGS } from '../song.mjs?v=557fa72';
import { sound } from './audio.mjs?v=557fa72';
import { displayName, personImage } from './people.mjs?v=557fa72';
import { currentSeason } from './season.mjs?v=557fa72';
import { image, pictureButton } from './keepsake_scene.mjs?v=557fa72';
import { branches } from './tree_picture.mjs?v=557fa72';
import { addFlower, bedSize, flowers, growGold, pastTrees, plant, spotPosition } from './garden_store.mjs?v=557fa72';
import { paintArrow, paintClose, roomDoor } from './way_back.mjs?v=557fa72';

const home = './art/valley/ui_home.webp';
const gold = './art/garden/buttercup.webp';
function bloom(flower, index) {
  return Number.isInteger(flower.line) ? gold : './art/garden/' + (index % 2 ? 'tulip' : 'daisy') + '.webp';
}

// The Valley's painted arrow disc (js/way_back.mjs): left for the page before, right for the next.
function nextPage(label, direction, action) {
  const button = document.createElement('button');
  button.type = 'button';
  button.setAttribute('aria-label', label);
  paintArrow(button, direction < 0 ? 'back' : 'next');
  button.onclick = action;
  return button;
}

export function treeFrame(archive, album) {
  const frame = document.createElement('button');
  frame.type = 'button';
  frame.className = 'ks-frame garden-frame';
  frame.setAttribute('aria-label', 'Your Christmas tree from ' + archive.year);
  frame.append(branches(archive.tree, true, archive.bells));
  frame.onclick = () => {
    const view = document.createElement('dialog');
    view.className = 'garden-tree-view';
    view.setAttribute('aria-label', frame.getAttribute('aria-label'));
    // A picture put away, not a place left: the Valley's painted cross on its top-right corner (its "see my
    // picture" does the same), and she is back in the garden or at the wall she opened it from.
    const close = document.createElement('button');
    close.type = 'button';
    close.setAttribute('aria-label', 'Put your Christmas picture away');
    paintClose(close).onclick = () => view.close();
    const pictures = Array.isArray(album) ? album : [archive];
    let index = 0;
    function show() {
      const photo = pictures[index];
      const nav = document.createElement('nav');
      nav.className = 'garden-pages';
      if (index) nav.append(nextPage('Newer Christmas picture',-1,() => { index--; show(); }));
      const year = document.createElement('span');
      year.textContent = photo.year;
      nav.append(year);
      if (index < pictures.length-1) nav.append(nextPage('Older Christmas picture',1,() => { index++; show(); }));
      view.setAttribute('aria-label','Your Christmas tree from '+photo.year);
      view.replaceChildren(branches(photo.tree,true,photo.bells),close,nav);
    }
    show();
    document.body.append(view);
    view.addEventListener('close', () => { view.remove(); frame.focus(); }, {once:true});
    view.showModal();
  };
  return frame;
}

export function initGarden() {
  const door = pictureButton('Visit your practice garden', './art/hill/greenhouse.webp', 'garden-door');
  const room = document.createElement('dialog');
  room.id = 'practice-garden';
  room.setAttribute('aria-label', 'Your practice garden');
  const back = roomDoor(pictureButton('Back to the family', home, 'garden-home'), 'hill');
  back.onclick = () => room.close();
  const bed = document.createElement('div');
  bed.className = 'garden-bed';
  const soil = document.createElement('button');
  soil.type = 'button';
  soil.className = 'garden-soil';
  soil.setAttribute('aria-label', 'Plant your flower here');
  const shelf = document.createElement('div');
  shelf.className = 'garden-shelf';
  const pages = document.createElement('nav');
  pages.className = 'garden-pages';
  pages.setAttribute('aria-label','Garden beds');
  room.append(shelf, bed, pages, back);
  document.body.append(door, room);
  let page = 0, helper = 'Mommy', cheering = false;
  let nextIndex = -1;

  function place(x, y) {
    if (nextIndex < 0) return;
    const flower = flowers()[nextIndex];
    plant(nextIndex, x, y);
    helper = flower.who || 'Rayna';
    cheering = true;
    sound(SONGS[flower.song].phrases[0][0], false, true);
    draw();
    refreshDoor();
  }
  soil.onclick = event => {
    const box = bed.getBoundingClientRect();
    place(event.detail ? (event.clientX-box.left)/box.width : .5,
      event.detail ? (event.clientY-box.top)/box.height : .5);
  };
  function draw() {
    const garden = growGold();
    const lastPage = Math.max(0, Math.ceil(garden.length/bedSize)-1);
    page = Math.min(page, lastPage);
    const start = page * bedSize;
    const onPage = garden.slice(start, start + bedSize);
    const pending = onPage.findIndex(f => !Number.isInteger(f.spot));
    nextIndex = pending < 0 ? -1 : start + pending;
    soil.hidden = nextIndex < 0;
    bed.replaceChildren(soil);
    for (const [i, flower] of onPage.entries()) {
      if (!Number.isInteger(flower.spot)) continue;
      const isGold = Number.isInteger(flower.line);
      const label = isGold ? 'Your gold flower for line ' + (flower.line+1) + ' of ' + SONGS[flower.song].title :
        SONGS[flower.song].title + ' for ' + displayName(flower.who || 'Mommy');
      const button = pictureButton(label, bloom(flower, start+i), 'garden-flower');
      const [x,y] = spotPosition(flower.spot);
      button.style.left = x*100+'%';
      button.style.top = y*100+'%';
      button.style.zIndex = flower.spot < 6 ? 1 : 2;
      button.onclick = () => {
        if (nextIndex >= 0) return place(x,y);
        sound(SONGS[flower.song].phrases[flower.line ?? 0][0],false,true);
        helper = flower.who || 'Rayna';
        cheering = true;
        draw();
      };
      bed.append(button);
    }
    shelf.replaceChildren(personImage(helper, cheering ? 'clap' : 'wave', 'garden-helper'));
    const archives = pastTrees();
    if (archives.length) shelf.append(treeFrame(archives[0], archives));
    if (nextIndex >= 0) {
      const seed = pictureButton('Plant the next flower', bloom(garden[nextIndex],nextIndex), 'garden-seed');
      let start, dragged = false;
      seed.onpointerdown = event => {
        if (!event.isPrimary || event.button !== 0) return;
        dragged = false;
        start = [event.clientX,event.clientY];
        seed.setPointerCapture(event.pointerId);
      };
      seed.onpointermove = event => {
        if (!start || !event.isPrimary) return;
        const dx = event.clientX-start[0], dy = event.clientY-start[1];
        if (Math.hypot(dx,dy) > 10) dragged = true;
        if (dragged) seed.style.translate = dx+'px '+dy+'px';
      };
      seed.onpointercancel = () => { start = null; seed.style.translate = ''; };
      seed.onpointerup = event => {
        if (!start || !event.isPrimary) return;
        start = null;
        seed.style.translate = '';
        const b = bed.getBoundingClientRect();
        if (dragged && event.clientX>=b.left && event.clientX<=b.right && event.clientY>=b.top && event.clientY<=b.bottom)
          place((event.clientX-b.left)/b.width,(event.clientY-b.top)/b.height);
      };
      seed.onclick = event => { if (!dragged || !event.detail) place(.5,.55); };
      const hand = image('./art/valley/ui_hand.webp','garden-hand');
      bed.append(hand);
      shelf.append(seed);
    }
    pages.replaceChildren();
    if (page > 0) pages.append(nextPage('Previous flower bed',-1,() => { page--; draw(); }));
    if (page < lastPage) pages.append(nextPage('Next flower bed',1,() => { page++; draw(); }));
    if (!garden.length) {
      const firstSong = pictureButton('Play Happy Birthday to grow your first flower', SONGS.birthday.picture, 'garden-first-song');
      firstSong.onclick = () => {
        room.close();
        document.querySelector('#song-choices [data-song="birthday"]').click();
      };
      shelf.append(firstSong);
    }
  }
  function refreshDoor() {
    door.hidden = Boolean(currentSeason().season);
    if (!door.hidden) pastTrees();
    if (door.hidden && room.open) room.close();
    door.toggleAttribute('data-waiting', flowers().some(f => !Number.isInteger(f.spot)));
  }
  door.onclick = () => {
    const garden = growGold();
    const first = garden.findIndex(f => !Number.isInteger(f.spot));
    page = Math.floor(Math.max(0, first < 0 ? garden.length-1 : first)/bedSize);
    helper = garden[first]?.who || 'Mommy';
    cheering = false;
    draw();
    room.showModal();
  };
  document.addEventListener('piano:songend', event => { addFlower(event.detail); refreshDoor(); });
  document.addEventListener('piano:season', refreshDoor);
  document.addEventListener('piano:picker', refreshDoor);
  refreshDoor();
}
