import { earnedPhrases } from './shine.mjs?v=8e79ccd';
import { FAMILY } from '../song.mjs?v=8e79ccd';
import { displayName, personImage, setPersonArt } from './people.mjs?v=8e79ccd';
import { game } from './state.mjs?v=8e79ccd';

const toys = [
  ['Bear','plush_bear_idle'], ['Unicorn Kitty','plush_unicorn_kitty_idle'], ['Chellar','stories_black-cat'],
];

function button(label, className, image) {
  const el = document.createElement('button');
  el.type = 'button';
  el.className = className;
  el.setAttribute('aria-label',label);
  if (image) {
    const img = new Image();
    img.alt = ''; img.draggable = false; img.src = image;
    el.append(img);
  }
  return el;
}

export function makeBedroom() {
  const who = document.querySelector('#who').value, name = displayName(who);
  const room = document.createElement('div');
  room.id = 'bedtime-room';
  room.dataset.who = who;
  const host = button('Say goodnight to '+name,'bedtime-host');
  const painted = personImage(who,'wave');
  painted.addEventListener('load',()=>{if(painted.dataset.personPose==='asleep' && painted.naturalHeight) room.style.setProperty('--sleep-ratio',painted.naturalWidth/painted.naturalHeight);});
  host.append(painted);
  const blanket = button('Pull the blanket over '+name,'tuck-blanket','./art/songs/blanket.webp');
  const lamp = button('Switch off the bedside lamp','bedtime-lamp');
  lamp.setAttribute('aria-pressed','false');
  const tray = document.createElement('div');
  tray.className = 'bedtime-toys';
  const buddy = new Image();
  buddy.src='./art/valley/plush_bear_idle.webp'; buddy.alt=''; buddy.className='bedtime-buddy'; buddy.hidden=true;
  const toyButtons = toys.map(([name,art]) => {
    const toy = button('Give '+name+' a cuddle','bedtime-toy','./art/valley/'+art+'.webp');
    toy.dataset.toy = name;
    tray.append(toy);
    return toy;
  });
  const guests = FAMILY.filter(person=>person!==who && !game.away.includes(person));
  const visitor = button('Goodnight visitor','bedtime-visitor');
  const visitorArt = personImage(guests[0] || who);
  visitorArt.alt = '';
  visitor.append(visitorArt);
  let visitorIndex = -1, choosingVisitors = false, visitTimer, settleTimer, noticeTimer, drag, finished = false;
  const listeners = new AbortController();
  function quietNotice(event) {
    if (event.detail.song!=='twinkle' || event.detail.who!==who || finished) return;
    event.detail.handled=true;
    room.dataset.heard='true';
    clearTimeout(noticeTimer);
    noticeTimer=setTimeout(()=>delete room.dataset.heard,event.type==='piano:lineowned'?2200:800);
  }
  for (const type of ['lineowned','biteowned','notefound','recovered'])
    document.addEventListener('piano:'+type,quietNotice,{signal:listeners.signal});
  function visit() {
    clearTimeout(visitTimer);
    if (!guests.length || room.dataset.dark === 'true') { visitor.hidden=true; return; }
    visitorIndex = (visitorIndex + 1) % guests.length;
    const person=guests[visitorIndex];
    visitor.hidden=false; visitor.dataset.who=person;
    visitor.setAttribute('aria-label',displayName(person)+' says goodnight');
    setPersonArt(visitorArt, person, 'wave');
    if (!matchMedia('(prefers-reduced-motion:reduce)').matches)
      visitorArt.animate([{opacity:0,translate:'-5% 0'},{opacity:1,translate:'0 0'}],{duration:700});
    if (!choosingVisitors && visitorIndex < guests.length-1) visitTimer=setTimeout(visit,4200);
  }
  visitor.onclick=()=>{ choosingVisitors=true; visit(); };
  function chooseToy(toy) {
    room.dataset.toy=toy.dataset.toy;
    buddy.src=toy.firstElementChild.src; buddy.hidden=false;
    for (const choice of toyButtons) choice.setAttribute('aria-pressed',String(choice===toy));
  }
  function tuck() {
    room.dataset.tucked='true';
    blanket.setAttribute('aria-pressed','true');
    blanket.setAttribute('aria-label','Blanket tucked around '+name);
  }
  function inBed(x,y) {
    const bounds=room.getBoundingClientRect();
    return x>bounds.left+bounds.width*.22 && x<bounds.left+bounds.width*.87 &&
      y>bounds.top+bounds.height*.30 && y<bounds.top+bounds.height*.80;
  }
  // A short press and a deliberate drag to the bed are both real child choices.
  function handleGrab(el, apply) {
    el.addEventListener('pointerdown',event=>{
      if (event.button!==0 || !event.isPrimary) return;
      drag={el,id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};
      el.setPointerCapture(event.pointerId);
    });
    el.addEventListener('pointermove',event=>{
      if (drag?.el!==el || drag.id!==event.pointerId) return;
      const dx=event.clientX-drag.x,dy=event.clientY-drag.y;
      if (Math.hypot(dx,dy)>9) drag.moved=true;
      if (drag.moved) {el.style.translate=dx+'px '+dy+'px';el.classList.add('held');}
    });
    el.addEventListener('pointerup',event=>{
      if (drag?.el!==el || drag.id!==event.pointerId) return;
      const accept=!drag.moved || inBed(event.clientX,event.clientY);
      drag=null;el.style.translate='';el.classList.remove('held');
      if (accept) apply();
    });
    el.addEventListener('lostpointercapture',()=>{
      if (drag?.el===el) {drag=null;el.style.translate='';el.classList.remove('held');}
    });
    el.onclick=event=>{if(event.detail===0)apply();};
  }
  handleGrab(blanket,tuck);
  toyButtons.forEach(toy=>handleGrab(toy,()=>chooseToy(toy)));
  lamp.onclick=()=>{
    const dark=room.dataset.dark!=='true';
    room.dataset.dark=String(dark);
    document.body.classList.toggle('lights-out',dark);
    lamp.setAttribute('aria-label',dark?'Switch on the bedside lamp':'Switch off the bedside lamp');
    lamp.setAttribute('aria-pressed',String(dark));
    if (dark) {clearTimeout(visitTimer);visitor.hidden=true;}
    else visit();
  };
  host.onclick=()=>{
    if (!finished) return;
    clearTimeout(settleTimer);
    room.dataset.stir='true';
    settleTimer=setTimeout(()=>delete room.dataset.stir,1000);
  };
  room.append(host,blanket,buddy,tray,lamp,visitor);
  document.querySelector('#stage').append(room);
  function line(n) {
    room.dataset.line=n;
    const pose=n===0?'wave':n<3?'yawn':n<5?'bed-sit':'asleep';
    room.dataset.pose=pose;
    setPersonArt(painted,who,pose);
  }
  const finish=()=>{
    if (finished) return;
    finished=true;
    room.dataset.ready='true';
    for (const el of [host,blanket,lamp,...toyButtons]) el.disabled=false;
    const stars=document.createElement('span');
    stars.className='blanket-stars';stars.setAttribute('aria-hidden','true');
    for (const i of earnedPhrases('twinkle')) {
      const star=new Image();star.src='./art/valley/star_hero.webp';star.alt='';star.dataset.line=i;
      stars.append(star);
    }
    blanket.append(stars);
    line(6); visit();
  };
  for (const el of [host,blanket,lamp,...toyButtons]) el.disabled=true;
  visitor.hidden=true;
  return {line,finish,remove() {listeners.abort();clearTimeout(noticeTimer);clearTimeout(visitTimer);clearTimeout(settleTimer);room.remove();document.body.classList.remove('lights-out');}};
}
