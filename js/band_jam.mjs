import { selectedTone, audioReady, soundWithTone, sustainVoice, releaseJamVoice } from './audio.mjs?v=48a8dc7';
import { game } from './state.mjs?v=48a8dc7';
import { PARTS, STEP, playPart } from './band_score.mjs?v=48a8dc7';

const sprites = {rabbit:'stories_rabbit', bee:'stories_bee', fox:'fox-new'};
const enabled = new Set(), buses = new Map(), buttons = new Map();
let timer, tick = 0, next = 0;
const windowMs = 20000;
let take = [], again, replaying = false;
const replayTimers = new Set(), replayVoices = new Set();
const movingKeys = new Map(), replayBuses = new Map();
function remember(event, at = performance.now()) {
  take = take.filter(e => e.at >= at-windowMs);
  const entry = { ...event, at };
  take.push(entry);
  if (again) again.disabled = false;
  return entry;
}
export function recordJamKey(note) {
  if (!game.free) return null;
  cancelReplay();
  const liveTime = performance.now();
  return remember({note,tone:selectedTone(),duration:0},liveTime);
}
export function releaseJamKey(entry) {
  if (entry) entry.duration = Math.min(2000,performance.now()-entry.at);
}
function later(ms, fn) {
  const id=setTimeout(()=>{replayTimers.delete(id);fn();},Math.max(0,ms));
  replayTimers.add(id);
}
function cancelReplay() {
  if (!replaying) return;
  replaying=false;
  for (const id of replayTimers) clearTimeout(id);
  replayTimers.clear();
  for (const v of replayVoices) if (game.voices.includes(v)) v.node.stop();
  replayVoices.clear();
  for (const [key] of movingKeys) key.classList.remove('band-echo-move','band-echo-mouth');
  movingKeys.clear();
  for(const bus of replayBuses.values()){
    bus.gain.setTargetAtTime(0,game.audio.currentTime,.004); setTimeout(()=>bus.disconnect(),45);
  }
  replayBuses.clear();
  for(const b of buttons.values()) b.classList.remove('band-echo-part');
  again.setAttribute('aria-pressed','false');
  again.parentNode.classList.remove('band-listening');
  if (game.audio) next=game.audio.currentTime+.03;
}
function echoKey(e) {
  const key=document.querySelector('.key[data-note="'+e.note+'"]');
  key.classList.remove('band-echo-move'); void key.offsetWidth;
  key.classList.add('band-echo-move','band-echo-mouth');
  const before=game.voices.filter(v=>!v.pad).at(-1);
  soundWithTone(e.note,false,false,e.tone);
  const voice=game.voices.filter(v=>!v.pad).at(-1);
  if(voice && voice!==before){
    replayVoices.add(voice);
    if(e.duration>=180){
      later(180,()=>sustainVoice(voice));
      later(e.duration,()=>releaseJamVoice(voice));
    }
  }
  movingKeys.set(key,e);
  later(Math.max(340,e.duration),()=>{
    if(movingKeys.get(key)!==e)return;
    key.classList.remove('band-echo-move','band-echo-mouth');movingKeys.delete(key);
  });
}
function echoPart(e) {
  const b=buttons.get(e.part);
  if (e.rest) { b.classList.remove('band-echo-part'); return; }
  b.classList.add('band-echo-part'); animate(e.part);
  if(game.muted)return;
  if(!replayBuses.has(e.part)){
    const bus=game.audio.createGain();bus.connect(game.master);replayBuses.set(e.part,bus);
  }
  playPart(game.audio,replayBuses.get(e.part),e.part,e.tick,game.audio.currentTime);
}
function startReplay() {
  if(replaying){ cancelReplay(); return; }
  if(!take.length || document.querySelector('.key.band-held')) return;
  const end=Math.max(...take.map(e=>e.at+(e.duration||0)));
  const chunk=take.filter(e=>e.at>=end-windowMs).sort((a,b)=>a.at-b.at);
  if(!chunk.length)return;
  if (!audioReady()) return;
  replaying=true;
  for(const part of buses.keys()) hush(part);
  again.parentNode.classList.add('band-listening');
  again.setAttribute('aria-pressed','true');
  for(const e of chunk) later(e.at-chunk[0].at,()=>e.note?echoKey(e):echoPart(e));
  // Let the last note finish its own envelope at the end of a performance.
  // A child interrupting the replay can still stop it immediately.
  later(end-chunk[0].at+400,()=>{replayVoices.clear();cancelReplay();});
}
function resetTake(){
  cancelReplay();take=[];
  if(again) again.disabled=true;
}

