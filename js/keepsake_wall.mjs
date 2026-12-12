import { SONGS } from '../song.mjs?v=557fa72';
import { pastTrees } from './garden_store.mjs?v=557fa72';
import { treeFrame } from './garden.mjs?v=557fa72';
import { readConcerts } from './keepsake_store.mjs?v=557fa72';
import { displayName } from './people.mjs?v=557fa72';
import { concertScene, image, pictureButton, picturePerson, pictureSong } from './keepsake_scene.mjs?v=557fa72';
import { replay } from './keepsake_voice.mjs?v=557fa72';
import { roomDoor, setWayTo } from './way_back.mjs?v=557fa72';
export function initWall(settings) {
  const open = pictureButton('Concert wall', './art/keepsake/open.webp', 'ks-open');
  const wall = document.createElement('dialog');
  wall.className = 'ks-wall';
  wall.setAttribute('aria-label', 'Concert wall');
  // The Valley's doorway (js/way_back.mjs): the song hill through it on the wall, the wall itself during a concert.
  const back = roomDoor(pictureButton('Back to the family', './art/valley/ui_home.webp', 'ks-back'), 'hill');
  const row = document.createElement('div');
  row.className = 'ks-frames';
  wall.append(back, row);
  document.body.append(open, wall);
  let stop;
  // An empty wall is a dead frame: show the door once there is a concert or a past tree to hang on it.
  const syncOpen = () => { open.hidden = !readConcerts().length && !pastTrees().length; };
  syncOpen();
  for (const event of ['picker', 'concertkept']) document.addEventListener('piano:' + event, syncOpen);
  function leaveConcert() {
    stop?.();
    stop = null;
    wall.querySelector('.ks-stage')?.remove();
    row.hidden = false;
    back.setAttribute('aria-label', 'Back to the family');
    setWayTo(back, 'hill');
  }
  wall.addEventListener('close', leaveConcert);
  document.addEventListener('visibilitychange', () => { if (document.hidden && stop) leaveConcert(); });
  // During a replay the house stays in its corner and goes back to the frames; on the wall it goes back to the family.
  back.onclick = () => { if (wall.querySelector('.ks-stage')) leaveConcert(); else wall.close(); };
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
        back.setAttribute('aria-label', 'Back to the concert wall');
        setWayTo(back, 'wall');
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
