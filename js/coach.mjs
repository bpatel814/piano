import { SONGS } from '../song.mjs?v=faf7f7a';
import { game } from './state.mjs?v=faf7f7a';
import { dailyLine, learningOn, ownedLines, recordFor } from './learn_progress.mjs?v=faf7f7a';
import { teachingTip } from './together_tip.mjs?v=faf7f7a';
import { localDay } from './season.mjs?v=faf7f7a';

export function renderCoach(song) {
  const record=recordFor(song), lines=SONGS[song].phrases, owned=ownedLines(song);
  const target=dailyLine(song), title=SONGS[song].title;
  const progress=window.pianoLearning?.lineProgress?.(song,target);
  const week=document.getElementById('coach-week');
  const awards=new Map();
  for(const index of owned) {
    const first=record.gold[index].slice().sort()[0];
    awards.set(first,[...(awards.get(first)||[]),index+1]);
  }
  const today=new Date();
  const dates=Array.from({length:7},(_,i)=>new Date(today.getFullYear(),today.getMonth(),today.getDate()-6+i,12));
  const visibleDays=dates.map(date=>localDay(date));
  const lastGold=[...awards.keys()].filter(day=>day<=visibleDays[6]).sort().at(-1);
  let change='';
  if(lastGold) {
    const age=lastGold===visibleDays[6]?'today':lastGold===visibleDays[5]?'yesterday':'on '+new Date(lastGold+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
    const winners=awards.get(lastGold);
    change=', including '+(winners.length===1?'line ':'lines ')+winners.join(' and ')+' '+age;
  }
  let message;
  if(!learningOn()) message=title+' has '+owned.length+' of '+lines.length+' gold lines saved, and her turns before the glow are switched off.';
  else if(owned.length) message='She’s played '+owned.length+' of '+lines.length+' lines of '+title+' by herself'+change+'.';
  else if(progress?.best) message='In '+title+' she found '+progress.best+' of '+progress.total+' notes on line '+(target+1)+' before the glow.';
  else if(game.state.stage===1) message='She’s playing '+title+' in Magic play, where finding the glowing keys gives her a turn to try a line herself.';
  else message='She’s practicing line '+(target+1)+' of '+title+' and is working toward her first gold line.';
  document.getElementById('coach-summary').textContent=message;
  document.getElementById('coach-tip').textContent='Try today · '+teachingTip(song).tip;
  const played=visibleDays.filter(d=>record.days[d]?.[1]>0 || awards.has(d));
  week.setAttribute('aria-label',title+' practice on '+played.length+' of the last seven days');
  week.replaceChildren(...dates.map((date,i)=>{
    const key=visibleDays[i], dot=document.createElement('span');
    const practiced=played.includes(key), gold=awards.has(key);
    dot.toggleAttribute('data-played',practiced); dot.toggleAttribute('data-gold',gold);
    dot.title=date.toLocaleDateString(undefined,{month:'short',day:'numeric'})+' · '+(gold?'earned gold':practiced?'played':'no recorded play');
    dot.setAttribute('aria-label',dot.title);
    dot.append(document.createElement('i'),date.toLocaleDateString(undefined,{weekday:'short'}));
    return dot;
  }));
  const count=document.createElement('strong');
  count.textContent=played.length+' of 7 days';
  week.prepend(count);
}
