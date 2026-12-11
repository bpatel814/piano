import { sound } from './audio.mjs?v=40b2fc9';
import { familyCheer, guestHop, layoutFamily } from './family.mjs?v=40b2fc9';
import { stillMotion } from './party_dance.mjs?v=40b2fc9';
import { react } from './family_reactions.mjs?v=40b2fc9';

const sprite = name => './art/party/' + name + '.webp';
const actors = () => [document.querySelector('#birthday-guest'), ...document.querySelectorAll('#family-scene .fam')];
const center = r => ({x:r.left+r.width/2,y:r.top+r.height/2});
const pause = ms => new Promise(done=>setTimeout(done,ms));

// Everyone who has had cake keeps a little plate beside them, so she can see who is still waiting.
const kept=new Map();
let keeper=null;
function placeKept(person,mark) {
  const r=person.getBoundingClientRect();
  if (!r.width) { mark.hidden=true; return; }
  mark.hidden=false;
  const size=Math.max(20,Math.min(44,r.height*.2));
  mark.style.width=mark.style.height=size+'px';
  move(mark,{x:r.left+r.width*.8,y:r.bottom-size*.45});
}
const placeAllKept=()=>kept.forEach((mark,person)=>placeKept(person,mark));
function keepPlate(person) {
  if (kept.has(person)) return;
  const mark=new Image();
  mark.src=sprite('crumbs');mark.className='serving-kept';mark.alt='';mark.draggable=false;
  document.body.append(mark);kept.set(person,mark);placeKept(person,mark);
  if (!keeper) {
    // The family re-arranges itself (rotation, a guest stepping out); the plates follow.
    keeper=new MutationObserver(placeAllKept);
    keeper.observe(document.querySelector('#family-scene'),{attributes:true,attributeFilter:['style'],subtree:true});
    keeper.observe(document.querySelector('#birthday-guest'),{attributes:true,attributeFilter:['style']});
    window.addEventListener('resize',placeAllKept);
  }
}
let endStrokes=null;

export function clearPlates() {
  endStrokes?.();endStrokes=null;
  keeper?.disconnect();keeper=null;window.removeEventListener('resize',placeAllKept);
  kept.forEach(mark=>mark.remove());kept.clear();
  document.querySelector('#party-plates')?.remove();
  document.querySelectorAll('.serving-float,.serving-heart').forEach(el=>el.remove());
  delete document.querySelector('#birthday-guest').dataset.fed;
  delete document.body.dataset.serving;
}

function recipient(point, drag) {
  const options=actors().filter(el=>!el.dataset.fed).map(el=>{
    const r=el.getBoundingClientRect(), c=center(r);
    return {el,dist:Math.hypot(point.x-c.x,point.y-c.y),
      inside:point.x>=r.left-3 && point.x<=r.right+3 && point.y>=r.top-3 && point.y<=r.bottom+3};
  });
  return options.filter(o=>!drag||o.inside).sort((a,b)=>a.dist-b.dist)[0]?.el;
}

function floating(src, r) {
  const im=new Image();
  im.src=src;
  im.className='serving-float';
  im.alt='';
  im.style.width=r.width+'px';
  im.style.height=r.height+'px';
  move(im,center(r));
  document.body.append(im);
  return im;
}
function move(im,p) {
  im.style.left=p.x+'px';
  im.style.top=p.y+'px';
}

async function feed(table,button,im,person) {
  // Reserve both immediately so two fingers can never feed the same guest.
  person.dataset.fed='eating';
  button.disabled=true;
  button.dataset.served='true';
  button.querySelector('img').src=sprite('crumbs');
  const r=person.getBoundingClientRect();
  const small=stillMotion();
  im.style.transition=small?'none':'left 320ms ease-in-out, top 320ms ease-in-out';
  move(im,{x:r.left+r.width*.52,y:r.top+r.height*.56});
  await pause(small?60:330);
  if (!table.isConnected) return;
  const portrait = person.matches('img') ? person : person.querySelector('#birthday-guest-art');
  const canLaugh = document.body.dataset.season === 'xmas' || ['Grandpa','Rayna'].includes(portrait.dataset.personId);
  const happy = canLaugh ? 'laugh' : 'proud';
  // The bite drawing already has the slice in the guest's hand.
  im.remove();
  react(portrait,small?['bite']:['bite',happy],710,800);
  await pause(540);
  if (!table.isConnected) return;
  person.dataset.fed='yes';
  keepPlate(person);
  const heart=new Image();
  heart.src=sprite('heart');
  heart.className='serving-heart';
  heart.alt='';
  move(heart,{x:r.left+r.width*.65,y:r.top+r.height*.2});
  document.body.append(heart);
  if (!small) person.animate([{transform:'none'},{transform:'rotate(-4deg) scale(1.04,.98)'},{transform:'rotate(4deg)'},{transform:'translateY(-8%)'},{transform:'none'}],{duration:720});
  sound('E5',false,true);
  setTimeout(()=>heart.remove(),1100);
  if (actors().every(el=>el.dataset.fed==='yes') && !table.dataset.shared) {
    table.dataset.shared='yes';
    document.dispatchEvent(new CustomEvent('piano:partydone',{detail:{song:'birthday'}}));
    // The child may start a new party during the cheer. Clear only this table.
    // The cake is eaten: it stays away, and Play again is the thing left to touch.
    setTimeout(()=>{
      if (!table.isConnected) return;
      table.remove();
      document.body.dataset.serving='done';
    },1800);
    await pause(680);
    if (table.isConnected) { familyCheer();guestHop(true); }
  }
}

