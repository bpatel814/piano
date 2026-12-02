import { initBeat } from './beat.mjs?v=4a09ef9';
import { SONGS, SONG_ID, validPerformance } from '../song.mjs?v=4a09ef9';
import { game } from './state.mjs?v=4a09ef9';
import { replay } from './keepsake_voice.mjs?v=4a09ef9';
import { personArt, setPersonArt } from './people.mjs?v=4a09ef9';
import { copyActive, hints, refreshNextCue, startPiece } from './ladder.mjs?v=4a09ef9';
import { dailyLine, enableLearning, learningOn, ownedLines, recordFor } from './learn_progress.mjs?v=4a09ef9';

const marker = {
  birthday:'./art/valley/candle-unlit.webp', twinkle:'./art/valley/star_hero.webp', jingle:'./art/songs/bell.webp',
  bus:'./art/songs/wheel.webp', lamb:'./art/songs/lamb.webp', spider:'./art/valley/squishy_spider_idle.webp',
};
const el = id => document.getElementById(id);
function badge(song) {
  const img = new Image(); img.alt=''; img.src=marker[song]; return img;
}
function marks() {
  const row=el('line-markers'), gold=ownedLines(SONG_ID);
  row.hidden=!learningOn() || (!gold.length && game.state.stage===1);
  const target=dailyLine(SONG_ID);
  const signature=[SONG_ID,gold.join(),target].join('/');
  if (row.dataset.lines!==signature) {
    row.dataset.lines=signature;
    row.replaceChildren(...SONGS[SONG_ID].phrases.map((_,i)=>{
      const img=badge(SONG_ID);
      img.classList.toggle('owned',gold.includes(i));
      img.classList.toggle('current',i===target);
      return img;
    }));
  }
  for (const b of document.querySelectorAll('#song-choices [data-song]')) {
    const song=b.dataset.song, wins=ownedLines(song);
    const count=learningOn()?wins.length:0;
    if (Number(b.dataset.gold || 0)===count) continue;
    b.dataset.gold=count;
    b.querySelector('.line-cover')?.remove();
    if (count) {
      const strip=document.createElement('span');
      strip.className='line-cover';
      strip.append(...wins.map(()=>badge(song))); b.append(strip);
    }
  }
}
const label=day=>new Date(day+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric',year:'numeric'});
function weekStats(days, ago) {
  const today=new Date(); today.setHours(0,0,0,0);
  const start=new Date(today), end=new Date(today);
  start.setDate(start.getDate()-6-ago); end.setDate(end.getDate()+1-ago);
  let right=0,total=0;
  for (const [day,counts] of Object.entries(days)) {
    const date=new Date(day+'T12:00:00');
    if (date>=start && date<end) { right+=counts[0];total+=counts[1]; }
  }
  return total ? right+' of '+total+' ('+Math.round(100*right/total)+'%)' : 'no notes played';
}
function panel() {
  const song=el('line-progress-song').value, record=recordFor(song), lines=SONGS[song].phrases.length;
  const n=ownedLines(song).length;
  el('line-overview').textContent='· '+SONGS[song].title+' · '+n+' of '+lines+' gold';
  const next=!learningOn()?'the usual cues are on':n===lines?'she can try a whole concert':
    record.ready?'today she gets first turn on line '+(dailyLine(song)+1):'she can follow the glow first';
  el('line-summary').textContent=SONGS[song].title+' has '+n+' of '+lines+' lines in gold, and '+next+'.';
  el('line-history').textContent='Right key on the first touch this week: '+weekStats(record.days,0)+'. Previous seven days: '+weekStats(record.days,7)+'.';
  const days=Object.keys(record.days).sort();
  el('line-days').textContent=days.length?'Played '+days.map(label).join(', ')+'.':'No play days yet.';
  el('line-dates').replaceChildren(...SONGS[song].phrases.map((_,i)=>{
    const item=document.createElement('li'), won=record.gold[i];
    item.textContent=won?.length?'Played independently since '+label(won[0])+' ('+won.length+' '+(won.length===1?'day':'days')+').':'Still learning.';
    return item;
  }));
  for (const [id,field] of [['line-then','first'],['line-now','latest']]) {
    const button=el(id), sample=record[field];
    button.disabled=!validPerformance(sample?.notes);
    button.textContent=(field==='first'?'Then':'Now')+(sample?' · '+label(sample.day):'');
  }
}

export function initLineView() {
  const row=document.createElement('div');
  row.id='line-markers'; row.dataset.partyObstacle=''; row.setAttribute('aria-hidden','true');
  document.querySelector('#stage').append(row);
  const select=el('line-progress-song'), toggle=el('line-learning-on');
  for (const [song,meta] of Object.entries(SONGS)) select.add(new Option(meta.title,song));
  select.value=SONG_ID;
  toggle.checked=learningOn();
  let stop, playing;
  function stopTake() { stop?.(); stop=null; playing=null; el('line-listening').textContent=''; }
  function play(field) {
    const active=playing===field;
    stopTake(); if(active) return;
    const sample=recordFor(select.value)[field];
    if (!validPerformance(sample?.notes)) return;
    playing=field;
    el('line-listening').textContent='Playing '+(field==='first'?'her first take':'her latest take')+'. Tap again to stop.';
    stop=replay(sample.notes,()=>{},stopTake,{muted:game.muted,volume:game.volume});
  }
  el('line-then').onclick=()=>play('first');
  el('line-now').onclick=()=>play('latest');
  select.onchange=()=>{stopTake(); panel();};
  el('settings').addEventListener('toggle',()=>{if(el('settings').open) panel(); else stopTake();});
  document.addEventListener('visibilitychange',()=>{if(document.hidden)stopTake();});
  toggle.onchange=()=>{
    enableLearning(toggle.checked); hints(); refreshNextCue();
    if(copyActive())startPiece();
    marks(); panel();
  };
  function refresh() { marks(); if(el('settings').open) panel(); }
  for(const event of ['lineowned','lineend','songend','songstart','picker','reset','free'])
    document.addEventListener('piano:'+event,refresh);
  document.addEventListener('piano:songstart',()=>{select.value=SONG_ID;});
  // A song scene may supply its own rider animation. React once using the onstage portrait otherwise.
  function notice(event,pose) {
    queueMicrotask(()=>{
      if(event.detail.handled || document.body.matches('.choosing,.free-play,.celebrating')) return;
      const img=document.querySelector('.sleigh-rider,.driver-seat .rider') || el('birthday-guest-art');
      const who=event.detail.who, picture=personArt(who,pose);
      img.src=picture;
      if(!matchMedia('(prefers-reduced-motion:reduce)').matches) img.animate([{translate:'0 0'},{translate:'0 -6%'},{translate:'0 0'}],{duration:450});
      setTimeout(()=>{
        if(img.isConnected && img.dataset.personId===who && img.getAttribute('src')===picture)
          setPersonArt(img,who,img.dataset.personPose || 'wave');
      },690);
    });
  }
  document.addEventListener('piano:lineowned',e=>notice(e,'cheer'));
  document.addEventListener('piano:recovered',e=>notice(e,'clap'));
  refresh(); panel(); initBeat();
}
