import { KEYS, SONGS } from '../song.mjs?v=4408dc5';
import { musicBox } from './keepsake_voice.mjs?v=4408dc5';
import { learningOn, ownedLines } from './learn_progress.mjs?v=4408dc5';
import { displayName, personImage, setPersonArt } from './people.mjs?v=4408dc5';
import { closeStageSettings } from './panel.mjs?v=4408dc5';
import { game } from './state.mjs?v=4408dc5';

const tune=SONGS.jingle;
const cast=['Mommy','Daddy','Grandpa','Hiralba','Ba'];
const relatives=['Veer','Ishan','Valley friend'];
const valley=file=>'./art/valley/'+file;
const home=valley('ui_home.webp'), music=valley('music-note.png');
const image=src=>{const img=new Image();img.alt='';img.draggable=false;img.src=src;return img;};
function control(label,cls,action,src) {
  const b=document.createElement('button');b.type='button';b.className=cls;b.setAttribute('aria-label',label);
  if(src)b.append(image(src));
  b.onclick=action;return b;
}

export function initTreeConcert() {
  const dialog=document.createElement('dialog');dialog.id='tree-concert';dialog.setAttribute('aria-label','Jingle Bells family concert');
  document.body.append(dialog);
  const parent=document.createElement('button');parent.type='button';parent.id='encore-parent';
  parent.textContent='Play the Jingle Bells family concert';
  document.querySelector('#line-progress')?.append(parent);
  const eligible=()=>document.body.dataset.season==='xmas' && document.body.matches('.choosing:not(.selecting)') && learningOn() && ownedLines('jingle').length>0;
  let session=null, origin;
  function refresh(){
    parent.hidden=!eligible();
    if(!parent.hidden)parent.textContent='Play the family concert. Rayna plays '+ownedLines('jingle').length+' of 5 lines';
    if(dialog.open && !eligible())dialog.close();
  }
  function end() {
    if(!session)return;
    session.clean();session=null;
    dialog.replaceChildren();
    (origin?.isConnected?origin:document.querySelector('#stages'))?.focus({preventScroll:true});
  }
  function open(button) {
    if(!eligible() || dialog.open)return;
    origin=button;
    if(document.querySelector('#settings').open)closeStageSettings(false);
    dialog.showModal();
    session=concert(dialog,new Set(ownedLines('jingle')));
  }
  parent.onclick=()=>open(document.querySelector('#stages'));
  function invitation(room){
    if(!eligible())return;
    const b=control('Play Jingle Bells with your family','tree-concert-invite',()=>open(b));
    b.append(personImage('Rayna','wave'),image(music));room.append(b);
  }
  dialog.addEventListener('close',end);
  dialog.addEventListener('cancel',()=>session?.clean());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)session?.pause();});
  window.addEventListener('blur',()=>session?.pause());
  window.addEventListener('pagehide',()=>{if(dialog.open){session?.clean();dialog.close();}});
  for(const e of ['season','picker','lineowned','songstart','reset'])document.addEventListener('piano:'+e,refresh);
  document.querySelector('#settings')?.addEventListener('toggle',refresh);
  document.querySelector('#line-learning-on')?.addEventListener('change',e=>{
    if(!e.target.checked){parent.hidden=true;if(dialog.open)dialog.close();}
    else setTimeout(refresh,0);
  });
  refresh();return invitation;
}