function setPlace(table) {
  const button=document.createElement('button');
  button.type='button';
  button.setAttribute('aria-label','Share a slice');
  const art=new Image();
  art.src=sprite('slice');
  art.alt='';
  art.draggable=false;
  button.append(art);
  table.append(button);
  let hold=null;

  button.onpointerdown=e=>{
    if (button.disabled||hold) return;
    e.preventDefault();
    button.dataset.held='yes';
    button.setPointerCapture(e.pointerId);
    hold={id:e.pointerId,x:e.clientX,y:e.clientY,drag:false,im:floating(art.src,art.getBoundingClientRect())};
    art.style.opacity='0';
  };
  button.onpointermove=e=>{
    if (hold?.id!==e.pointerId) return;
    const point={x:e.clientX,y:e.clientY};
    if (Math.hypot(point.x-hold.x,point.y-hold.y)>9) hold.drag=true;
    if (hold.drag) move(hold.im,point);
  };
  function release(e,cancel) {
    if (hold?.id!==e.pointerId) return;
    const {im,drag}=hold;
    hold=null;
    delete button.dataset.held;
    if (button.hasPointerCapture(e.pointerId)) button.releasePointerCapture(e.pointerId);
    const point={x:e.clientX,y:e.clientY};
    const person=!cancel && recipient(point,drag);
    if (person) {
      art.style.opacity='';
      void feed(table,button,im,person);
      serveRest(table,person);
    } else {
      button.disabled=true;
      im.style.transition=stillMotion()?'none':'left 250ms ease-out, top 250ms ease-out';
      move(im,center(button.getBoundingClientRect()));
      setTimeout(()=>{im.remove();art.style.opacity='';button.disabled=false;},260);
    }
  }
  button.onpointerup=e=>release(e,false);
  button.onpointercancel=button.onlostpointercapture=e=>release(e,true);
  button.onclick=e=>{
    if (e.detail!==0||button.disabled) return;
    const person=recipient(center(button.getBoundingClientRect()),false);
    if (person) {
      void feed(table,button,floating(art.src,art.getBoundingClientRect()),person);
      serveRest(table,person);
    }
  };
}

// Tap a guest, or drag a finger across the family: each person touched gets the next slice from the table.
// Balk, Dec 7: "it's cool to tap it one by one too but maybe a swipe feature ... so that it can also be done fast".
function serveTo(table,person) {
  if (!person || person.dataset.fed || !table.isConnected) return false;
  const button=Array.from(table.querySelectorAll('button:not(:disabled)')).find(b=>!b.dataset.held);
  if (!button) return false;
  const art=button.querySelector('img');
  void feed(table,button,floating(art.src,art.getBoundingClientRect()),person);
  return true;
}
// Her first slice serves everyone: the rest go out by themselves, nearest first, the way the Jingle sack sends the
// rest of the presents. Balk, Dec 10: "there's just too much activity and time being spent after she plays it".
function serveRest(table,first) {
  if (table.dataset.everyone) return;
  table.dataset.everyone='yes';
  const from=center(first.getBoundingClientRect());
  actors().filter(el=>!el.dataset.fed)
    .map(el=>{const c=center(el.getBoundingClientRect());return {el,d:Math.hypot(c.x-from.x,c.y-from.y)};})
    .sort((a,b)=>a.d-b.d)
    .forEach(({el},k)=>setTimeout(()=>serveTo(table,el),170*(k+1)));
}
function serveHere(table,person) {
  if (serveTo(table,person)) serveRest(table,person);
}
function watchStrokes(table) {
  let stroke=null;
  // The tap that put out the last candle made this table and is still on its way through the page: it must not
  // also serve a slice (it used to feed whoever stood nearest the last candle).
  const birth=window.event;
  const waiting=point=>recipient(point,true);
  const down=e=>{
    if (e===birth || stroke || e.button>0 || !table.isConnected || document.querySelector('#settings')?.open) return;
    if (e.target.closest?.('#party-plates,#child-again,#child-pick,.topbar,#settings,#keyboard-window,#fullscreen')) return;
    stroke={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
  };
  const moveOver=e=>{
    if (stroke?.id!==e.pointerId) return;
    const point={x:e.clientX,y:e.clientY};
    if (!stroke.moved && Math.hypot(point.x-stroke.x,point.y-stroke.y)<12) return;
    // The swipe includes the guest it started on.
    if (!stroke.moved) serveHere(table,waiting({x:stroke.x,y:stroke.y}));
    stroke.moved=true;
    serveHere(table,waiting(point));
  };
  const up=e=>{
    if (stroke?.id!==e.pointerId) return;
    const tapped=!stroke.moved;
    stroke=null;
    if (tapped) serveHere(table,waiting({x:e.clientX,y:e.clientY}));
  };
  const cancel=e=>{if (stroke?.id===e.pointerId) stroke=null;};
  document.addEventListener('pointerdown',down);
  document.addEventListener('pointermove',moveOver);
  document.addEventListener('pointerup',up);
  document.addEventListener('pointercancel',cancel);
  return ()=>{
    document.removeEventListener('pointerdown',down);
    document.removeEventListener('pointermove',moveOver);
    document.removeEventListener('pointerup',up);
    document.removeEventListener('pointercancel',cancel);
  };
}

export function setTable() {
  clearPlates();
  const table=document.createElement('div');
  table.id='party-plates';
  table.dataset.partyObstacle='';
  // Pointer handlers own serving. Keep the browser's native drag gesture from
  // suppressing the child's next ordinary button tap when the slice is released.
  table.addEventListener('touchstart', event => event.preventDefault(), {passive:false});
  document.body.dataset.serving='cake';
  document.body.append(table);
  const guests=actors();
  table.style.setProperty('--places',guests.length === 9 ? 3 : Math.min(4,guests.length));
  guests.forEach(()=>setPlace(table));
  endStrokes=watchStrokes(table);
  layoutFamily();
}
