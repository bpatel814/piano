import { SONGS, SONG_ID } from '../song.mjs?v=f2761dd';
import { lineProgress, ownedLines, recordFor } from './learn_progress.mjs?v=f2761dd';
import { teachingTip } from './together_tip.mjs?v=f2761dd';
import { localDay } from './season.mjs?v=f2761dd';

const hill = ['birthday','jingle','twinkle','anthem'];
const names = {birthday:'Happy Birthday',jingle:'Jingle Bells',twinkle:'Twinkle',anthem:'Jana Gana Mana'};
const byId = id => document.getElementById(id);
const seenKey = 'birthday-piano-x-coach-seen-v1';
let previous = {}, weeklyNote = '', wired = false;

function overview(song) {
  const record = recordFor(song);
  const lines = SONGS[song].phrases.map((_,i) => lineProgress(song,i));
  const earned = lines.reduce((n,line) => n + (line.bites || 0),0);
  const awards = lines.flatMap((line,i) => [
    ...(record.gold[i]?.length ? [{day:record.gold[i].slice().sort()[0],line:i,whole:true}] : []),
    ...(line.lastBiteDay ? [{day:line.lastBiteDay,line:i,whole:false}] : []),
  ]).sort((a,b) => b.day.localeCompare(a.day) || Number(b.whole)-Number(a.whole));
  return {song, lines, earned, gold:ownedLines(song).length, award:awards[0], record};
}

function wire() {
  wired = true;
  document.addEventListener('piano:coachopen', () => {
    try { previous = JSON.parse(localStorage.getItem(seenKey)) || {}; } catch { previous = {}; }
    const select = byId('line-progress-song');
    const current = select.value || SONG_ID;
    const rows = Object.keys(SONGS).map(overview);
    const isNew = r => r.gold > (previous[r.song]?.gold || 0) || r.earned > (previous[r.song]?.earned || 0);
    const changed = rows.filter(r => r.award).sort((a,b) => b.award.day.localeCompare(a.award.day)
      || Number(isNew(b))-Number(isNew(a))
      || Number(b.song===current)-Number(a.song===current));
    if (changed.length) select.value = changed[0].song;
    select.dispatchEvent(new Event('change'));
    try {
      localStorage.setItem(seenKey, JSON.stringify(Object.fromEntries(rows.map(r => [r.song,{gold:r.gold,earned:r.earned}]))));
    } catch {}
  });
  byId('coach-copy').onclick = async () => {
    try { await navigator.clipboard.writeText(weeklyNote); byId('line-listening').textContent='Copied her week.'; }
    catch { byId('line-listening').textContent=weeklyNote; }
  };
  document.addEventListener('piano:reset',()=>{ previous={}; try{localStorage.removeItem(seenKey);}catch{} });
}

export function renderCoach(song) {
  if (!wired) wire();
  const rows = hill.map(overview), selected = rows.find(r=>r.song===song) || overview(song);
  const title = names[song] || SONGS[song].title;
  const now = new Date();
  const days = Array.from({length:7},(_,i)=>localDay(new Date(now.getFullYear(),now.getMonth(),now.getDate()-6+i,12)));
  const a = selected.award;
  const when = day => day===days[6]?'today':day===days[5]?'yesterday':'on '+new Date(day+'T12:00:00').toLocaleDateString(undefined,{month:'short',day:'numeric'});
  const message = a ? a.whole
    ? 'She earned line '+(a.line+1)+' of '+title+' '+when(a.day)+'.'
    : 'She found a short part of line '+(a.line+1)+' of '+title+' '+when(a.day)+'.'
    : Object.keys(selected.record.days).length
      ? 'She’s practicing '+title+'. Her first short part is still ahead.'
      : 'Start '+title+' together. Her first finds will appear here.';
  byId('coach-summary').textContent=message;
  const select = byId('line-progress-song');
  byId('coach-songs').replaceChildren(...rows.map(r=>{
    const b=document.createElement('button'), img=new Image(), label=document.createElement('span'), count=document.createElement('small');
    b.type='button'; b.setAttribute('aria-pressed',String(r.song===song)); img.src=SONGS[r.song].picture;img.alt='';
    label.textContent=names[r.song];count.textContent=r.gold+' / '+r.lines.length+' lines';
    const prior=previous[r.song];
    if (prior && r.gold>prior.gold) count.textContent+=' · new line';
    else if (prior && r.earned>prior.earned) count.textContent+=' · new part';
    b.append(img,label,count);
    b.onclick=()=>{select.value=r.song;select.dispatchEvent(new Event('change'));byId('coach-songs').querySelector('[aria-pressed=true]')?.focus({preventScroll:true});};
    return b;
  }));
  const tip=teachingTip(song);
  byId('coach-tip').textContent='Try together · '+tip.tip;
  const records=Object.keys(SONGS).map(recordFor);
  const active=days.filter(day=>records.some(r=>r.days[day]?.[1]>0));
  const newLines=records.reduce((n,r)=>n+Object.values(r.gold).filter(entries=>days.includes(entries.slice().sort()[0])).length,0);
  const week=byId('coach-week');
  const summary='Played on '+active.length+' of the last 7 days and earned '+newLines+' new gold '+(newLines===1?'line':'lines')+'.';
  week.setAttribute('aria-label',summary);
  week.replaceChildren(...days.map(day=>{
    const dot=document.createElement('span');dot.toggleAttribute('data-played',active.includes(day));
    dot.append(document.createElement('i'),new Date(day+'T12:00:00').toLocaleDateString(undefined,{weekday:'short'}));return dot;
  }));
  const text=document.createElement('strong');text.textContent='This week · '+active.length+' of 7 days';week.prepend(text);
  weeklyNote=[summary,rows.filter(r=>r.gold).map(r=>names[r.song]+' '+r.gold+'/'+r.lines.length+' gold lines').join(' · '),tip.tip].filter(Boolean).join('\n');
}