function busFor(part) {
  if (!buses.has(part)) {
    const bus = game.audio.createGain(); bus.connect(game.master); buses.set(part,bus);
  }
  return buses.get(part);
}
function hush(part) {
  const bus = buses.get(part);
  if (!bus) return;
  bus.gain.setTargetAtTime(0,game.audio.currentTime,.005);
  setTimeout(()=>bus.disconnect(),55);
  buses.delete(part);
}
function animate(part) {
  const node = buttons.get(part);
  node.classList.remove('band-pulse'); void node.offsetWidth; node.classList.add('band-pulse');
}
function clock() {
  if (!game.free || document.hidden) { stopJam(); return; }
  if (replaying || !game.audio || game.audio.state !== 'running') return;
  const now = game.audio.currentTime;
  if (next < now - .08) next = now;
  while (next < now+.07) {
    const delay = Math.max(0, (next-now)*1000);
    for (const part of enabled) {
      if (game.muted) continue;
      if (playPart(game.audio,busFor(part),part,tick,next)) {
        remember({part,tick},performance.now()+delay);
        setTimeout(()=>{ if (!replaying && enabled.has(part) && game.free) animate(part); }, delay);
      }
    }
    next += STEP; tick++;
  }
}
function stopJam() {
  clearInterval(timer); timer = null;
  for (const part of enabled) {
    hush(part);
    const button = buttons.get(part);
    button.setAttribute('aria-pressed','false'); button.classList.remove('band-pulse');
  }
  enabled.clear();
}
export function initJam() {
  const row = document.createElement('div'); row.id='band-stage';
  for (const part of PARTS) {
    const b = document.createElement('button');
    b.id='band-'+part; b.type='button'; b.setAttribute('aria-label',part+' band part');
    b.setAttribute('aria-pressed','false');
    for (const [state, name] of [['rest',sprites[part]],['play','sing_'+part]]) {
      const img = document.createElement('img'); img.alt=''; img.draggable=false; img.className=state;
      img.src='./art/valley/'+name+'.webp'; b.append(img);
    }
    buttons.set(part,b); row.append(b);
    b.onclick=()=>{
      cancelReplay();
      if (enabled.has(part)) { enabled.delete(part); hush(part); remember({part,rest:true}); }
      else { if (!audioReady()) return; enabled.add(part); }
      b.setAttribute('aria-pressed',String(enabled.has(part)));
      if (!enabled.size) stopJam();
      else if (!timer) { next=game.audio.currentTime+.015; tick=0; clock(); timer=setInterval(clock,35); }
    };
  }
  again=document.createElement('button');again.id='band-again';again.type='button';
  again.setAttribute('aria-label','Play that jam again');again.setAttribute('aria-pressed','false');
  again.disabled=true;again.onclick=startReplay;
  row.append(again);
  document.querySelector('#stage-scene').append(row);
  document.addEventListener('piano:free',e=>{ if (!e.detail.on) { stopJam(); resetTake(); } });
  document.addEventListener('piano:picker',()=>{stopJam();resetTake();});
  document.addEventListener('piano:reset',()=>{stopJam();resetTake();});
  // Nodes and scheduled times belong to one audio clock. Preserve the take
  // and selected players across an in-place audio restart.
  document.addEventListener('piano:audioclose',()=>{
    cancelReplay();
    buses.clear();
    next=0;
  });
  window.addEventListener('pagehide',()=>{cancelReplay();stopJam();});
  document.addEventListener('visibilitychange',()=>{ if (document.hidden) { cancelReplay(); stopJam(); } });
  window.addEventListener('blur',()=>{cancelReplay();stopJam();});
  document.querySelector('#mute').addEventListener('click',()=>{ if (game.muted) { cancelReplay(); for (const part of buses.keys()) hush(part); } });
}
