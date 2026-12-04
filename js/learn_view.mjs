import { renderCoach } from './coach.mjs?v=c1312d1';
import { initBeat } from './beat.mjs?v=c1312d1';
import { SONGS, SONG_ID, validPerformance } from '../song.mjs?v=c1312d1';
import { game } from './state.mjs?v=c1312d1';
import { replay } from './keepsake_voice.mjs?v=c1312d1';
import { personArt, setPersonArt } from './people.mjs?v=c1312d1';
import { copyActive, hints, refreshNextCue, startPiece } from './ladder.mjs?v=c1312d1';
import { dailyLine, enableLearning, hasSeenHelp, learningOn, lineProgress, ownedLines, recordFor } from './learn_progress.mjs?v=c1312d1';

const marker = {
  birthday:'./art/valley/candle-unlit.webp', twinkle:'./art/valley/star_hero.webp', jingle:'./art/songs/bell.webp',
  bus:'./art/songs/wheel.webp', lamb:'./art/songs/lamb.webp', anthem:'./art/songs/anthem-marigold.webp', spider:'./art/valley/squishy_spider_idle.webp',
};
const el = id => document.getElementById(id);
function badge(src) {
  const img = new Image(); img.alt=''; img.src=src; return img;
}
function token(song,p) {
  const shell=document.createElement('span');
  shell.className='line-token';
  shell.classList.toggle('owned',p.owned);
  if (song==='anthem' && p.best===0) {
    shell.classList.add('marigold-bud');
    shell.append(badge('./art/songs/anthem-marigold-bud.webp'));
    return shell;
  }
  shell.style.setProperty('--empty',Math.round(100*(1-p.best/p.total))+'%');
  const base=badge(marker[song]),fill=badge(marker[song]);
  fill.className='line-fill';shell.append(base,fill);
  return shell;
}
function marks() {
  const row=el('line-markers');
  row.hidden=!learningOn();
  const lines=SONGS[SONG_ID].phrases.map((_,i)=>lineProgress(SONG_ID,i));
  const signature=[SONG_ID,game.state.phrase,lines.map(p=>p.best).join()].join('/');
  if (row.dataset.lines!==signature) {
    row.dataset.lines=signature;
    row.replaceChildren(...lines.map((p,i)=>{
      const shell=token(SONG_ID,p);
      shell.classList.toggle('current',i===game.state.phrase);
      return shell;
    }));
  }
  for (const b of document.querySelectorAll('.song-choice')) {
    const song=b.dataset.song;
    const entries=SONGS[song].phrases.map((_,i)=>lineProgress(song,i));
    const wins=entries.filter(p=>p.owned).length;
    const best=entries.reduce((a,p)=>p.best/p.total>a.best/a.total?p:a,entries[0]);
    const stamp=[learningOn(),wins,best.best,best.total].join('/');
    if (b.dataset.progress===stamp) continue;
    b.dataset.progress=stamp; b.dataset.gold=wins;
    b.querySelector('.line-cover')?.remove();
    if (learningOn() && best.best) {
      const strip=document.createElement('span');
      strip.className='line-cover';
      strip.setAttribute('aria-hidden','true');
      strip.append(token(song,best));
      if (wins) {
        const count=document.createElement('b'); count.textContent=wins; strip.append(count);
      }
      b.append(strip);
    }
  }
}
function initTurnPicture() {
  const stage=el('stage'),bubble=document.createElement('div'), picture=new Image();
  bubble.id='turn-bubble'; bubble.hidden=true; bubble.setAttribute('aria-hidden','true'); picture.alt='';
  picture.src='./art/learn/your-turn.webp';
  bubble.append(picture);stage.append(bubble);
  let awardTimer, award=false;
  function place() {
    const person=document.querySelector('.anthem-listener,.sleigh-rider,.driver-seat .rider,.bedtime-host img') || el('birthday-guest-art');
    const r=person.getBoundingClientRect(), box=stage.getBoundingClientRect();
    const size=bubble.getBoundingClientRect();
    const x=r.left+r.width*.83, y=r.top+r.height*.14-size.height*.64;
    bubble.style.left=Math.max(8,Math.min(innerWidth-size.width-8,x))+'px';
    bubble.style.top=Math.max(Math.min(64,innerHeight*.12),Math.min(box.bottom-size.height-4,y))+'px';
  }
  function show() {
    const active=learningOn() && !game.free && !document.hidden &&
      !el('settings').open && !document.body.matches('.choosing,.free-play,[data-together="echo"]');
    const waiting=active && !game.state.complete && game.nextCue?.turn && !hasSeenHelp(game.state);
    stage.toggleAttribute('data-line-waiting',Boolean(waiting));
    bubble.hidden=!active || (award ? SONG_ID==='anthem' : !waiting);
    if (bubble.hidden) return;
    bubble.dataset.kind=award?'won':'invite';
    const src=award?marker[SONG_ID]:'./art/learn/your-turn.webp';
    if (picture.getAttribute('src')!==src) picture.src=src;
    place();
  }
  function stop() { clearTimeout(awardTimer);award=false;show(); }
  document.addEventListener('piano:lineowned',e=>{
    if (!e.detail.first || !learningOn()) return;
    clearTimeout(awardTimer);award=true;show();
    if (e.detail.song==='anthem' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      el('line-markers').children[e.detail.phrase]?.animate([
        {filter:'drop-shadow(0 0 5px #ffed99) brightness(1.14)'}, {filter:'none'},
      ],{duration:1050,easing:'ease-out'});
    }
    awardTimer=setTimeout(()=>{award=false;show();},2600);
  });
  for (const event of ['picker','free','songstart','reset']) document.addEventListener('piano:'+event,stop);
  document.addEventListener('piano:lineturn',show);
  el('settings').addEventListener('toggle',show);window.addEventListener('resize',show);
  document.addEventListener('visibilitychange',show);
  show();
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
  el('coach-week').dataset.song=song;
  renderCoach(song);
  const next=!learningOn()?'the usual cues are on':n===lines?'she can try a whole concert':
    record.ready?'today she gets first turn on line '+(dailyLine(song)+1):'she can follow the glow first';
  el('line-summary').textContent=SONGS[song].title+' has '+n+' of '+lines+' lines in gold, and '+next+'.';
  el('line-history').textContent='Right key on the first touch this week: '+weekStats(record.days,0)+'. Previous seven days: '+weekStats(record.days,7)+'.';
  const days=Object.keys(record.days).sort();
  el('line-days').textContent=days.length?'Played '+days.map(label).join(', ')+'.':'No play days yet.';
  el('line-dates').replaceChildren(...SONGS[song].phrases.map((_,i)=>{
    const item=document.createElement('li'), won=record.gold[i];
    const progress=window.pianoLearning?.lineProgress?.(song,i);
    item.textContent=won?.length?'Played independently since '+label(won.slice().sort()[0])+' ('+won.length+' '+(won.length===1?'day':'days')+').':
      progress?.best?'Found '+progress.best+' of '+progress.total+' notes before the glow in one try.':'Still learning.';
    if(progress?.recoveries) item.textContent+=' Found her way back '+progress.recoveries+(progress.recoveries===1?' time.':' times.');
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
  for(const event of ['lineprogress','lineowned','lineend','songend','songstart','picker','reset','free'])
    document.addEventListener('piano:'+event,refresh);
  document.addEventListener('piano:songstart',()=>{select.value=SONG_ID; if(el('settings').open) panel();});
  document.addEventListener('piano:songchoice',e=>{select.value=e.detail.song;});
  document.addEventListener('piano:picker',()=>{select.value=SONG_ID;});
  // A song scene may supply its own rider animation. React once using the onstage portrait otherwise.
  function notice(event,pose) {
    queueMicrotask(()=>{
      if(event.detail.handled || event.detail.song==='anthem' || document.body.matches('.choosing,.free-play,.celebrating')) return;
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
  refresh(); panel(); initTurnPicture(); initBeat();
}
