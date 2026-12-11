import './keepsake_sticker.mjs?v=5f02658';
import { initWall } from './keepsake_wall.mjs?v=5f02658';
import { renderConcertBook } from './keepsake_book.mjs?v=5f02658';
import { keepConcert } from './keepsake_store.mjs?v=5f02658';
import { JAR_FULL, SONGS, validPerformance } from '../song.mjs?v=5f02658';
import { sfx, silencePiano, sound } from './audio.mjs?v=5f02658';
import { save } from './main.mjs?v=5f02658';
import { box, game, status } from './state.mjs?v=5f02658';

// Keep the old reward and its saved count available for a future return.
const showFireflyJar = false;

function burstJar() {
  const jar = document.querySelector('#firefly-jar');
  if (!jar || game.jarResetTimer || document.body.dataset.guestMood==='sleepy') return;
  jar.classList.add('jar-full');
  game.jarResetTimer = setTimeout(() => {
    game.jarResetTimer = 0;
    jar.classList.remove('jar-full');
    game.incentive = { ...game.incentive, fireflies: 0 };
    renderJar();
    save();
  }, 1200);
  if (!showFireflyJar) return;
  sfx('jarfull');
  const r = jar.getBoundingClientRect();
  for (let k = 0; k < 7; k++) {
    const f = document.createElement('span');
    f.className = 'flying-firefly';
    f.style.left = `${r.left + r.width * (0.25 + Math.random() * 0.5)}px`;
    f.style.top = `${r.top + r.height * 0.35}px`;
    const a = ((-150 + k * 20 + Math.random() * 12) * Math.PI) / 180,
      dist = 55 + Math.random() * 45;
    f.style.setProperty('--dx', `${Math.round(Math.cos(a) * dist)}px`);
    f.style.setProperty('--dy', `${Math.round(Math.sin(a) * dist - 20)}px`);
    document.body.append(f);
    setTimeout(() => f.remove(), 650);
  }
}

function renderJar() {
  const jar = document.querySelector('#firefly-jar'),
    lights = document.querySelector('#jar-lights');
  lights.replaceChildren();
  jar.hidden = !showFireflyJar;
  if (!showFireflyJar) return;
  for (let i = 0; i < Math.min(JAR_FULL, game.incentive.fireflies); i++) {
    const light = document.createElement('span');
    light.className = 'jar-light';
    light.style.left = `${30 + (i % 5) * 10}%`;
    light.style.top = `${60 - Math.floor(i / 5) * 8}%`;
    lights.append(light);
  }
}

function flyToJar(key) {
  if (!showFireflyJar || document.body.dataset.guestMood==='sleepy') return;
  const source = key?.getBoundingClientRect?.(),
    target = document.querySelector('#firefly-jar')?.getBoundingClientRect?.();
  if (!source || !target || !document.body?.append) return;
  const fly = document.createElement('span');
  fly.className = 'flying-firefly';
  const x = source.left + source.width / 2,
    y = source.top + source.height / 2;
  fly.style.left = `${x}px`;
  fly.style.top = `${y}px`;
  fly.style.setProperty('--dx', `${target.left + target.width / 2 - x}px`);
  fly.style.setProperty('--dy', `${target.top + target.height / 2 - y}px`);
  document.body.append(fly);
  setTimeout(() => fly.remove(), 550);
}

function playSongbook(stage) {
  const feedback = document.querySelector('#songbook-status');
  if (game.muted) {
    feedback.textContent = 'Sound is muted. Close settings and tap the speaker button to turn it back on.';
    return;
  }
  feedback.textContent = '';
  silencePiano();
  const notes = validPerformance(game.performances[stage]);
  if (!notes) {
    status.textContent = 'No performance saved for this stage yet.';
    return;
  }
  game.songbookPlaying = true;
  feedback.textContent = "Playing " + replayTitle(notes) + "...";
  let lastReplayGlowAt = -Infinity;
  notes.forEach((n) =>
    game.playback.push(
      setTimeout(() => {
        sound(n.key);
        const key = box.querySelector(`[data-note="${n.key}"]`),
          now = performance.now();
        if (key && now - lastReplayGlowAt >= 1000) {
          lastReplayGlowAt = now;
          key.classList.add('replay-note');
          clearTimeout(game.lightTimers.get(key));
          game.lightTimers.set(
            key,
            setTimeout(() => {
              key.classList.remove('replay-note');
              game.lightTimers.delete(key);
            }, 650),
          );
        }
      }, n.ms),
    ),
  );
  game.playback.push(
    setTimeout(() => {
      game.playback = [];
      feedback.textContent = 'Replay finished.';
    }, notes.at(-1).ms + 650),
  );
}

const stageLabels = ['', 'Magic', 'Follow', 'Friend', 'By heart', 'Together'];

const replayTunes = [
  ['Happy Birthday', SONGS.birthday.phrases.flat()],
  ['Twinkle', SONGS.twinkle.phrases.flat()],
];

function replayTitle(notes) {
  // Old saves store pitches and timing but not the song ID. Never guess from the current picker.
  const matches = replayTunes.filter(([, keys]) =>
    keys.length === notes.length && keys.every((key, i) => key === notes[i].key),
  );
  return matches.length === 1 ? matches[0][0] : 'saved notes';
}

// Display existing earned stages and replay only the note data already saved on this device.
function showStickers() {
  renderConcertBook();
  const again = document.querySelector('#child-again');
  const childSticker = document.querySelector('#child-earned-sticker');
  if (again && childSticker) {
    const stage = game.state.stage;
    const earned = game.state.complete && game.completedStages.includes(stage) && stageLabels[stage];
    childSticker.hidden = !earned;
    if (earned) {
      childSticker.dataset.stage = String(stage);
      again.setAttribute('aria-description', stageLabels[stage] + ' sticker earned');
    } else {
      delete childSticker.dataset.stage;
      again.removeAttribute('aria-description');
    }
  }
  document.querySelector('#next').hidden = !(
    game.state.stage < 5 && game.completedStages.includes(game.state.stage)
  );
  const book = document.querySelector('#stickers');
  document.querySelector('#songbook-empty').hidden = game.completedStages.length > 0;
  book.replaceChildren();
  game.completedStages.forEach((stage) => {
    const label = stageLabels[stage];
    if (!label) return;
    const notes = validPerformance(game.performances[stage]);
    const badge = document.createElement(notes ? 'button' : 'span');
    if (notes) {
      badge.type = 'button';
      badge.textContent = `Replay ${replayTitle(notes)} (${label})`;
      badge.onclick = () => playSongbook(stage);
    } else {
      badge.textContent = `${label} sticker`;
    }
    book.append(badge);
  });
}

export { burstJar, flyToJar, renderJar, showStickers };

document.addEventListener('piano:songend', keepConcert);

initWall(() => ({ muted: game.muted, volume: game.volume }));
document.addEventListener('piano:picker', renderConcertBook);
