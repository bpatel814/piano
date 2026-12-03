import { chordFor, SONG_ID, SONGS } from '../song.mjs?v=8c90843';
import { audioReady } from './audio.mjs?v=8c90843';
import { learningOn, ownedLines } from './learn_progress.mjs?v=8c90843';
import { game, todayKey } from './state.mjs?v=8c90843';
import { beatSound } from './beat_sound.mjs?v=8c90843';
import { deleteBeatHistory, recordSpacing, rhythmTracker, timingSummary } from './beat_timing.mjs?v=8c90843';

export function initBeat() {
  const stage=document.querySelector('#stage'), markers=document.querySelector('#line-markers');
  const panel=document.querySelector('#settings'), select=document.querySelector('#line-progress-song');
  const paragraph=document.createElement('p'); paragraph.id='beat-history';
  document.querySelector('#line-history').after(paragraph);
  const button=document.createElement('button');
  button.type='button'; button.id='beat-along'; button.setAttribute('aria-label','Play along with the band');
  const picture=new Image();picture.src='./art/valley/music-note.png';picture.alt='';button.append(picture);
  // The stage passes taps through; mount this interactive control alongside the main surface.
  document.body.append(button);
  let clock, tick, next, idleAt, tempo, track, level, chord, along=false, bus, motion;
  const lights=new Map();
  const available=()=>learningOn() && !document.hidden && !panel.open && !game.free && !game.state.complete &&
    !document.body.matches('.choosing,.celebrating,.free-play');
  function panelText(){paragraph.textContent=timingSummary(select.value);}
  function controls() {
    button.hidden=!available() || ownedLines(SONG_ID).length!==SONGS[SONG_ID].phrases.length;
    button.setAttribute('aria-pressed',String(along));
    if(!button.hidden){
      const edge=markers.getBoundingClientRect(), right=document.querySelector('#child-free').getBoundingClientRect().left;
      const fits=edge.right+button.offsetWidth+5<right;
      button.style.left=(fits?edge.right+3:edge.left)+'px';
      button.style.top=fits?'var(--ipad-top, var(--edge))':(edge.bottom+3)+'px';
    }
  }
  function hush() {
    if (!bus)return;
    const old=bus;bus=null;
    old.gain.setTargetAtTime(0,game.audio.currentTime,.012);
    setTimeout(()=>old.disconnect(),72);
  }
  function stop(){
    clearTimeout(clock);clock=undefined;hush();motion?.cancel();motion=null;along=false;
    for(const [key,timer] of lights){clearTimeout(timer);key.classList.remove('beat-long');}
    lights.clear();
    delete stage.dataset.beatLevel;
    tempo=SONGS[SONG_ID].beatMs || 300;track=rhythmTracker(tempo);level=0;
    chord=chordFor(SONGS[SONG_ID].phrases[0][0]);controls();
  }
  function pulse() {
    const strength=along?2:level;
    const person=document.querySelector('.sleigh-team .puller,.tour-bus') || document.querySelector('#birthday-guest-art');
    if(person && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const rise=-(2+strength*1.6)+'%', turn=(tick%2?1:-1)*(strength+1)*.6+'deg';
      motion=person.animate([{translate:'0 0',rotate:'0deg'},{translate:'0 '+rise,rotate:turn,offset:.43},{translate:'0 0',rotate:'0deg'}],
        {duration:Math.min(530,tempo*.83),easing:'ease-in-out'});
    }
    if(strength && !game.muted && game.audio?.state==='running'){
      if(!bus){bus=game.audio.createGain();bus.connect(game.master);}
      beatSound(game.audio,bus,game.audio.currentTime+.008,tick,strength,chord,tempo/1000);
    }
    stage.dataset.beatLevel=String(strength);
  }
  function step() {
    const now=performance.now();
    if(!available() || now>=idleAt){stop();return;}
    if (now-next>tempo) next=now;
    pulse();tick++;next+=tempo;
    clock=setTimeout(step,Math.max(4,next-performance.now()));
  }
  function begin(at) {tick=0;next=at;step();}
  function longNote(detail,units) {
    if(units<1.5)return;
    const key=document.querySelector('#keys [data-note="'+detail.key+'"]');
    if(!key.querySelector('.beat-trail')){
      const trail=document.createElement('span');trail.className='beat-trail';trail.setAttribute('aria-hidden','true');key.append(trail);
    }
    clearTimeout(lights.get(key));key.classList.remove('beat-long');
    key.style.setProperty('--beat-length',Math.min(2600,units*tempo)+'ms');
    void key.offsetWidth;
    key.classList.add('beat-long');
    lights.set(key,setTimeout(()=>{key.classList.remove('beat-long');lights.delete(key);},Math.min(2600,units*tempo)));
  }
  function note({detail}) {
    // play.mjs has already advanced the cursor on the final note.
    if(!learningOn() || document.hidden || panel.open || game.free || document.body.matches('.choosing,.celebrating'))return;
    const at=detail.struckAt ?? performance.now(), units=SONGS[detail.song].beats[detail.phrase][detail.note];
    if(!detail.correct || !detail.advanced) {track.reset();level=0;if(!along)hush();return;}
    const result=track.tap(at,units,along);tempo=result.tempo;level=result.level;
    chord=chordFor(detail.key,detail.song);
    if(typeof result.steady==='boolean')recordSpacing(detail.song,todayKey(),result.steady);
    idleAt=at+Math.max(4,units+2)*tempo;
    if(!clock && !game.state.complete)begin(at);
    if(!level && !along)hush();
    longNote(detail,units);
  }
  button.onclick=()=>{
    if(along){stop();return;}
    if(!available() || button.hidden)return;
    stop();along=true;controls();
    if(!game.muted)audioReady();
    // A short instrumental count-in invites her first note; taps keep the band going.
    idleAt=performance.now()+tempo*12;begin(performance.now());
  };
  document.addEventListener('piano:note',note);
  for(const event of ['picker','songstart','songend','free'])document.addEventListener('piano:'+event,stop);
  document.addEventListener('piano:tuneback',e=>{if(e.detail.state==='start')stop();});
  document.addEventListener('piano:lineowned',controls);
  document.addEventListener('piano:ipadlayout',controls);
  document.addEventListener('piano:reset',()=>{deleteBeatHistory();stop();panelText();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stop();});
  window.addEventListener('blur',stop);window.addEventListener('resize',controls);
  document.querySelector('#mute').addEventListener('click',()=>{if(game.muted)hush();});
  panel.addEventListener('toggle',()=>{stop();panelText();});
  document.querySelector('#line-learning-on').addEventListener('change',()=>{stop();panelText();});
  select.addEventListener('change',panelText);
  stop();panelText();
}
