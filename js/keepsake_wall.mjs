import { SONGS } from '../song.mjs?v=feba61a';
import { pastTrees } from './garden_store.mjs?v=feba61a';
import { treeFrame } from './garden.mjs?v=feba61a';
import { readConcerts } from './keepsake_store.mjs?v=feba61a';
import { displayName } from './people.mjs?v=feba61a';
import { concertScene, image, pictureButton, picturePerson, pictureSong } from './keepsake_scene.mjs?v=feba61a';
import { replay } from './keepsake_voice.mjs?v=feba61a';
export function initWall(settings) {
  const open = pictureButton('Concert wall', './art/keepsake/open.webp', 'ks-open');
  const wall = document.createElement('dialog');
  wall.className = 'ks-wall';
  wall.setAttribute('aria-label', 'Concert wall');
  const back = pictureButton('Back to the family', './art/valley/ui_home.webp', 'ks-back');
  const row = document.createElement('div');
  row.className = 'ks-frames';
  wall.append(back, row);
  document.body.append(open, wall);
  let stop;
  function leaveConcert() {
    stop?.();
    stop = null;
    wall.querySelector('.ks-stage')?.remove();
    row.hidden = false;
    back.hidden = false;
  }
  wall.addEventListener('close', leaveConcert);
  document.addEventListener('visibilitychange', () => { if (document.hidden && stop) leaveConcert(); });
  back.onclick = () => wall.close();
  open.onclick = () => {
    const concerts = readConcerts();
    row.replaceChildren();
    for (const item of concerts) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'ks-frame';
      button.setAttribute('aria-label', (SONGS[item.song]?.title || 'Concert') +
        (item.family ? ' with the family' : ' for ' + displayName(item.who)));
      button.append(picturePerson(item.who), pictureSong(item.song));
      if (item.family) button.append(image('./art/keepsake/stand.webp','ks-family-stand'));
      button.onclick = () => {
        const { stage, sing } = concertScene(item);
        const from = button.getBoundingClientRect();
        stage.style.transformOrigin = (from.left + from.width/2) + 'px ' + (from.top + from.height/2) + 'px';
        row.hidden = true;
        back.hidden = true;
        wall.append(stage);
        stage.onclick = leaveConcert;
        stop = replay(item.notes, sing, leaveConcert, settings());
      };
      row.append(button);
    }
    row.append(...pastTrees().map(treeFrame));
    if (!row.childElementCount) {
      const empty = image('./art/keepsake/open.webp', 'ks-empty');
      row.append(empty);
    }
    wall.showModal();
    row.scrollLeft = 0;
  };
}
