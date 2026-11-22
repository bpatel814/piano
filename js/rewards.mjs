import { JAR_FULL, validPerformance } from '../song.mjs?v=4434272';
import { sfx, sound } from './audio.mjs?v=4434272';
import { save } from './main.mjs?v=4434272';
import { box, game, status } from './state.mjs?v=4434272';

function burstJar() {
  const jar = document.querySelector('#firefly-jar');
  if (!jar || game.jarResetTimer) return;
  jar.classList.add('jar-full');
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
  game.jarResetTimer = setTimeout(() => {
    game.jarResetTimer = 0;
    jar.classList.remove('jar-full');
    game.incentive = { ...game.incentive, fireflies: 0 };
    renderJar();
    save();
  }, 1200);
}

function renderJar() {
  const jar = document.querySelector('#firefly-jar'),
    lights = document.querySelector('#jar-lights');
  lights.replaceChildren();
  for (let i = 0; i < Math.min(JAR_FULL, game.incentive.fireflies); i++) {
    const light = document.createElement('span');
    light.className = 'jar-light';
    light.style.left = `${30 + (i % 5) * 10}%`;
    light.style.top = `${60 - Math.floor(i / 5) * 8}%`;
    lights.append(light);
  }
  jar.hidden = false;
}

function flyToJar(key) {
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
  game.playback.forEach(clearTimeout);
  game.playback = [];
  const notes = validPerformance(game.performances[stage]);
  if (!notes) {
    status.textContent = 'No performance saved for this stage yet.';
    return;
  }
  notes.forEach((n) =>
    game.playback.push(
      setTimeout(() => {
        sound(n.key);
        const key = box.querySelector(`[data-note="${n.key}"]`),
          now = performance.now();
        if (key && now - game.lastGlowAt >= 1000) {
          game.lastGlowAt = now;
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
}

// Standalone demo uses its own namespace; never reads or writes Valley save keys.
function showStickers() {
  const playable = game.completedStages.filter((stage) => validPerformance(game.performances[stage]));
  document.querySelector('#next').hidden = !(
    game.state.stage < 5 && game.completedStages.includes(game.state.stage)
  );
  const book = document.querySelector('#stickers');
  book.replaceChildren();
  playable.forEach((stage) => {
    let b = document.createElement('button');
    b.textContent = '♪';
    b.setAttribute('aria-label', `Stage ${stage}: replay your song`);
    b.onclick = () => playSongbook(stage);
    book.append(b);
  });
}

function initSongbook() {
  document.querySelector('#songbook').onclick = () => playSongbook(game.state.stage);
}

export { burstJar, flyToJar, initSongbook, renderJar, showStickers };
