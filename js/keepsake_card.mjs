import { displayName, readCard } from './keepsake_carddata.mjs?v=f1c14a2';
import { concertScene, image, pictureButton } from './keepsake_scene.mjs?v=f1c14a2';
import { replay } from './keepsake_voice.mjs?v=f1c14a2';

const card = document.querySelector('#concert-card');
let stop;
function draw() {
  stop?.();
  stop = null;
  card.replaceChildren();
  const item = readCard(location.hash);
  if (!item) {
    const empty = image('./art/keepsake/open.webp','ks-missing');
    const back = document.createElement('a');
    back.href = './';
    back.textContent = 'Go to the piano';
    card.append(empty,back);
    return;
  }
  const title = document.createElement('h1');
  title.textContent = 'For ' + displayName(item.who) + ', from Rayna';
  const { stage, sing } = concertScene(item);
  const play = pictureButton('Play concert','./art/valley/music-note.png','ks-play');
  function reset() {
    stop?.();
    stop = null;
    stage.classList.remove('ks-playing');
    play.hidden = false;
    play.setAttribute('aria-label','Hear it again');
    play.firstChild.src = './art/valley/play-again.webp';
  }
  play.onclick = () => {
    play.hidden = true;
    stage.classList.add('ks-playing');
    stop = replay(item.notes,sing,() => {
      reset();
      const guest = stage.querySelector('.ks-person');
      guest.animate([{transform:'rotate(-4deg)'},{transform:'translateY(-7%) rotate(4deg)'},{transform:'none'}],
        {duration:700,easing:'ease-in-out'});
    });
  };
  stage.onclick = () => { if (stop) reset(); };
  card.append(title,stage,play);
}
document.addEventListener('visibilitychange', () => { if (document.hidden && stop) draw(); });
window.addEventListener('hashchange',draw);
window.addEventListener('pagehide',() => stop?.());
draw();
