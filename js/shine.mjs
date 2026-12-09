import { lineProgress, learningOn } from './learn_progress.mjs?v=2d6d9f9';
import { PHRASES, SONGS } from '../song.mjs?v=2d6d9f9';
import { game } from './state.mjs?v=2d6d9f9';
import { prefersStill, react } from './family_reactions.mjs?v=2d6d9f9';

const art = {
  birthday:'./art/valley/flame-glow.webp', jingle:'./art/songs/bell.webp',
  twinkle:'./art/valley/star_hero.webp', anthem:'./art/songs/anthem-marigold.webp',
  bus:'./art/songs/wheel.webp', spider:'./art/valley/squishy_spider_idle.webp', lamb:'./art/songs/lamb.webp'
};
export function earnedPhrases(song) {
  return learningOn() ? SONGS[song].phrases.flatMap((_,i)=>{
    const line=lineProgress(song,i);
    return line.owned || line.bites ? [i] : [];
  }) : [];
}
export function sameKeyNext(key) {
  return !game.state.complete && PHRASES[game.state.phrase]?.[game.state.note]===key;
}
function actor(song) {
  const selector={bus:'.driver-seat .rider',jingle:'.sleigh-rider',twinkle:'.bedtime-host img',anthem:'.anthem-listener'}[song];
  return document.querySelector(selector || '#birthday-guest-art');
}

export function initShine(){
  let gift, heldKey, keyTimer, giftTimer;
  function clearGift() {clearTimeout(giftTimer);gift?.remove();gift=null;}
  function clearKey() {clearTimeout(keyTimer);heldKey?.classList.remove('found-friend');heldKey=null;}
  function found({detail:d}){
    if(!learningOn() || document.hidden || document.body.matches('.choosing,.free-play,.celebrating'))return;
    const key=document.querySelector('#keys .key[data-note="'+d.key+'"]');
    if(!key)return;
    clearKey();
    if(!sameKeyNext(d.key)){
      heldKey=key;key.classList.add('found-friend');keyTimer=setTimeout(clearKey,700);
    }
    if(!['anthem','twinkle','jingle'].includes(d.song))react(actor(d.song),['clap'],850);
  }
  function bite({detail:d}){
    if(!learningOn() || document.hidden || document.body.matches('.choosing,.free-play'))return;
    const who=actor(d.song),key=document.querySelector('#keys .key[data-note="'+d.key+'"]');
    if(!who || !key)return;
    clearGift();
    if(!['anthem','twinkle','jingle'].includes(d.song))react(who,prefersStill()?['proud']:['clap','dance-finish','proud'],350,1350);
    const a=key.getBoundingClientRect(),b=who.getBoundingClientRect();
    if(!a.width||!b.width)return;
    const size=Math.max(35,Math.min(innerHeight*.095,75));
    const x=Math.min(innerWidth-size,Math.max(0,b.left+b.width*.75-size*.35));
    const y=Math.max(0,b.top+b.height*.42-size*.6);
    const im=new Image();im.className='phrase-gift';im.src=art[d.song];im.alt='';im.draggable=false;
    im.style.width=size+'px';im.style.height=size+'px';im.style.left=x+'px';im.style.top=y+'px';
    document.body.append(im);gift=im;
    if(!prefersStill() && !sameKeyNext(d.key)) {
      const dx=a.left+a.width/2-size/2-x,dy=a.top+a.height*.55-size/2-y;
      im.animate([{translate:dx+'px '+dy+'px',scale:'.65',opacity:.9},
        {translate:dx*.55+'px '+(dy*.35-size*.4)+'px',scale:'1.05',offset:.46},
        {translate:'0 0',scale:'1'}],{duration:830,easing:'ease-in-out'});
    }
    giftTimer=setTimeout(clearGift,2100);
  }
  document.addEventListener('piano:note',clearKey);
  document.addEventListener('piano:notefound',found);document.addEventListener('piano:biteowned',bite);
  const reset=()=>{clearKey();clearGift();};
  for(const e of ['picker','pick','songstart','free','reset'])document.addEventListener('piano:'+e,reset);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  document.getElementById('settings').addEventListener('toggle',reset);
}
