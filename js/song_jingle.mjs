import { earnedPhrases } from './shine.mjs?v=a1a2212';
import { starChime } from './audio.mjs?v=a1a2212';
import { PHRASES } from '../song.mjs?v=a1a2212';
import { clearGiftRecord, giftParty } from './gift_party.mjs?v=a1a2212';
import { personImage, setPersonArt } from './people.mjs?v=a1a2212';
import { game } from './state.mjs?v=a1a2212';
import { hotspot, image, particles, pulse, world } from './song_world.mjs?v=a1a2212';

const pitches = [523.25, 587.33, 659.25, 783.99, 880];
export const jingle = world('ride', el => {
  particles(el, 'snowfall', 'flake', 19);
  const team = document.createElement('div'); team.className = 'sleigh-team'; team.dataset.partyObstacle = ''; el.append(team);
  const basket=document.createElement('div'); basket.className='sleigh-basket'; team.append(basket);
  const back=image(basket, 'sleigh-back', 'sleigh');
  const who = document.querySelector('#who').value;
  const everydayPose=who==='Mommy'?'sit-everyday':'wave';
  const rider = personImage(who,everydayPose,'sleigh-rider','sit');
  basket.append(rider);
  const front=image(basket, 'sleigh-front', 'sleigh');
  image(team, 'sleigh-harness', 'harness');
  image(team, 'puller', 'characters_unicorn_idle', true);
  const harness = document.createElement('div'); harness.className = 'bell-harness'; el.append(harness);
  function ring(button) {
    if (!button || !el.dataset.finished) return;
    el.classList.add('bells-awake');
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
  const controller = new AbortController(), listen = {signal:controller.signal};
  let tree, leaveParty, earned = false, poseTimer;
  const length = PHRASES.reduce((n,line)=>n+line.length,0);
  if (!game.state.complete) clearGiftRecord();
  function drawRide(state, prior) {
    el.style.setProperty('--travel', state.complete ? 1 : state.phrase/5);
    if (prior && !state.complete) {
      const side = (prior.note % 2 ? 1 : -1);
      pulse(rider,[{translate:'0 0',rotate:'0deg'},
        {translate:'0 -6%',rotate:(side*4)+'deg',offset:.38},{translate:'0 0',rotate:'0deg'}],360);
    }
    if (!tree) return;
    const played = state.complete ? length : PHRASES.slice(0,state.phrase).reduce((n,line)=>n+line.length,0)+state.note;
    document.body.style.setProperty('--road-position', (100*played/length)+'%');
    el.style.setProperty('--played', played/length);
    el.style.setProperty('--sleigh-position', (8+47*played/length)+'%');
    const treePose = played === length ? 'lit' : state.phrase >= 2 ? 'decorated' : 'bare';
    tree.style.transform='scale('+(.53+.47*played/length)+')';
    if (tree.dataset.pose !== treePose) {
      tree.src='./art/season/tree-'+treePose+'.webp'; tree.dataset.pose=treePose;
    }
  }
  function arrive() {
    const won=earnedPhrases('jingle');
    for(const bell of harness.querySelectorAll('.bell-target'))
      bell.classList.toggle('earned-bell',won.includes(Number(bell.dataset.bell)));
    if (tree && !leaveParty) {
      leaveParty=giftParty(el,who,earned);
      if(won.length){
        const bell=new Image();bell.src='./art/songs/bell.webp';bell.alt='';bell.className='sack-bell';
        el.querySelector('.gift-sack')?.append(bell);
      }
    }
  }
  function season() {
    const active=document.body.dataset.season==='xmas';
    el.classList.toggle('jingle-christmas',active);
    back.src=front.src=active || who==='Mommy'?'./art/gift/sleigh.webp':'./art/songs/sleigh.webp';
    if (active && !tree) {
      tree = new Image(); tree.alt=''; tree.className='road-tree'; el.prepend(tree);
      drawRide(game.state);
      if (el.dataset.finished) arrive();
    } else if (!active && tree) {
      leaveParty?.(); leaveParty=null; tree.remove(); tree=null;
      clearTimeout(poseTimer); rider.dataset.winterPose='sit'; setPersonArt(rider,who,everydayPose);
    }
  }
  function react(event) {
    if ((!tree && who!=='Mommy') || game.free || event.detail?.song!=='jingle' || event.detail.who!==who) return;
    event.detail.handled=true;
    clearTimeout(poseTimer);
    if (who==='Mommy') { rider.dataset.winterPose='sit-wave'; setPersonArt(rider,who,everydayPose); }
    pulse(rider,[{rotate:'0deg'},{rotate:'-5deg'},{rotate:'3deg'},{rotate:'0deg'}],500);
    poseTimer=setTimeout(()=>{rider.dataset.winterPose='sit';setPersonArt(rider,who,everydayPose);},event.type==='piano:lineowned'?2400:900);
  }
  document.addEventListener('piano:season',season,listen);
  for (const event of ['notefound','biteowned','lineowned']) document.addEventListener('piano:'+event,react,listen);
  document.addEventListener('piano:recovered',react,listen);
  document.addEventListener('piano:songend',e=>{
    if (e.detail.song==='jingle' && e.detail.who===who) earned=(e.detail.unaided ?? e.detail.byHeart)===true;
  },listen);
  season();
  return {
    draw:drawRide, toy:arrive,
    cleanup() {
      controller.abort(); leaveParty?.(); clearTimeout(flurryTimer); clearTimeout(poseTimer);
      document.body.style.removeProperty('--road-position');
      document.removeEventListener('pointerdown',skyTouch);
    },
  };
});

