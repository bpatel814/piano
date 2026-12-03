import { SONGS } from '../song.mjs?v=ff56413';
import { readConcerts } from './keepsake_store.mjs?v=ff56413';
import { displayName } from './people.mjs?v=ff56413';
import { concertScene, image, pictureButton, picturePerson, pictureSong } from './keepsake_scene.mjs?v=ff56413';
import { replay } from './keepsake_voice.mjs?v=ff56413';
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
      button.setAttribute('aria-label', (SONGS[item.song]?.title || 'Concert') + ' for ' + displayName(item.who));
      button.append(picturePerson(item.who), pictureSong(item.song));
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
    if (!concerts.length) {
      const empty = image('./art/keepsake/open.webp', 'ks-empty');
      row.append(empty);
    }
    wall.showModal();
    row.scrollLeft = 0;
  };
}
