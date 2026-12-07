import { layoutFamily } from './family.mjs?v=783668f';
import { prefersStill, react } from './family_reactions.mjs?v=783668f';
import { displayName } from './people.mjs?v=783668f';

let round = 0;
const guests = () => [...document.querySelectorAll('#birthday-guest,#family-scene .fam')];
const picture = el => el.matches('img') ? el : el.querySelector('#birthday-guest-art');
const colors = [0, 180, 44, 295];

export function offerBalloon() {
  if (document.querySelector('#party-balloon')) return;
  const button = document.createElement('button');
  const art = new Image();
  button.type = 'button';
  button.id = 'party-balloon';
  art.alt = '';
  art.draggable = false;
  art.src = './art/today/balloon.webp';
  button.append(art);
  document.body.dataset.serving = 'balloon';
  document.body.append(button);
  layoutFamily();
  let passes = 0, next = round++, hold, flying = false;

  function ready() {
    flying = false;
    button.removeAttribute('data-flying');
    const cast = guests();
    const who = picture(cast[next % cast.length]).dataset.personId;
    button.setAttribute('aria-label','Toss the balloon to ' + displayName(who));
    art.style.filter = 'hue-rotate(' + colors[(round - 1 + Math.floor(passes/3)) % colors.length] + 'deg)';
  }
  async function arc(from, to, returning) {
    if (prefersStill()) {
      art.style.translate = to.x+'px '+to.y+'px';
      await new Promise(done => setTimeout(done, 270));
      return;
    }
    const dx = to.x-from.x;
    const frames = [
      {translate:from.x+'px '+from.y+'px', rotate:'0deg'},
      {translate:(from.x+dx*.48)+'px '+(Math.min(from.y,to.y)-Math.min(64,innerHeight*.08))+'px',
        rotate:(dx<0?-12:12)+'deg',offset:.48},
      {translate:to.x+'px '+to.y+'px', rotate:'0deg'},
    ];
    const anim = art.animate(frames,{duration:returning?760:620,easing:'ease-in-out',fill:'both'});
    await anim.finished;
    art.style.translate = to.x+'px '+to.y+'px';
    anim.cancel();
  }
  async function toss(person, from = {x:0,y:0}) {
    if (flying || !person) return;
    flying = true;
    button.dataset.flying = 'yes';
    const cast = guests(), who = picture(person).dataset.personId;
    next = (cast.indexOf(person)+1) % cast.length;
    const r = person.getBoundingClientRect(), b = button.getBoundingClientRect();
    const home = {x:b.left+b.width*.5,y:b.top+b.height*.28};
    // Land at the near hand, beside the face. The drawn balloon fills the top half of the sprite.
    const hand = {x:r.left+r.width*(r.left+r.width/2<home.x ? .87 : .13)-home.x,
      y:r.top+r.height*.44-home.y};
    await arc(from,hand,false);
    if (!button.isConnected) return;
    if (!person.isConnected) { art.style.translate=''; ready(); return; }
    button.dataset.catcher = who;
    passes++;
    button.dataset.passes = String(passes);
    react(picture(person),prefersStill()?['proud']:['clap','proud'],350,650);
    await arc(hand,{x:0,y:0},true);
    if (button.isConnected) ready();
  }
  button.onpointerdown = e => {
    if (flying || hold || e.button !== 0) return;
    e.preventDefault();
    button.setPointerCapture(e.pointerId);
    hold = {id:e.pointerId,x:e.clientX,y:e.clientY,drag:false};
  };
  button.onpointermove = e => {
    if (hold?.id !== e.pointerId) return;
    const dx = e.clientX-hold.x, dy = e.clientY-hold.y;
    if (Math.hypot(dx,dy)>9) hold.drag=true;
    if (hold.drag) art.style.translate = dx+'px '+dy+'px';
  };
  function release(e, cancel) {
    if (hold?.id !== e.pointerId) return;
    const {drag,x,y} = hold;
    hold=null;
    if (button.hasPointerCapture(e.pointerId)) button.releasePointerCapture(e.pointerId);
    const cast=guests();
    const destination = drag ? cast.find(el=>{
      const r=el.getBoundingClientRect();
      return e.clientX>=r.left-6 && e.clientX<=r.right+6 && e.clientY>=r.top-6 && e.clientY<=r.bottom+6;
    }) : cast[next % cast.length];
    if (cancel || !destination) { art.style.translate=''; return; }
    void toss(destination,drag?{x:e.clientX-x,y:e.clientY-y}:{x:0,y:0});
  }
  button.onpointerup=e=>release(e,false);
  button.onlostpointercapture=button.onpointercancel=e=>release(e,true);
  button.onclick=e=>{ if(e.detail===0) {const cast=guests();void toss(cast[next % cast.length]);} };
  ready();
}
