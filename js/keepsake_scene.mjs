import { SONGS, KEYS } from '../song.mjs?v=23b85c3';
import { cardPeople } from './keepsake_carddata.mjs?v=23b85c3';
import { personArt } from './people.mjs?v=23b85c3';


export function image(src, className = '') {
  const img = document.createElement('img');
  img.src = src;
  img.alt = '';
  img.className = className;
  img.draggable = false;
  return img;
}

export function picturePerson(who) {
  const el = document.createElement('span');
  const index = cardPeople.indexOf(who);
  el.className = 'ks-person';
  if (index < 8 && who !== 'Veer') el.style.backgroundPosition = (index % 4 * 100 / 3) + '% ' + (Math.floor(index / 4) * 100) + '%';
  else el.style.background = 'url("' + personArt(who,who === 'Veer' ? 'birthday-cheer' : 'cheer') + '") center / contain no-repeat';
  return el;
}

export function pictureSong(song) {
  return image(SONGS[song]?.picture || SONGS.birthday.picture, 'ks-song');
}

export function pictureButton(label, src, cls) {
  const button = document.createElement('button');
  button.type = 'button';
  button.className = cls;
  button.setAttribute('aria-label', label);
  button.append(image(src));
  return button;
}


export function friendTile(i) {
  const el = document.createElement('span');
  el.className = 'ks-friend';
  el.dataset.note = KEYS[i];
  el.style.backgroundPosition = (i % 4 * 100 / 3) + '% ' + (Math.floor(i / 4) * 100) + '%';
  if (i >= 8) {
    const picture = ['fox-new', 'stories_rabbit', 'stories_bee'][i - 8];
    el.style.background = 'url("./art/valley/' + picture + '.webp") center / contain no-repeat';
  }
  return el;
}

export function concertScene(item) {
  const stage = document.createElement('div');
  stage.className = 'ks-stage';
  const people = document.createElement('div');
  people.className = 'ks-duet';
  people.append(picturePerson(item.who), pictureSong(item.song));
  const band = document.createElement('div');
  band.className = 'ks-band';
  band.append(...KEYS.map((_, i) => friendTile(i)));
  stage.append(people, band);
  let timer;
  function sing(key) {
    clearTimeout(timer);
    const el = band.querySelector('[data-note="' + key + '"]');
    band.querySelector('.singing')?.classList.remove('singing');
    el.classList.add('singing');
    timer = setTimeout(() => el.classList.remove('singing'), 250);
  }
  return { stage, sing };
}