function concert(dialog,lines) {
  let phrase=0,note=0,misses=0,paused=false,finished=false,muted=game.muted;
  let nextTimer,helpTimer,flashTimer,ctx,voice,wantedAt;
  const stage=document.createElement('div');stage.className='encore-stage';
  const tree=document.querySelector('#tree-room .practice-tree,.hill-tree .practice-tree')?.cloneNode(true);
  if(tree){tree.classList.remove('large');tree.classList.add('encore-tree');stage.append(tree);}
  const family=cast.filter(who=>!game.away.includes(who));
  if(!family.length)family.push(...relatives.filter(who=>!game.away.includes(who)));
  const lineup=document.createElement('div');lineup.className='encore-family';
  const people=new Map();
  for(const who of ['Rayna',...family]){
    const place=document.createElement('div');place.className='encore-place';
    const actor=personImage(who,'wave','encore-person');place.append(actor);
    place.dataset.who=who;lineup.append(place);people.set(who,{place,actor});
  }
  stage.append(lineup);
  const nav=document.createElement('nav');nav.className='encore-nav';nav.setAttribute('aria-label','Concert controls');
  const exit=control('Back from the concert','encore-close',()=>{clean();dialog.close();},home);
  const pauseButton=control('Pause concert','encore-pause',()=>{if(paused)resume();else pause();});
  const muteButton=control('Mute concert','encore-mute',()=>{muted=!muted;muteIcon();if(muted)quiet();else unlock();});
  nav.append(exit,pauseButton,muteButton);stage.append(nav);
  const status=document.createElement('div');status.className='sr';status.setAttribute('role','status');stage.append(status);
  const piano=document.createElement('div');piano.className='encore-piano';piano.setAttribute('aria-label','Concert piano');
  const keys=new Map();
  for(const name of KEYS){
    const original=document.querySelector('#keys .key[data-note="'+name+'"]');
    const b=control(original.getAttribute('aria-label'),'encore-key',e=>{if(e.detail===0)touch(name);});
    b.dataset.pitch=name;b.style.backgroundImage=getComputedStyle(original).backgroundImage;
    b.append(original.querySelector('img.idle').cloneNode(true));
    b.onpointerdown=e=>{if(e.isPrimary && e.button===0 && !(e.pointerType==='touch'&&(e.width>90||e.height>90))){e.preventDefault();touch(name);}};
    keys.set(name,b);piano.append(b);
  }
  const hand=image(valley('ui_hand.webp'));hand.className='encore-hand';hand.hidden=true;
  const again=control('Play the family concert again','encore-again',restart,valley('play-again.webp'));again.hidden=true;stage.append(again);
  dialog.replaceChildren(stage,piano);
  const helpers=tune.phrases.map((_,i)=>i).filter(i=>!lines.has(i));
  const owner=()=>lines.has(phrase)?'Rayna':family[helpers.indexOf(phrase)%family.length]||'Piano';
  function muteIcon(){
    muteButton.replaceChildren(image(valley(muted?'ui_sound_off.webp':'ui_sound_on.webp')));
    muteButton.setAttribute('aria-label',muted?'Turn concert sound on':'Mute concert');
  }
  function unlock() {
    if(muted || !window.AudioContext)return;
    try{
      if(!ctx){ctx=new AudioContext();voice=musicBox(ctx,game.volume);}
      if(ctx.state!=='running')ctx.resume().catch(()=>{});
    }catch{quiet();}
  }
  function quiet(){
    const old=ctx;ctx=voice=null;if(old && old.state!=='closed')old.close().catch(()=>{});
  }
  function play(key){if(!muted && ctx && ctx.state!=='closed')voice(key,ctx.currentTime+.005);}
  function clearTimers(){clearTimeout(nextTimer);clearTimeout(helpTimer);clearTimeout(flashTimer);}
  function clean(){clearTimers();quiet();paused=true;}
  function clearKeys(){for(const b of keys.values())b.classList.remove('encore-cue','encore-played');hand.hidden=true;}
  function showPeople(who){
    for(const [name,{place,actor}] of people){
      const active=who===name;
      place.classList.toggle('taking-turn',active);
      setPersonArt(actor,name,finished?'clap':active?'cheer':'wave');
    }
  }
  function indicate() {
    clearTimers();clearKeys();
    if(paused || finished)return;
    dialog.dataset.line=String(phrase);dialog.dataset.note=String(note);
    const who=owner(),child=who==='Rayna',pitch=tune.phrases[phrase][note];
    if(dialog.dataset.turn!==who)status.textContent=child?'Rayna’s turn':displayName(who)+' plays this line';
    dialog.dataset.turn=who;showPeople(who);
    const key=keys.get(pitch);
    if(child){
      key.classList.add('encore-cue');key.append(hand);
      helpTimer=setTimeout(()=>{hand.hidden=false;},misses?0:1700);
    } else {
      play(pitch);key.classList.add('encore-played');
      const length=tune.beats[phrase][note]*tune.beatMs;
      flashTimer=setTimeout(()=>key.classList.remove('encore-played'),Math.min(235,length*.72));
      wantedAt+=length;
      nextTimer=setTimeout(advance,Math.max(40,wantedAt-performance.now()));
    }
  }
  function advance(){
    if(paused || finished)return;
    misses=0;note++;
    if(note===tune.phrases[phrase].length){note=0;phrase++;}
    if(phrase===tune.phrases.length){
      finished=true;clearTimers();clearKeys();showPeople(null);dialog.dataset.turn='finished';
      pauseButton.hidden=true;again.hidden=false;status.textContent='The family applauds.';return;
    }
    indicate();
  }
  function touch(pitch){
    if(paused || pausedTouch || finished || owner()!=='Rayna')return;
    unlock();
    const expected=tune.phrases[phrase][note];
    if(pitch!==expected && misses<2){misses++;play(pitch);hand.hidden=false;return;}
    play(expected);
    const old=keys.get(expected);old.classList.add('encore-played');
    // Her last note has its written length before a relative answers.
    const familyNext=note===tune.phrases[phrase].length-1 && phrase+1<tune.phrases.length && !lines.has(phrase+1);
    if(familyNext){
      dialog.dataset.turn='handoff';clearTimeout(helpTimer);hand.hidden=true;
      pausedTouch=true;const wait=tune.beats[phrase][note]*tune.beatMs;
      nextTimer=setTimeout(()=>{pausedTouch=false;wantedAt=performance.now();advance();},wait);
    } else {wantedAt=performance.now();advance();}
  }
  let pausedTouch=false;
  function pause(){
    if(paused || finished)return;
    paused=true;clearTimers();quiet();hand.hidden=true;dialog.dataset.paused='true';
    pauseButton.setAttribute('aria-label','Resume concert');status.textContent='Concert paused.';
  }
  function resume(){
    if(!paused || finished)return;
    paused=false;delete dialog.dataset.paused;pauseButton.setAttribute('aria-label','Pause concert');
    unlock();wantedAt=performance.now();
    if(pausedTouch){pausedTouch=false;advance();}else indicate();
  }
  function restart(){
    phrase=note=misses=0;paused=finished=pausedTouch=false;
    delete dialog.dataset.paused;pauseButton.hidden=false;again.hidden=true;muteIcon();unlock();wantedAt=performance.now();indicate();
  }
  restart();return {clean,pause};
}
