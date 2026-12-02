import {displayName,personArt} from './people.mjs?v=7486211';
import {sound} from './audio.mjs?v=7486211';
import {earnShopVisit,ingredients,nextOrder,serveOrder,shopOpen,shopRecord} from './shop_orders.mjs?v=7486211';

const art=name=>'./art/shop/'+name+'.webp';
const pets={Chellar:'stories_black-cat',Bear:'plush_bear_idle','Unicorn Kitty':'plush_unicorn_kitty_idle'};
const reactions={Daddy:'daddy-nose',Ba:'ba-shares',Hiralba:'hiralba-refill'};
const tasting={Daddy:'daddy-taste',Ba:'ba-taste',Hiralba:'hiralba-taste',Chellar:'chellar-taste'};
function img(src) {
  const e=new Image();e.src=src;e.alt='';e.draggable=false;return e;
}
function button(label,cls,action) {
  const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',label);b.onclick=action;return b;
}
function customer(who,happy,tastes=false) {
  if(tastes&&tasting[who])return img(art(tasting[who]));
  if(happy&&who==='Chellar')return img(art(tasting.Chellar));
  if(happy&&reactions[who])return img(art(reactions[who]));
  if(pets[who])return img('./art/valley/'+pets[who]+'.webp');
  return img(personArt(who,happy?'cheer':'wave',''));
}
function dessert(recipe,onCounter=false) {
  const plate=document.createElement('div');plate.className='shop-dessert';
  const parts=[recipe.base,...recipe.scoops,recipe.topping].filter(Boolean);
  for(const [index,part] of parts.entries()){
    const item=img(art(part));item.className=index===0?'dessert-base':part===recipe.topping?'dessert-topping':'dessert-scoop';
    if(index===0&&part==='cone'&&onCounter){
      const stand=document.createElement('span');stand.className='dessert-base stand-base';
      item.className='cone-paper';stand.append(item);plate.append(stand);
    }else plate.append(item);
  }
  return plate;
}
const door=button('Visit your ice cream shop','shop-door',openShop);
door.append(img(art('cart')));door.hidden=true;
const room=document.createElement('dialog');room.id='ice-cream-shop';room.setAttribute('aria-label','Rayna’s ice cream shop');
document.body.append(door,room);
let ticket, made, phase, exact, licks, visitNumber=-1, handed=false;
function startTicket() {
  const record=shopRecord();visitNumber=record.served;ticket=nextOrder(record);
  made={base:null,scoops:[],topping:null};phase='bases';licks=0;handed=false;exact=false;
}
function openShop() {
  if(!shopOpen(shopRecord()))return;
  if(!ticket||(!handed&&visitNumber!==shopRecord().served))startTicket();
  if(!room.open)room.showModal();
  paint();
}
function refreshDoor() {door.hidden=!shopOpen(shopRecord());}
document.addEventListener('piano:songend',()=>{earnShopVisit();refreshDoor();});
document.addEventListener('piano:picker',refreshDoor);
document.addEventListener('visibilitychange',refreshDoor);
document.addEventListener('piano:reset',()=>{ticket=null;refreshDoor();});
refreshDoor();
function choose(value) {
  if(phase==='bases'){made.base=value;phase='flavours';sound('G4',false,true);}
  else if(phase==='flavours'){made.scoops.push(value);if(made.scoops.length>=ticket.scoops.length)phase='toppings';sound('B4',false,true);}
  else if(phase==='toppings'){made.topping=value;phase='serve';sound('D5',false,true);}
  paint();
}
function taste() {
  if(phase==='serve'){
    const outcome=serveOrder(ticket,made);handed=true;exact=outcome.exact;phase='taste';licks=0;
    sound(exact?'G5':'E5',false,true);
  } else if(phase==='taste'){
    licks++;sound(licks===1?'D5':'G4',false,true);
    if(licks>=made.scoops.length+1)phase='next';
  } else return;
  paint();
}
function drag(control,accept,onDrop) {
  let start=null;
  control.addEventListener('pointerdown',e=>{
    if(start||e.button!==0)return;
    start={id:e.pointerId,x:e.clientX,y:e.clientY};control.setPointerCapture(e.pointerId);
  });
  control.addEventListener('pointermove',e=>{
    if(start?.id!==e.pointerId)return;
    control.style.translate=(e.clientX-start.x)+'px '+(e.clientY-start.y)+'px';
  });
  control.addEventListener('pointercancel',()=>{start=null;control.style.translate='';});
  control.addEventListener('pointerup',e=>{
    if(start?.id!==e.pointerId)return;
    const moved=Math.hypot(e.clientX-start.x,e.clientY-start.y)>12;
    start=null;control.style.translate='';
    if(!moved)return;
    control.addEventListener('click',evt=>evt.stopImmediatePropagation(),{once:true,capture:true});
    const box=accept().getBoundingClientRect();
    if(e.clientX>=box.left-12&&e.clientX<=box.right+12&&e.clientY>=box.top-12&&e.clientY<=box.bottom+12)onDrop();
  });
}
function paint() {
  room.dataset.phase=phase;
  const close=button('Back to your family','shop-close',()=>room.close());
  close.append(img('./art/valley/ui_home.webp'));
  const actor=button((handed?'Another taste for ':'Serve ')+displayName(ticket.who),'shop-customer',taste);
  actor.dataset.customer=ticket.who;actor.dataset.happy=String(handed);
  actor.append(customer(ticket.who,handed,phase==='taste'));
  const bubble=document.createElement('div');bubble.className='shop-order';bubble.setAttribute('role','img');
  bubble.setAttribute('aria-label',displayName(ticket.who)+' wants '+[ticket.base,...ticket.scoops,ticket.topping].join(', '));
  bubble.append(dessert(ticket));
  const build=button(phase==='serve'?'Hand over your ice cream':handed?'Give another taste':'Your ice cream','shop-building',taste);
  const showing={...made,scoops:made.scoops.slice(0,Math.max(0,made.scoops.length-licks)),topping:licks?null:made.topping};
  if(phase==='bases'){
    const scoop=img(art('scoop'));scoop.className='shop-utensil';build.append(scoop);
  } else if(phase!=='next')build.append(dessert(showing,true));
  if(phase==='serve'){
    const hand=img('./art/valley/ui_hand.webp');hand.className='shop-hand';build.append(hand);
  }
  if(phase==='serve')drag(build,()=>actor,taste);
  const tray=document.createElement('div');tray.className='shop-options';
  if(['bases','flavours','toppings'].includes(phase)){
    for(const part of ingredients(shopRecord())[phase]){
      const b=button('Choose '+part,'shop-option',()=>choose(part));
      b.dataset.item=part;b.append(img(art(part)));drag(b,()=>build,()=>choose(part));tray.append(b);
    }
  }
  if(phase==='next'){
    const upcoming=nextOrder(shopRecord());
    const next=button('Next customer, '+displayName(upcoming.who),'shop-next',()=>{startTicket();paint();});
    next.append(customer(upcoming.who,false));tray.append(next);
  }
  room.replaceChildren(close,actor,build,tray);
  if(!handed)room.append(bubble);
  if(handed)room.dataset.match=exact?'exact':'creative';else delete room.dataset.match;
}
