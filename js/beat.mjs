import { sameKeyNext } from './shine.mjs?v=48a8dc7';
import { chordFor, SONGS, SONG_ID } from '../song.mjs?v=48a8dc7';
import { learningOn } from './learn_progress.mjs?v=48a8dc7';
import { game, todayKey } from './state.mjs?v=48a8dc7';
import { beatSound } from './beat_sound.mjs?v=48a8dc7';
import { deleteBeatHistory, recordSpacing, rhythmTracker, timingSummary } from './beat_timing.mjs?v=48a8dc7';

export function initBeat() {
  const stage=document.querySelector('#stage'), panel=document.querySelector('#settings'), select=document.querySelector('#line-progress-song');
  const history=document.createElement('p');history.id='beat-history';document.querySelector('#line-history').after(history);
  const panelText=()=>{history.textContent=timingSummary(select.value);};
  let tempo, track, bus, run=0, last, noteId=0;
  let longKey,lightTimer;
  function clearTrail(){clearTimeout(lightTimer);longKey?.classList.remove('beat-long');longKey=null;}
  function held(key){
    key.querySelector('.beat-done')?.remove();
    const done=new Image();done.className='beat-done';done.src='./art/valley/music-note.png';done.alt='';done.draggable=false;
    key.append(done);setTimeout(()=>done.remove(),850);
  }
  function quiet(){
    run=0;delete stage.dataset.beatLevel;
    if(!bus)return;
    const old=bus;bus=null;old.gain.setTargetAtTime(0,game.audio.currentTime,.018);setTimeout(()=>old.disconnect(),125);
  }
  function reset(){
    quiet();last=null;noteId++;tempo=SONGS[SONG_ID].beatMs||300;track=rhythmTracker(tempo);
    clearTrail();
  }
  function longNote(d,units){
    if(units<1.5)return;
    const key=document.querySelector('#keys [data-note="'+d.key+'"]');
    if(!key)return;
    if(!key.querySelector('.beat-trail')){
      const trail=document.createElement('span');trail.className='beat-trail';trail.setAttribute('aria-hidden','true');key.append(trail);
    }
    const duration=Math.min(2600,units*tempo);
    longKey=key;key.style.setProperty('--beat-length',duration+'ms');void key.offsetWidth;
    key.classList.add('beat-long');
    lightTimer=setTimeout(()=>{
      // She held it to the end: a note pops out above the key, where her finger isn't.
      if(key.classList.contains('band-held'))held(key);
      clearTrail();
    },duration);
  }
  function note({detail:d}){
    if(!learningOn()||document.hidden||panel.open||game.free||document.body.matches('.choosing,.celebrating'))return;
    clearTrail();last=d;const id=++noteId;
    if(!d.correct||!d.advanced){track.reset();quiet();return;}
    const units=SONGS[d.song].beats[d.phrase][d.note], result=track.tap(d.struckAt??performance.now(),units);
    tempo=result.tempo;
    if(typeof result.steady==='boolean')recordSpacing(d.song,todayKey(),result.steady);
    if(!sameKeyNext(d.key))longNote(d,units);
    // The game announces independent credit immediately after the physical note.
    queueMicrotask(()=>{if(id===noteId)quiet();});
  }
  function found({detail:d}){
    if(!last||last.key!==d.key||last.phrase!==d.phrase||last.note!==d.note||!learningOn()||panel.open||game.free||document.hidden)return;
    noteId++;
    if(d.song==='anthem'||d.song==='twinkle')return;
    // Let two independent notes invite the bass. It answers on her own downbeats, even if she takes seconds.
    run++;if(run<2)return;
    const level=run<4?1:2;stage.dataset.beatLevel=String(level);
    if(sameKeyNext(d.key)||game.muted||game.audio?.state!=='running')return;
    const index=(run-2)%4;
    if(index!==0 && !(index===2&&level===2))return;
    if(!bus){bus=game.audio.createGain();bus.connect(game.master);}
    beatSound(game.audio,bus,game.audio.currentTime+.008,index===0?0:3,level,chordFor(d.key,d.song),Math.min(.62,tempo/1000));
  }
  document.addEventListener('piano:note',note);document.addEventListener('piano:notefound',found);
  for(const event of ['picker','songstart','songend','free','season'])document.addEventListener('piano:'+event,reset);
  document.addEventListener('piano:tuneback',e=>{if(e.detail.state==='start')reset();});
  document.addEventListener('piano:reset',()=>{deleteBeatHistory();reset();panelText();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)reset();});
  document.addEventListener('piano:audioclose',()=>{bus=null;});
  window.addEventListener('blur',reset);
  document.querySelector('#mute').addEventListener('click',()=>{if(game.muted)quiet();});
  panel.addEventListener('toggle',()=>{reset();panelText();});
  document.querySelector('#line-learning-on').addEventListener('change',()=>{reset();panelText();});
  select.addEventListener('change',panelText);reset();panelText();
}
