import { FAMILY } from '../song.mjs?v=c4a4d08';
import { game } from './state.mjs?v=c4a4d08';
import { audioReady } from './audio.mjs?v=c4a4d08';
import { displayName, personImage, setPersonArt } from './people.mjs?v=c4a4d08';
import { giftSound } from './gift_sound.mjs?v=c4a4d08';
import { pulse } from './song_world.mjs?v=c4a4d08';

const recordKey = 'birthday-piano-x-jingle-gifts';
const seasonArt = name => './art/season/'+name+'.webp';
const treasures = {
  Mommy:'./art/season/ornament-heart.webp', Daddy:'./art/season/reindeer.webp',
  Grandpa:'./art/season/stocking.webp', Hiralba:'./art/season/star.webp', Ba:'./art/season/cookie.webp',
  Veer:'./art/valley/fox-new.webp', Ishan:'./art/valley/stories_rabbit.webp',
  'Valley friend':'./art/season/ornament-blue.webp', Rayna:'./art/valley/plush_unicorn_kitty_idle.webp',
};

function art(parent, name, src) {
  const img = new Image(); img.alt=''; img.draggable=false;
  img.className=name; img.src=src; parent.append(img);
  return img;
}

export function clearGiftRecord() {
  try { sessionStorage.removeItem(recordKey); } catch {}
}

function sound(kind) {
  if (!game.muted && audioReady()) giftSound(game.audio,game.master,kind);
}

