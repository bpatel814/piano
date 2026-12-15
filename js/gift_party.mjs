import { FAMILY } from '../song.mjs?v=48a8dc7';
import { game } from './state.mjs?v=48a8dc7';
import { audioReady } from './audio.mjs?v=48a8dc7';
import { displayName, personImage, setPersonArt } from './people.mjs?v=48a8dc7';
import { giftSound } from './gift_sound.mjs?v=48a8dc7';
import { pulse } from './song_world.mjs?v=48a8dc7';

const recordKey = 'birthday-piano-x-jingle-gifts';
const seasonArt = name => './art/season/'+name+'.webp';
const treasures = {
  Mommy:'./art/season/ornament-heart.webp', Daddy:'./art/season/reindeer.webp',
  Grandpa:'./art/season/stocking.webp', Hiralba:'./art/season/star.webp', Ba:'./art/season/cookie.webp',
  Veer:'./art/valley/fox-new.webp', Ishan:'./art/valley/stories_rabbit.webp',
  Fia:'./art/season/ornament-gold.webp', 'Valley friend':'./art/season/ornament-blue.webp', Rayna:'./art/valley/plush_unicorn_kitty_idle.webp',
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
  const familyOrder = ['Mommy','Daddy','Grandpa','Hiralba','Ba','Veer','Ishan','Fia','Valley friend','Rayna'];
  let order = [], others = [];
  let opened = new Set(), wrapped = new Set(), lastOpen = false;
  // One touch gives a whole present: it lands wrapped, then pops open a moment later.
  const openTimers = new Map(), showerTimers = [];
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
  let swipe = null;
  const oneRow=matchMedia('(orientation:landscape) and (max-height:500px) and (min-width:700px)');
  for (const name of familyOrder) {
    const button=document.createElement('button'); button.className='gift-guest'; button.type='button';
    button.dataset.recipient=name;
    const person=personImage(name,'wave','gift-person'); button.append(person);
    const parcel=art(button,'gift-in-hands',seasonArt('gift-closed'));
    guests.set(name,{button,person,parcel});
    let pressed;
    button.onpointerdown=e=>{if(e.isPrimary){pressed={id:e.pointerId,x:e.clientX,y:e.clientY};swipe={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,press:pressed};}};
    button.onpointerup=e=>{
      if(pressed?.id===e.pointerId && !pressed.swiped && Math.hypot(e.clientX-pressed.x,e.clientY-pressed.y)<12)selectGuest(name);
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
    family.replaceChildren(...order.map(name=>guests.get(name).button));
    update();
  }
  function update() {
    const last = allOpen();
    sack.disabled = !last && !hasUndeliveredGift();
    // After two presents by hand, the sack offers the rest all at once.
    const everyone = !last && hasUndeliveredGift() && opened.size+wrapped.size>=2;
    sack.dataset.final=String(last); sack.dataset.carrying='false'; sack.dataset.everyone=String(everyone);
    sackArt.src=last ? seasonArt(lastOpen?'gift-open':'gift-closed') : seasonArt('sack');
    topGift.src=last ? (lastOpen ? treasures.Rayna : './art/season/star.webp') : seasonArt('gift-closed');
    sack.setAttribute('aria-label',last ? (lastOpen?'Hug your unicorn kitty':'Open Rayna’s last present') :
      everyone ? 'Give everyone their presents' : 'Give the next present from Santa’s sack');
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
      // Rayna's unicorn kitty sits on her open box, where she can hug it; it is not drawn a second time in her hands.
      parcel.hidden=name==='Rayna'||(!waiting&&!done); parcel.src=done?treasures[name]:seasonArt('gift-closed');
      if (!first && !done && !waiting && name!=='Rayna') first=button;
      if (!pending && waiting) pending=button;
    }
    // A slow painted hand points to the next useful touch; it never opens a gift.
    const target = pending || (everyone ? sack : nextWaiting() ? guests.get(nextWaiting()).button : sack);
    hand.hidden=last && lastOpen;
    target.append(hand);
  }
  function bounce(person) {
    pulse(person,[{transform:'none'},{transform:'translateY(-6%) rotate(-3deg)'},{transform:'none'}],520);
  }
  // The person the song was for comes first, then the family in their usual order.
  function nextWaiting() {
    const waiting = name => name!=='Rayna' && !opened.has(name) && !wrapped.has(name);
    return who!=='Rayna' && order.includes(who) && waiting(who) ? who : order.find(waiting);
  }
  function unwrap(name) {
    clearTimeout(openTimers.get(name)); openTimers.delete(name);
    if (!wrapped.has(name) || !scene.isConnected) return;
    wrapped.delete(name); opened.add(name); sound('unwrap'); bounce(guests.get(name).person);
    remember(); update();
  }
  function give(name) {
    if (name==='Rayna' || opened.has(name) || wrapped.has(name) || !order.includes(name)) return false;
    wrapped.add(name); sound('parcel'); bounce(guests.get(name).person);
    openTimers.set(name,setTimeout(()=>unwrap(name),620));
    remember(); update();
    return true;
  }
  function selectGuest(name) {
    if (wrapped.has(name)) unwrap(name);
    else if (!give(name)) bounce(guests.get(name).person);
  }
  // A finger dragged across the family gives a present to each person it crosses.
  function swipeOver(e) {
    if (swipe?.id!==e.pointerId) return;
    if (!swipe.moved && Math.hypot(e.clientX-swipe.x,e.clientY-swipe.y)<12) return;
    const under=(x,y)=>document.elementFromPoint(x,y)?.closest('.gift-guest')?.dataset.recipient;
    // The swipe includes the guest it started on.
    if (!swipe.moved && under(swipe.x,swipe.y)) give(under(swipe.x,swipe.y));
    swipe.moved=true; if (swipe.press) swipe.press.swiped=true;
    const name=under(e.clientX,e.clientY);
    if (name) give(name);
  }
  const endSwipe=e=>{if (swipe?.id===e.pointerId) swipe=null;};
  scene.addEventListener('pointerdown',e=>{
    if (e.isPrimary && swipe?.id!==e.pointerId && !e.target.closest('.gift-sack,.hearth-santa')) swipe={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  });
  scene.addEventListener('pointermove',swipeOver);
  scene.addEventListener('pointerup',endSwipe);
  scene.addEventListener('pointercancel',endSwipe);
  // When Rayna opens her own last present, the whole family thanks her in a gentle wave.
  let finaleTimers=[];
  function finale() {
    finaleTimers.forEach(clearTimeout); finaleTimers=[];
    sound('finale'); scene.dataset.finale='true';
    document.dispatchEvent(new CustomEvent('piano:partydone',{detail:{song:'jingle'}}));
    order.forEach((name,i)=>finaleTimers.push(setTimeout(()=>{
      const {person}=guests.get(name); setPersonArt(person,name,'clap'); bounce(person);
    },180*i)));
    finaleTimers.push(setTimeout(()=>{delete scene.dataset.finale; update();},180*order.length+1500));
  }
  function take() {
    if (allOpen()) {
      if (!lastOpen) {lastOpen=true; sound('unwrap'); remember(); update(); finale(); return;}
      bounce(topGift);
    } else if (sack.dataset.everyone==='true') {
      // The rest fly out in a ripple, each still opening to its own surprise.
      bounce(topGift);
      order.filter(name=>name!=='Rayna' && !opened.has(name) && !wrapped.has(name))
        .forEach((name,i)=>showerTimers.push(setTimeout(()=>{if (scene.isConnected) give(name);},170*i)));
    } else {
      bounce(topGift);
      const next=nextWaiting(); if (next) give(next);
    }
    update();
  }
  // The sack answers on finger-up, like the guests: a click is not guaranteed after a swipe across the screen.
  let contact;
  sack.onpointerdown=e=>{
    if (contact || sack.disabled) return;
    contact={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false,carry:!allOpen()};
    if (contact.carry) sack.setPointerCapture(e.pointerId);
  };
  sack.onpointermove=e=>{
    if (contact?.id!==e.pointerId || !contact.carry) return;
    contact.moved ||= Math.hypot(e.clientX-contact.x,e.clientY-contact.y)>9;
    if (!contact.moved) return;
    dragGift.hidden=false; dragGift.style.left=e.clientX+'px'; dragGift.style.top=e.clientY+'px';
    // Carrying a present over the family hands one to each person it passes.
    const over=document.elementFromPoint(e.clientX,e.clientY)?.closest('.gift-guest')?.dataset.recipient;
    if (over) give(over);
  };
  sack.onpointerup=e=>{
    if (contact?.id!==e.pointerId) return;
    const moved=contact.moved; contact=null; dragGift.hidden=true;
    if (!moved) { take(); return; }
    const name=document.elementFromPoint(e.clientX,e.clientY)?.closest('.gift-guest')?.dataset.recipient;
    if (name) give(name);
  };
  sack.onpointercancel=sack.onlostpointercapture=()=>{contact=null; dragGift.hidden=true;};
  sack.onclick=e=>{if (e.detail===0) take();};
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
    openTimers.forEach(clearTimeout); showerTimers.forEach(clearTimeout);
    clearTimeout(laughTimer);
    clearTimeout(clapTimer);
    finaleTimers.forEach(clearTimeout);
    oneRow.removeEventListener('change',update);
    guestSettings.removeEventListener('click',refreshGuests);
    scene.remove();
  };
}
