import { sound } from './audio.mjs?v=48a8dc7';

const calls = {
  Rayna:['G4','A4','C5'], Mommy:['C5','B4','G4'], Daddy:['G4','B4','D5'], Ba:['E5','D5','C5'],
  Grandpa:['C5','G4','A4'], Veer:['A4','C5','D5'], Ishan:['D5','B4','G4'], 'Valley friend':['C5','E5','G5'],
  Fia:['B4','D5','G5'],
  Hiralba:['E5','C5','A4'],
};

const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let waveTimer, releaseTimer, turn = 0;
let callTimers = [];

function stopPickerIdle(picker) {
  clearTimeout(waveTimer);
  clearTimeout(releaseTimer);
  picker.querySelector('.today-wave')?.classList.remove('today-wave');
}

function startPickerIdle(picker) {
  stopPickerIdle(picker);
  const wave = () => {
    if (!document.body.matches('.choosing:not(.selecting)')) return;
    const parcel=document.querySelector('#christmas-hill[data-invitation="box"], #christmas-hill[data-invitation="eve"]');
    if (!parcel && document.body.dataset.hillRest!=='true' && !reduced.matches && !document.hidden && !document.querySelector('#settings').open) {
      const visible = [...picker.children].filter(card => card.clientWidth);
      const card = visible[turn++ % visible.length];
      card?.classList.add('today-wave');
      releaseTimer = setTimeout(() => {
        card?.classList.remove('today-wave');
      }, 810);
    }
    waveTimer = setTimeout(wave, 2650);
  };
  waveTimer = setTimeout(wave, 1450);
}

function answerPerson(who) {
  callTimers.forEach(clearTimeout);
  const [first, ...rest] = calls[who];
  sound(first, false, true);
  callTimers = rest.map((note, i) => setTimeout(() => sound(note, false, true), (i + 1) * 105));
}

let traveler;

function cancelWalk() {
  traveler?.remove();
  traveler = null;
}

function paintedBounds(box, ratio) {
  const width = Math.min(box.width, box.height * ratio);
  const height = width / ratio;
  return { x: box.left + (box.width - width) / 2, y: box.bottom - height, width, height };
}

function walkToStage(sprite, departure) {
  cancelWalk();
  if (reduced.matches || !sprite.naturalWidth) return;
  const ratio = sprite.naturalWidth / sprite.naturalHeight;
  const start = paintedBounds(departure, ratio);
  const guest = document.querySelector('#birthday-guest-art');
  const destination = guest.clientWidth ? guest : document.querySelector('#stage-person');
  const end = paintedBounds(destination.getBoundingClientRect(), ratio);
  if (!start.width || !end.width) return;
  traveler = new Image();
  traveler.className = 'today-traveler';
  traveler.alt = '';
  traveler.src = sprite.currentSrc;
  Object.assign(traveler.style, {
    left:start.x + 'px', top:start.y + 'px', width:start.width + 'px', height:start.height + 'px',
  });
  document.body.append(traveler);
  const dx = end.x - start.x, dy = end.y - start.y, scale = end.width / start.width;
  const hop = Math.min(44, innerHeight * .05);
  traveler.animate([
    {transform:'none', offset:0},
    {transform:`translate(${dx*.08}px, ${dy*.08-hop}px) scale(${1+(scale-1)*.08}) rotate(-3deg)`, offset:.2},
    {transform:`translate(${dx*.7}px, ${dy*.7-hop*.55}px) scale(${1+(scale-1)*.7}) rotate(1deg)`, offset:.66},
    {transform:`translate(${dx}px, ${dy}px) scale(${scale})`, offset:1},
  ], {duration:600, easing:'ease-in-out', fill:'forwards'});
}

export { answerPerson, cancelWalk, startPickerIdle, stopPickerIdle, walkToStage };