export function giftParty(world, who, clapping) {
  const familyOrder = ['Mommy','Daddy','Grandpa','Hiralba','Ba','Veer','Ishan','Valley friend','Rayna'];
  let order = [], others = [];
  let opened = new Set(), wrapped = new Set(), carrying = false, lastOpen = false;
  try {
    const record = JSON.parse(sessionStorage.getItem(recordKey));
    if (record?.who === who && Array.isArray(record.opened) && Array.isArray(record.wrapped)) {
      const validRecipient = name => name !== 'Rayna' && FAMILY.includes(name);
      opened = new Set(record.opened.filter(validRecipient));
      wrapped = new Set(record.wrapped.filter(name => validRecipient(name) && !opened.has(name)));
      lastOpen = record.lastOpen === true;
    }
  } catch {}
  function remember() {
    try { sessionStorage.setItem(recordKey, JSON.stringify({who, opened:[...opened], wrapped:[...wrapped], lastOpen})); } catch {}
  }

  const scene = document.createElement('div'); scene.className='gift-party'; world.append(scene);
  art(scene,'hearth-tree',seasonArt('tree-lit'));
  const santa = document.createElement('button'); santa.className='hearth-santa'; santa.type='button';
  santa.setAttribute('aria-label','Make Santa laugh'); scene.append(santa);
  const santaArt=art(santa,'',seasonArt('santa-wave'));
  let laughTimer, clapTimer;
  santa.onclick=() => {
    sound('laugh'); santaArt.src=seasonArt('santa-laugh');
    pulse(santaArt,[{transform:'none'},{transform:'rotate(-4deg) scale(1.03,.97)'},{transform:'none'}],480);
    clearTimeout(laughTimer); laughTimer=setTimeout(()=>santaArt.src=seasonArt('santa-wave'),930);
  };
  const family = document.createElement('div'); family.className='gift-family'; scene.append(family);
  const guests = new Map();
  const oneRow=matchMedia('(orientation:landscape) and (max-height:500px) and (min-width:700px)');
  for (const name of familyOrder) {
    const button=document.createElement('button'); button.className='gift-guest'; button.type='button';
    button.dataset.recipient=name;
    const person=personImage(name,'wave','gift-person'); button.append(person);
    const parcel=art(button,'gift-in-hands',seasonArt('gift-closed'));
    guests.set(name,{button,person,parcel});
    let pressed;
    button.onpointerdown=e=>{if(e.isPrimary)pressed={id:e.pointerId,x:e.clientX,y:e.clientY};};
    button.onpointerup=e=>{
      if(pressed?.id===e.pointerId && Math.hypot(e.clientX-pressed.x,e.clientY-pressed.y)<12)selectGuest(name);
      pressed=null;
    };
    button.onpointercancel=()=>{pressed=null;};
    button.onclick=e=>{if(e.detail===0)selectGuest(name);};
  }
  const sack=document.createElement('button'); sack.type='button'; sack.className='gift-sack'; scene.append(sack);
  const sackArt=art(sack,'sack-art',seasonArt('sack'));
  const topGift=art(sack,'sack-present',seasonArt('gift-closed'));
  const dragGift=art(scene,'gift-drag',seasonArt('gift-closed')); dragGift.hidden=true;
  const hand=art(scene,'gift-hand','./art/valley/ui_hand.webp');

  const allOpen = () => others.every(name => opened.has(name));
  const hasUndeliveredGift = () => others.some(name => !opened.has(name) && !wrapped.has(name));
  function refreshGuests() {
    order = familyOrder.filter(name => name === who || !game.away.includes(name));
    others = order.filter(name => name !== 'Rayna');
    if (!hasUndeliveredGift()) carrying=false;
    family.replaceChildren(...order.map(name=>guests.get(name).button));
    update();
  }
  function update() {
    const last = allOpen();
    sack.disabled = !last && !hasUndeliveredGift();
    sack.dataset.final=String(last); sack.dataset.carrying=String(carrying);
    sackArt.src=last ? seasonArt(lastOpen?'gift-open':'gift-closed') : seasonArt('sack');
    topGift.src=last ? (lastOpen ? treasures.Rayna : './art/season/star.webp') : seasonArt('gift-closed');
    sack.setAttribute('aria-label',last ? (lastOpen?'Hug your unicorn kitty':'Open Rayna’s last present') : 'Take a present from Santa’s sack');
    let first, pending;
    for (const name of order) {
      const {button,person,parcel}=guests.get(name);
      const done=opened.has(name) || (name==='Rayna' && lastOpen);
      const waiting=wrapped.has(name);
      button.dataset.gift=done?'open':waiting?'wrapped':'waiting';
      button.setAttribute('aria-label', (waiting?'Open the present for ':done?'Celebrate with ':'Give a present to ')+displayName(name));
      const seated = !oneRow.matches && order.indexOf(name)<5 && !(last && lastOpen);
      setPersonArt(person,name,seated?'sit':done?'cheer':waiting?'gift':'wave');
      button.dataset.seated=String(seated);
      parcel.hidden=!waiting&&!done; parcel.src=done?treasures[name]:seasonArt('gift-closed');
      if (!first && !done && !waiting && name!=='Rayna') first=button;
      if (!pending && waiting) pending=button;
    }
    // A slow painted hand points to the next useful touch; it never opens a gift.
    const hostReady = who!=='Rayna' && !opened.has(who) && !wrapped.has(who);
    const target = (carrying && (hostReady ? guests.get(who)?.button : first)) || pending || sack;
    hand.hidden=last && lastOpen;
    target.append(hand);
  }
  function bounce(person) {
    pulse(person,[{transform:'none'},{transform:'translateY(-6%) rotate(-3deg)'},{transform:'none'}],520);
  }
  function selectGuest(name) {
    const {person}=guests.get(name);
    if (wrapped.has(name)) {
      wrapped.delete(name); opened.add(name); sound('unwrap'); bounce(person);
    } else if (name!=='Rayna' && !opened.has(name) && carrying) {
      wrapped.add(name); carrying=false; sound('parcel'); bounce(person);
    } else { bounce(person); return; }
    remember(); update();
  }
  // When Rayna opens her own last present, the whole family thanks her in a gentle wave.
  let finaleTimers=[];
  function finale() {
    finaleTimers.forEach(clearTimeout); finaleTimers=[];
    sound('finale'); scene.dataset.finale='true';
    order.forEach((name,i)=>finaleTimers.push(setTimeout(()=>{
      const {person}=guests.get(name); setPersonArt(person,name,'clap'); bounce(person);
    },180*i)));
    finaleTimers.push(setTimeout(()=>{delete scene.dataset.finale; update();},180*order.length+1500));
  }
  function take() {
    if (allOpen()) {
      if (!lastOpen) {lastOpen=true; sound('unwrap'); remember(); update(); finale(); return;}
      bounce(topGift);
    } else { carrying=true; bounce(topGift); }
    update();
  }
  let contact;
  sack.onpointerdown=e=>{
    blockClick=false;
    if (contact || sack.disabled || allOpen()) return;
    contact={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    sack.setPointerCapture(e.pointerId);
  };
  sack.onpointermove=e=>{
    if (contact?.id!==e.pointerId) return;
    contact.moved ||= Math.hypot(e.clientX-contact.x,e.clientY-contact.y)>9;
    if (!contact.moved) return;
    dragGift.hidden=false; dragGift.style.left=e.clientX+'px'; dragGift.style.top=e.clientY+'px';
  };
  let blockClick = false;
  sack.onpointerup=e=>{
    if (contact?.id!==e.pointerId) return;
    const moved=contact.moved; contact=null; dragGift.hidden=true;
    blockClick=moved;
    if (moved) {
      const name=document.elementFromPoint(e.clientX,e.clientY)?.closest('.gift-guest')?.dataset.recipient;
      if (name && name!=='Rayna' && !opened.has(name) && !wrapped.has(name)) { carrying=true; selectGuest(name); }
    }
  };
  sack.onpointercancel=sack.onlostpointercapture=()=>{contact=null; dragGift.hidden=true;};
  sack.onclick=e=>{if (!blockClick || e.detail===0) take(); blockClick=false;};
  const guestSettings=document.querySelector('#party-ticks');
  guestSettings.addEventListener('click',refreshGuests);
  refreshGuests();
  oneRow.addEventListener('change',update);
  if (clapping) {
    scene.dataset.clapping='true';
    for (const [name,{person}] of guests) setPersonArt(person,name,'clap');
    clapTimer=setTimeout(()=>{delete scene.dataset.clapping; update();},1550);
  }
  return () => {
    clearTimeout(laughTimer);
    clearTimeout(clapTimer);
    finaleTimers.forEach(clearTimeout);
    oneRow.removeEventListener('change',update);
    guestSettings.removeEventListener('click',refreshGuests);
    scene.remove();
  };
}
