import { starChime } from './audio.mjs?v=bb9b349';
import { choices } from './picker.mjs?v=bb9b349';
import { game } from './state.mjs?v=bb9b349';
import { hotspot, image, particles, pulse, world } from './song_world.mjs?v=bb9b349';

const pitches = [523.25, 587.33, 659.25, 783.99, 880];
export const jingle = world('ride', el => {
  particles(el, 'snowfall', 'flake', 19);
  const team = document.createElement('div'); team.className = 'sleigh-team'; team.dataset.partyObstacle = ''; el.append(team);
  image(team, 'sleigh-back', 'sleigh');
  const who = document.querySelector('#who').value;
  image(team, 'sleigh-rider', choices.find(([name])=>name===who)[1], true);
  image(team, 'sleigh-front', 'sleigh');
  image(team, 'sleigh-harness', 'harness');
  image(team, 'puller', 'characters_unicorn_idle', true);
  const harness = document.createElement('div'); harness.className = 'bell-harness'; el.append(harness);
  function ring(button) {
    if (!button || !el.dataset.finished) return;
    starChime(pitches[Number(button.dataset.bell)]);
    pulse(button.firstChild, [{rotate:'0deg'},{rotate:'18deg'},{rotate:'-11deg'},{rotate:'0deg'}], 460);
  }
  for (const [i] of pitches.entries()) {
    const bell = hotspot(harness, 'bell', 'Ring bell '+(i+1), e=>{if(e.detail===0) ring(bell);});
    bell.dataset.bell = i;
  }
  let visited = null, last;
  function contact(x,y) {
    const button = document.elementFromPoint(x,y)?.closest('.bell-target');
    if (button && !visited.has(button)) { visited.add(button); ring(button); }
  }
  harness.addEventListener('pointerdown', e => {
    visited = new Set(); last = [e.clientX,e.clientY]; harness.setPointerCapture(e.pointerId); contact(...last);
  });
  harness.addEventListener('pointermove', e => {
    if (!visited) return;
    const dx = e.clientX-last[0], dy=e.clientY-last[1], steps=Math.max(1,Math.ceil(Math.hypot(dx,dy)/20));
    for(let i=1;i<=steps;i++) contact(last[0]+dx*i/steps,last[1]+dy*i/steps);
    last=[e.clientX,e.clientY];
  });
  harness.addEventListener('lostpointercapture',()=>{visited=null;});
  let flurryTimer;
  function flurry() {
    el.classList.add('flurry'); clearTimeout(flurryTimer); flurryTimer=setTimeout(()=>el.classList.remove('flurry'),3200);
  }
  const snow = hotspot(el, 'flurry', 'Shake snow from the sky', e => { if (e.detail === 0) flurry(); }, 'flake');
  snow.addEventListener('pointerdown', flurry);
  function skyTouch(e) {
    if(!el.dataset.finished || game.free || document.querySelector('#settings').open || e.target.closest('button, a')) return;
    if(e.clientY<document.querySelector('#stage').getBoundingClientRect().bottom) flurry();
  }
  document.addEventListener('pointerdown',skyTouch);
  return {
    draw(state) { el.style.setProperty('--travel', state.complete ? 1 : state.phrase/5); },
    cleanup() { clearTimeout(flurryTimer); document.removeEventListener('pointerdown',skyTouch); },
  };
});

