import { SONGS, SONG_ID, chordFor } from '../song.mjs?v=66437af';
import { audioReady, sound, sfx } from './audio.mjs?v=66437af';
import { beatSound } from './beat_sound.mjs?v=66437af';
import { personArt, displayName } from './people.mjs?v=66437af';
import { game } from './state.mjs?v=66437af';
import { observeForTip, clearTips, showTeachingTip } from './together_tip.mjs?v=66437af';

const preference = 'birthday-piano-x-together-mode';
const modes = ['solo','duet','echo'];
const el = id => document.getElementById(id);
const art = name => './art/together/' + name + '.webp';
const who = () => el('who').value;
const live = () => !document.hidden && !el('settings').open && !game.free &&
  !game.state.complete && !game.practiceFinished && !document.body.matches('.choosing,.celebrating');
const nextNote = () => SONGS[SONG_ID].phrases[game.state.phrase]?.[game.state.note] || 'G4';
const matchedWindow = 210;
let mode = 'solo', turn = 'show', phrase = [], index = 0;
let child, parent, matches = 0, finishTimer, graceTimer, animation;
let initialized = false;

function makePictureButton(id, label, src) {
  const button = document.createElement('button');
  button.type = 'button'; button.id = id; button.setAttribute('aria-label', label);
  const img = new Image(); img.alt = ''; img.draggable = false; img.src = src;
  button.append(img); return button;
}
function pulse(button) {
  for (const running of button.getAnimations()) running.cancel();
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    button.animate([{scale:'.91'},{scale:'1.04'},{scale:'1'}],{duration:230});
  }
}
function playBass(note, fifth) {
  if (game.muted || !audioReady()) return;
  const chord = [...chordFor(note)];
  if (fifth) chord[0] *= 1.5;
  beatSound(game.audio, game.master, game.audio.currentTime, 0, 1, chord, .32);
}
function partnerAccent() {
  if (!parent || !child || Math.abs(parent.time-child.time) > matchedWindow) return;
  const note = child.note;
  child = parent = null;
  el('together-rail').dataset.matches = String(++matches);
  if (!game.muted && audioReady()) beatSound(game.audio,game.master,game.audio.currentTime,3,2,chordFor(note),.35);
  const guest = document.querySelector('.sleigh-basket,.driver-seat') || document.querySelector('.sleigh-rider') || el('birthday-guest-art');
  // A song can paint its ordinary note reaction after dispatching the note event.
  queueMicrotask(()=>{
    if (!guest?.isConnected || mode!=='duet' || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    animation?.cancel();
    animation = guest.animate([{translate:'0 0',rotate:'0deg'},{translate:'0 -13%',rotate:'-5deg'},
      {translate:'0 -5%',rotate:'4deg'},{translate:'0 0',rotate:'0deg'}],{duration:390});
  });
  el('together-spark').hidden = false;
  clearTimeout(finishTimer);
  finishTimer = setTimeout(()=>{el('together-spark').hidden = true;},420);
}
function bass(button, fifth) {
  const now = performance.now();
  if (mode !== 'duet' || (!live() && !(child && now-child.time<=matchedWindow && !el('settings').open))) return;
  const note = child && now-child.time<=matchedWindow ? child.note : nextNote();
  playBass(note, fifth);
  parent = {time:now};
  pulse(button); partnerAccent();
}
function railControl(button, press) {
  button.addEventListener('pointerdown',event=>{
    if (event.button !== 0 || (event.pointerType === 'touch' && Math.max(event.width,event.height)>90)) return;
    event.preventDefault(); press();
  });
  button.addEventListener('click',event=>{ if (event.detail===0) press(); });
}
function resetEcho() {
  phrase = []; index = 0; turn = 'show';
  document.querySelectorAll('.together-next').forEach(key=>key.classList.remove('together-next'));
}
function echoView() {
  const pass = el('together-pass'), pose = turn === 'five' || turn === 'done' ? 'cheer' : 'wave';
  const active = turn === 'show' ? 'Daddy' : 'Rayna';
  el('together-rail').dataset.turn=turn;
  document.body.classList.toggle('together-copy',turn==='copy');
  pass.setAttribute('aria-label', turn === 'show' ? 'Pass the line to Rayna' : 'Start a new line with Daddy');
  pass.disabled = turn === 'show' && phrase.length < 2;
  pass.hidden = turn === 'five' || turn === 'done';
  el('together-turn').src=personArt(active);
  el('together-turn').alt=displayName(active) + ' plays now';
  const beads = el('together-beads');
  beads.replaceChildren(...phrase.map((note,i)=>{
    const bead=document.createElement('i');
    bead.classList.toggle('copied',turn !== 'show' && i < index);
    return bead;
  }));
  el('together-five').hidden = turn !== 'five' && turn !== 'done';
  document.body.classList.toggle('together-five-up', !el('together-five').hidden);
  el('together-five').disabled = turn !== 'five';
  el('together-five').setAttribute('aria-label','High five ' + displayName(who()));
  el('together-five').dataset.personId=who();
  el('together-host').src=personArt(who(),pose);
  el('together-palm').src=art(turn === 'done' ? 'touch' : 'palm');
  el('together-turn').hidden = mode !== 'echo';
}
function passLine() {
  if (!live() || mode!=='echo') return;
  if (turn === 'show' && phrase.length >= 2) {
    turn = 'copy'; index = 0;
    const guest = document.querySelector('.sleigh-rider,.driver-seat .rider') || el('birthday-guest-art');
    if (guest) pulse(guest);
  } else if (turn === 'copy') resetEcho();
  echoView();
}
export function consumeEchoKey(key) {
  if (!initialized || mode!=='echo' || !live()) return false;
  if (turn==='done' || turn==='five') return true;
  sound(key);
  if (turn==='show') {
    phrase.push(key);
    if (phrase.length>=12) passLine();
  } else if (key===phrase[index]) {
    document.querySelector('.together-next')?.classList.remove('together-next');
    if (++index===phrase.length) turn='five';
  } else {
    document.querySelector('#keys [data-note="'+phrase[index]+'"]')?.classList.add('together-next');
  }
  echoView();
  return true;
}
function refresh() {
  if (!initialized) return;
  const lastPair = mode==='duet' && child && game.state.complete && !el('settings').open &&
    !document.hidden && !document.body.matches('.choosing') && performance.now()-child.time <= matchedWindow;
  const open = mode !== 'solo' && (live() || lastPair);
  el('together-rail').hidden=!open;
  if (!open || !game.state.complete) {
    el('together-rail').style.removeProperty('top');
    el('together-rail').style.removeProperty('height');
    el('together-rail').style.removeProperty('bottom');
  }
  document.body.classList.toggle('together-playing',open);
  el('together-roots').hidden=mode!=='duet';
  el('together-echo').hidden=mode!=='echo';
  el('together-dad').src=personArt('Daddy');
  if (mode==='echo' && open) echoView(); else {
    el('together-five').hidden=true;
    document.body.classList.toggle('together-five-up',false);
    document.body.classList.toggle('together-copy',false);
  }
}
function clearRound() {
  child=parent=null; matches=0;
  clearTimeout(graceTimer);
  el('together-rail').dataset.matches='0';
  clearTimeout(finishTimer); el('together-spark').hidden=true;
  animation?.cancel(); resetEcho(); refresh();
}
function selectMode(value, persist=true) {
  mode=modes.includes(value) ? value : 'solo';
  document.body.dataset.together=mode;
  el('together-mode').value=mode;
  if (persist) { try {localStorage.setItem(preference,mode);} catch {} }
  clearRound(); showTeachingTip();
}
export function initTogether() {
  const panel=document.createElement('details');
  panel.id='together-panel';
  panel.innerHTML='<summary>Play together</summary><label>At the piano <select id="together-mode"><option value="solo">Rayna plays</option><option value="duet">Play a duet</option><option value="echo">My turn, your turn</option></select></label>'+
    '<p>For a duet, tap a low drum on the left as Rayna plays the tune. Two touches in time bring in the band.</p>'+
    '<p>To trade turns, play two to twelve keys and tap the hand. Let Rayna copy your line and give your guest a high five.</p>'+
    '<h4>Try this today</h4><p id="together-tip"></p><h4>On a real piano</h4><p id="together-paper"></p><a href="./strip.html" target="_blank" rel="noopener">Open the printable friend strip</a>';
  el('songbook-section').before(panel);
  const rail=document.createElement('aside');
  rail.id='together-rail'; rail.hidden=true; rail.setAttribute('aria-label','Play together');
  rail.innerHTML='<div id="together-roots"><img id="together-dad" alt="Daddy plays the low drums"><img hidden id="together-spark" src="./art/valley/music-note.png" alt="The band joined"></div>'+
    '<div id="together-echo"><img id="together-turn" alt=""><span aria-hidden="true" id="together-beads"></span></div>';
  document.querySelector('.play-area').append(rail);
  el('together-turn').src=personArt('Daddy');
  for (const [id,fifth] of [['low',false],['high',true]]) {
    const button=makePictureButton('together-'+id,fifth?'Daddy’s fifth':'Daddy’s bass',art(id));
    el('together-roots').append(button); railControl(button,()=>bass(button,fifth));
  }
  const pass=makePictureButton('together-pass','Pass the line to Rayna',art('palm'));
  el('together-echo').append(pass); pass.onclick=passLine;
  const five=makePictureButton('together-five','High five',art('palm'));
  five.firstChild.id='together-palm'; five.hidden=true;
  const host=new Image();host.id='together-host';host.alt='';host.src=personArt(who(),'cheer');five.prepend(host);
  document.querySelector('main').append(five);
  five.onclick=()=>{
    if(mode!=='echo'||!live()||turn!=='five') return;
    turn='done'; sfx('light'); echoView();
    clearTimeout(finishTimer); finishTimer=setTimeout(()=>{resetEcho(); refresh();},1050);
  };
  initialized=true;
  el('together-mode').onchange=event=>selectMode(event.target.value);
  let saved;try {saved=localStorage.getItem(preference);} catch {}
  selectMode(saved,false);
  el('settings').addEventListener('toggle',()=>{child=parent=null; refresh(); if(el('settings').open)showTeachingTip();});
  document.addEventListener('piano:note',({detail})=>{
    observeForTip(detail);
    if (mode!=='duet') return;
    game.wholeSongEvidence=false;
    child=detail.correct && detail.advanced ? {note:detail.key,time:performance.now()} : null;
    if (child && game.state.complete) {
      // The finale moves the keyboard immediately. Keep Daddy's last physical target under his finger.
      const rail=el('together-rail'), bounds=rail.getBoundingClientRect();
      rail.style.top=bounds.top+'px'; rail.style.height=bounds.height+'px'; rail.style.bottom='auto';
    }
    partnerAccent();
  });
  for (const name of ['songstart','picker','free']) document.addEventListener('piano:'+name,()=>queueMicrotask(clearRound));
  document.addEventListener('piano:songend',()=>{
    queueMicrotask(refresh);
    clearTimeout(graceTimer);
    graceTimer=setTimeout(refresh,matchedWindow + 5);
  });
  document.addEventListener('piano:season',refresh);
  document.addEventListener('piano:reset',()=>{clearTips();selectMode('solo');});
  document.addEventListener('visibilitychange',()=>{if(document.hidden){clearRound();}else refresh();});
  // Picking a guest can finish after songstart. The keyboard becomes live when the curtain lifts.
  new MutationObserver(refresh).observe(document.body,{attributes:true,attributeFilter:['class']});
}
