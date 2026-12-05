import { chordFor, SONG_ID, SONGS } from '../song.mjs?v=32622b4';
import { audioReady } from './audio.mjs?v=32622b4';
import { learningOn, ownedLines } from './learn_progress.mjs?v=32622b4';
import { game, todayKey } from './state.mjs?v=32622b4';
import { beatSound } from './beat_sound.mjs?v=32622b4';
import { deleteBeatHistory, recordSpacing, rhythmTracker, timingSummary } from './beat_timing.mjs?v=32622b4';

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
  let clock, tick, next, idleAt, tempo, track, level, chord, along=false, bus, motion, beatFraction=0;
  const lights=new Map();
  const available=()=>learningOn() && !document.hidden && !panel.open && !game.free && !game.state.complete &&
    !document.body.matches('.choosing,.celebrating,.free-play');
  function panelText(){paragraph.textContent=timingSummary(select.value);}
  function controls() {
    button.hidden=!available() || !ownedLines(SONG_ID).length;
    button.setAttribute('aria-pressed',String(along));
    if (!button.hidden) {
      const row=markers.getBoundingClientRect();
      const right=document.querySelector('#child-free').getBoundingClientRect().left;
      // Scene-native birthday candles can replace this row entirely.
      button.style.left=row.width && row.right+button.offsetWidth+10<right ? (row.right+6)+'px' : '';
      if (SONG_ID === 'anthem' && row.width) button.style.left = (row.left - button.offsetWidth - 8) + 'px';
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
    if(person && SONG_ID !== 'anthem' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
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
    const previousLevel=level;
    const result=track.tap(at,units,along);tempo=result.tempo;level=result.level;
    chord=chordFor(detail.key,detail.song);
    if(typeof result.steady==='boolean')recordSpacing(detail.song,todayKey(),result.steady);
    idleAt=at+Math.max(4200,Math.max(4,units+2)*tempo);
    // Let her note cue the first audible bass beat at the tempo she established.
    // The explicit count-in already has its own downbeat.
    if(!game.state.complete && (!clock || (!along && !previousLevel && level))) {
      clearTimeout(clock);
      beatFraction=0;
      begin(at);
    } else if(!game.state.complete && !along && level && result.steady && beatFraction===0) {
      // If this beat has already sounded, align the following one instead of doubling it.
      clearTimeout(clock);
      next=next-at>tempo/2 ? at+tempo : at;
      clock=setTimeout(step,Math.max(0,next-performance.now()));
    }
    beatFraction=(beatFraction+units)%1;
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
