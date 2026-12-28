import {branches,ornamentArt} from './tree_picture.mjs?v=5109452';
import {rememberTreePicture} from './garden_store.mjs?v=5109452';
import {initTreeConcert} from './tree_concert.mjs?v=5109452';
import {currentSeason} from './season.mjs?v=5109452';
import {displayName,personImage} from './people.mjs?v=5109452';
import {sound} from './audio.mjs?v=5109452';
import {roomDoor} from './way_back.mjs?v=5109452';
import {visitTreehouse, paired} from './visit.mjs?v=5109452';
import {firstFamily,readTree,changeTree,addSongGift,rememberBell,learnedBells,hangHere} from './xmas_tree.mjs?v=5109452';

const seasonArt = name => './art/season/'+name+'.webp';
const sceneArt = name => './art/xmas/'+name+'.webp';
function picture(src) {
  const img=new Image(); img.src=src; img.alt=''; img.draggable=false;
  return img;
}
function button(label,action,src,cls) {
  const b=document.createElement('button');
  b.type='button'; b.className=cls; b.setAttribute('aria-label',label);
  if(src)b.append(picture(src));
  b.onclick=action;
  return b;
}
function reply(note='E5') {sound(note,false,true);}

export function initChristmasHill() {
  const hill=document.createElement('div'); hill.id='christmas-hill';
  const room=document.createElement('dialog'); room.id='tree-room';
  room.setAttribute('aria-label','Decorate your Christmas tree');
  document.body.append(hill,room);
  const concert=initTreeConcert();
  let helper='Mommy', reacting=false, reactTimer;
  function react(who) {
    helper=who||'Mommy'; reacting=true; clearTimeout(reactTimer);
    const img=room.querySelector('.tree-helper');
    if(img) img.replaceWith(helperArt());
    const card=Array.from(document.querySelectorAll('#birthday-pictures button')).find(b=>b.dataset.who===helper);
    if(card){card.classList.add('today-wave');setTimeout(()=>card.classList.remove('today-wave'),750);}
    reactTimer=setTimeout(()=>{reacting=false; const el=room.querySelector('.tree-helper'); if(el) el.replaceWith(helperArt());},1050);
  }
  function helperArt(){return personImage(helper,reacting?'clap':'wave','tree-helper');}
  function putOrnament(e) {
    const r=e.currentTarget.getBoundingClientRect();
    const x=e.detail === 0 ? .48 : (e.clientX-r.left)/r.width;
    const y=e.detail === 0 ? .55 : (e.clientY-r.top)/r.height;
    place(x,y);
  }
  function place(x,y) {
    const pending=readTree().ornaments.find(o=>o.open&&!o.at);
    if(!pending) return;
    changeTree(data=>hangHere(data,x,y));reply('G5');react(pending.who);render();
  }
  function openRoom(gift=false) {
    if(!room.open)room.showModal();
    if(gift) openBox(); else render();
  }
  function openBox() {
    const data=changeTree(record=>{
      if(record.ornaments.some(o=>o.open&&!o.at))return;
      const next=record.ornaments.find(o=>!o.at);
      if(next) next.open=true;
    });
    helper=data.ornaments.find(o=>o.open&&!o.at)?.who||helper;
    reply('C5');render();
  }
  function handOrnament(source) {
    let down=null;
    source.onpointerdown=e=>{
      if(down || e.button!==0) return;
      down={x:e.clientX,y:e.clientY,id:e.pointerId};source.setPointerCapture(e.pointerId);
    };
    source.onpointermove=e=>{
      if(down?.id!==e.pointerId)return;
      source.style.translate=(e.clientX-down.x)+'px '+(e.clientY-down.y)+'px';
    };
    source.onpointercancel=()=>{source.style.translate='';down=null;};
    source.onpointerup=e=>{
      if(down?.id!==e.pointerId)return;
      const t=room.querySelector('.tree-branches').getBoundingClientRect();
      const dx=e.clientX-down.x,dy=e.clientY-down.y;
      down=null;source.style.translate='';
      if(Math.hypot(dx,dy)>12 && e.clientX>=t.left-12 && e.clientX<=t.right+12 && e.clientY>=t.top-12 && e.clientY<=t.bottom+12)
        place((e.clientX-t.left)/t.width,(e.clientY-t.top)/t.height);
    };
  }
  function eveProps(data) {
    const tray=document.createElement('div');tray.className='tree-tray';
    tray.append(picture(sceneArt('plate')));
    for(const [name,src] of [['cookie',seasonArt('cookie')],['milk',sceneArt('milk')]]) {
      const set=Boolean(data[name]);
      const b=button(set?'On the plate':'Put out '+name,()=>{
        changeTree(d=>{d[name]=true;});reply('C5');render();
      },src,'eve-'+name+(set?' served':''));
      b.disabled=set;tray.append(b);
    }
    return tray;
  }
  function renderRoom(data,phase) {
    room.dataset.phase=phase;
    const close=roomDoor(button('Back to the family',()=>room.close(),null,'tree-close'),'hill');
    const tree=button('Hang your ornament on a branch',putOrnament,null,'tree-branches');
    tree.append(branches(data,true));
    const pending=data.ornaments.find(o=>!o.at);
    if(!pending?.open) tree.onclick=e=>{
      const r=tree.getBoundingClientRect();
      const x=(e.clientX-r.left)/r.width,y=(e.clientY-r.top)/r.height;
      const near=data.ornaments.filter(o=>o.at).sort((a,b)=>
        Math.hypot(x-a.at[0],y-a.at[1])-Math.hypot(x-b.at[0],y-b.at[1]))[0];
      react(near?.who||helper);reply('E5');
    };
    const made=data.ornaments.filter(o=>o.at).at(-1);
    const maker=made?.who || 'Mommy';
    const photo=document.createElement('div');
    photo.className='tree-family-photo'; photo.setAttribute('role','img');
    photo.setAttribute('aria-label',made ? 'Rayna and '+displayName(maker)+' with the ornament on the tree' : 'A family picture of Rayna and Mama');
    photo.append(personImage('Rayna','wave','photo-person'));
    if(maker!=='Rayna') photo.append(personImage(maker,'wave','photo-person'));
    if(made) photo.append(picture(seasonArt('ornament-'+made.color)));
    room.replaceChildren(close,tree,photo,helperArt());
    concert.invitation(room);
    if(pending){
      const b=button(pending.open?'Pick up the ornament':'Open ornament box',pending.open?()=>{
        tree.focus({preventScroll:true});
        tree.classList.remove('show-branch');void tree.offsetWidth;tree.classList.add('show-branch');
      }:openBox,pending.open?null:seasonArt('gift-closed'),'tree-next');
      if(pending.open){b.append(ornamentArt(pending));handOrnament(b);}
      room.append(b);
    }
    if(phase==='eve'||phase==='day'||phase==='after'){
      if(phase==='eve'){
        const sock=picture(seasonArt('stocking'));sock.className='tree-stocking';room.append(sock);
        room.append(eveProps(data));
        if(!data.star)room.append(button('Crown the tree with its star',()=>{
          changeTree(d=>{d.star=true;});reply('G5');render();
        },seasonArt('star'),'eve-star'));
      } else {
        const family=document.createElement('div');family.className='christmas-family';
        for(const who of firstFamily.filter(name=>name!==helper)){
          const greet=button('Wave to '+displayName(who),()=>{
            greet.replaceChildren(personImage(who,'cheer'));reply('E5');
          },null,'morning-person');
          greet.append(personImage(who,'wave'));family.append(greet);
        }
        room.append(family);
        const crumbs=picture(sceneArt('crumbs'));crumbs.className='tree-crumbs';room.append(crumbs);
        const openStocking=()=>{
          changeTree(d=>{d.surprise=true;});react('Rayna');reply('C5');render();
        };
        const sock=button('Look inside your stocking',openStocking,seasonArt('stocking'),'tree-stocking');
        if(!data.surprise){
          const toy=picture(sceneArt('fox'));toy.className='stocking-toy';sock.prepend(toy);
        }
        room.append(sock,button(data.surprise?'Hug your Christmas fox':'Unwrap your Christmas fox',
          openStocking,data.surprise?sceneArt('fox'):seasonArt('gift-closed'),'morning-gift'));
      }
    }
  }
  function render() {
    const {season,day,phase}=currentSeason();
    hill.replaceChildren();
    document.body.toggleAttribute('data-house-door', !!season && paired());
    if(!season){delete hill.dataset.invitation;if(room.open)room.close();return;}
    const data=readTree();
    rememberTreePicture(data,learnedBells(data));
    hill.dataset.invitation = data.ornaments.some(o=>!o.at) ? 'box' :
      phase==='eve' && !(data.cookie && data.milk && data.star) ? 'eve' : '';
    const available = paired();
    const tree = available ? button('Visit Rayna’s Treehouse',visitTreehouse,null,'hill-tree') :
      button('Visit your Christmas tree',()=>openRoom(),null,'hill-tree');
    tree.append(branches(data));
    if (available) {
      const cottage=picture('./art/hill/greenhouse.webp');
      cottage.className='tree-cottage';
      tree.append(cottage);
    }
    hill.append(tree);
    if(data.ornaments.some(o=>!o.at))hill.append(button('Open your ornament box',()=>openRoom(true),seasonArt('gift-closed'),'hill-box'));
    else if(hill.dataset.invitation==='eve'||phase==='day') hill.append(button(phase==='eve'?'Set out cookies for Santa':'Visit your Christmas stocking',()=>openRoom(),seasonArt(phase==='eve'?'cookie':'stocking'),'hill-box'));
    else if(available) hill.append(button('Decorate your Christmas tree',()=>openRoom(),seasonArt('ornament-red'),'hill-decorate'));
    if(data.santaDay!==day){
      const santa=button('Say hello to Santa',()=>{
        changeTree(d=>{d.santaDay=day;});santa.replaceChildren(picture(seasonArt('santa-laugh')));reply('G4');
        setTimeout(()=>santa.remove(),1400);
      },seasonArt('santa-peek'),'hill-santa');
      santa.style.setProperty('--santa-right',[10,16,22][Number(day.slice(-2))%3]+'%');
      hill.append(santa);
    }
    if(room.open)renderRoom(data,phase);
  }
  const syncDoor = () => {
    if (document.body.hasAttribute('data-house-door') !== (paired() && !!currentSeason().season)) render();
  };
  window.addEventListener('storage', syncDoor);
  window.addEventListener('pageshow', syncDoor);
  document.addEventListener('visibilitychange', syncDoor);
  document.addEventListener('piano:pairing', syncDoor);
  room.addEventListener('close',()=>{room.replaceChildren();render();});
  document.addEventListener('piano:season',render);
  document.addEventListener('piano:picker',e=>{
    render();
    if(e.detail.reason!=='open' || currentSeason().phase!=='day' || !concert.hasInvitation())return;
    const day=currentSeason().day, key='birthday-piano-x-christmas-welcome';
    try {
      if(sessionStorage.getItem(key)===day)return;
      sessionStorage.setItem(key,day);
    } catch {}
    openRoom();
  });
  document.addEventListener('piano:songend',e=>{addSongGift(e.detail);render();});
  document.addEventListener('piano:lineowned',e=>{if(e.detail.song==='jingle'){rememberBell(e.detail.phrase);render();}});
  render();
}
