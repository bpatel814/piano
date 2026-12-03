import { SONGS, SONG_ID, validPerformance } from '../song.mjs?v=861ffae';
import { emit, songDetail } from './events.mjs?v=861ffae';
import { todayKey } from './state.mjs?v=861ffae';

const key = 'birthday-piano-x-lines-v1';
const isObject = v => v && typeof v === 'object' && !Array.isArray(v);
const isDay = value => typeof value==='string' && /^\d{4}-\d\d-\d\d$/.test(value) && !Number.isNaN(Date.parse(value));
function load() {
  try {
    const parsed = JSON.parse(localStorage.getItem(key));
    if (isObject(parsed) && parsed.v === 1 && isObject(parsed.songs)) {
      for (const [song,record] of Object.entries(parsed.songs)) {
        if (!Object.hasOwn(SONGS,song) || !isObject(record)) { delete parsed.songs[song]; continue; }
        record.gold=Object.fromEntries(Object.entries(record.gold || {}).filter(([i,days])=>
          SONGS[song].phrases[i] && Array.isArray(days) && days.length && days.every(isDay)));
        record.days=Object.fromEntries(Object.entries(record.days || {}).filter(([day,counts])=>
          isDay(day) && Array.isArray(counts) && counts.length===2 && counts.every(n=>Number.isSafeInteger(n)&&n>=0) && counts[0]<=counts[1]));
        // Round 2 saved a single invitation. Keep the line it would have offered.
        if (!isObject(record.lines)) {
          record.lines={};
          if (record.ready) {
            const target=SONGS[song].phrases.findIndex((_,i)=>(record.gold[i]?.length || 0)<2);
            record.lines[Math.max(0,target)]={ready:true};
          }
        }
        for (const name of ['first','latest'])
          if (!isDay(record[name]?.day) || !validPerformance(record[name]?.notes)) delete record[name];
      }
      return parsed;
    }
  } catch {}
  return {v:1, enabled:true, songs:{}};
}
let data = load();
const persist = () => { try { localStorage.setItem(key, JSON.stringify(data)); } catch {} };
export const learningOn = () => data.enabled !== false;
export function enableLearning(on) { data.enabled = on; abandonTake(); persist(); }
export function recordFor(song) {
  const entry = data.songs[song];
  if (isObject(entry) && isObject(entry.gold) && isObject(entry.days)) return entry;
  return data.songs[song] = {ready:false, gold:{}, days:{}, lines:{}};
}
export function ownedLines(song) {
  if (!Object.hasOwn(SONGS,song)) return [];
  const gold = recordFor(song).gold;
  return SONGS[song].phrases.flatMap((_,i) => Array.isArray(gold[i]) && gold[i].length ? [i] : []);
}
export function lineProgress(song, phrase) {
  const total=Object.hasOwn(SONGS,song)?SONGS[song].phrases[phrase]?.length:0;
  if (!total) return {best:0,total:0,ready:false,owned:false,recoveries:0,lastRecoveryDay:null};
  const record=recordFor(song), entry=record.lines[phrase], owned=Boolean(record.gold[phrase]?.length);
  const best=owned?total:Number.isInteger(entry?.best)?Math.max(0,Math.min(total,entry.best)):0;
  return {best,total,owned,ready:owned || entry?.ready===true,
    recoveries:Number.isSafeInteger(entry?.recoveries)?Math.max(0,entry.recoveries):0,
    lastRecoveryDay:isDay(entry?.lastRecoveryDay)?entry.lastRecoveryDay:null};
}
export function dailyLine(song) {
  const lines=SONGS[song].phrases.map((_,i)=>lineProgress(song,i));
  const ready=lines.findIndex(p=>p.ready && !p.owned);
  return ready>=0?ready:Math.max(0,lines.findIndex(p=>!p.owned));
}
export function isHerTurn(state) {
  return learningOn() && !state.complete && state.stage<=4 && !document.body.matches('[data-together="duet"]') &&
    lineProgress(SONG_ID,state.phrase).ready;
}

// A new phrase gives her time to look up at the person and back to the keys.
// Inside it, wait at least six seconds, or about 2½ of her recent note gaps.
let lastAdvance, gaps=[];
export function turnWait(state) {
  const sorted=[...gaps].sort((a,b)=>a-b);
  const typical=sorted[Math.floor(sorted.length/2)] || 2400;
  return Math.max(state.note===0?16000:6000, Math.min(16000,Math.round(typical*2.5)));
}

// Keep observations from this performance separate from permanent awards. A reopened partial
// line can finish as usual, but no unobserved notes can count as independent.
let line, take, resume=data.pending, shown = new Set(), missed = new Set();
const cursor = state => [SONG_ID,state.stage,state.phrase,state.note].join('/');
function restoreCursor(state) {
  if (!resume || resume.cursor!==cursor(state) || resume.day!==todayKey() ||
      resume.who!==songDetail().who || document.body.matches('.choosing')) return;
  if (isObject(resume.line) && Number.isInteger(resume.line.found) && Number.isInteger(resume.line.matched)) line=resume.line;
  const saved=resume.take;
  if (saved && validPerformance(saved.notes) && Number.isFinite(saved.lastTouch)) {
    const age=saved.notes.at(-1).ms + Math.max(0,Date.now()-saved.lastTouch);
    take={full:age<=600000,solo:saved.solo===true,notes:saved.notes,start:performance.now()-age,lastTouch:saved.lastTouch};
  }
  if (resume.shown) shown.add(cursor(state));
  if (resume.missed) missed.add(cursor(state));
  resume=null;
}
function saveCursor(state) {
  data.pending={cursor:cursor(state),day:todayKey(),who:songDetail().who,line,
    shown:shown.has(cursor(state)),missed:missed.has(cursor(state)),
    take:take?.full?{solo:take.solo,notes:take.notes,lastTouch:take.lastTouch}:null};
}
export function markShown(state) {
  if (!learningOn() || state.complete || document.body.matches('.choosing,.free-play')) return;
  restoreCursor(state);
  if (shown.has(cursor(state))) return;
  shown.add(cursor(state)); saveCursor(state); persist();
}
export function hasSeenHelp(state) { restoreCursor(state); return shown.has(cursor(state)); }
export function missedHere(state) { restoreCursor(state); return missed.has(cursor(state)); }
export function abandonTake(clearSaved=true) {
  line=take=null; lastAdvance=undefined; gaps=[]; shown.clear(); missed.clear();
  if (clearSaved) { resume=null; delete data.pending; persist(); }
}

export function observeTap(prior, keyPlayed, advanced, endsLine, next) {
  if (!learningOn()) return false;
  restoreCursor(prior);
  resume=null;
  const completed=next.complete;
  const day=todayKey(), song=SONG_ID, record=recordFor(song);
  const id=cursor(prior), firstTouch=!missed.has(id);
  const independent=!document.hidden && !document.body.matches('.choosing,[data-together="duet"]') &&
    (isHerTurn(prior) || prior.stage===4) && !hasSeenHelp(prior);
  const correct=keyPlayed===SONGS[song].phrases[prior.phrase][prior.note];
  if (!line || line.song!==song || line.phrase!==prior.phrase || line.stage!==prior.stage || line.day!==day)
    line={song,phrase:prior.phrase,stage:prior.stage,day,next:prior.note,found:0,matched:0};
  if (!take) take={full:prior.phrase===0 && prior.note===0, solo:true, notes:[], start:performance.now()};
  if (!Array.isArray(record.days[day])) record.days[day]=[0,0];
  if (firstTouch) {
    record.days[day][0] += Number(correct);
    record.days[day][1]++;
  }
  if (!correct) missed.add(id);
  const info=lineProgress(song,prior.phrase);
  const entry=isObject(record.lines[prior.phrase])?record.lines[prior.phrase]:(record.lines[prior.phrase]={});
  let changed=false;
  if (advanced && line.next===prior.note) {
    line.next++;
    // Guided mode only advances on the right key. Count first-touch matches
    // here so searching every key cannot qualify every line for a long wait.
    if (correct && (firstTouch || independent)) line.matched++;
    if (independent && correct) {
      line.found++;
      if (line.found>info.best) { entry.best=line.found; changed=true; }
      if (!firstTouch) {
        entry.recoveries=info.recoveries+1; entry.lastRecoveryDay=day; changed=true;
        emit('recovered',{...songDetail(),phrase:prior.phrase});
      }
    }
    const now=performance.now(), gap=now-lastAdvance;
    if (correct && gap>=350 && gap<=7000) { gaps.push(gap); if (gaps.length>5) gaps.shift(); }
    lastAdvance=now;
  }
  if (advanced && (!independent || !correct)) take.solo=false;
  const elapsed=Math.round(performance.now()-take.start);
  take.lastTouch=Date.now();
  if (take.notes.length<400 && elapsed<=600000) take.notes.push({key:keyPlayed,ms:elapsed});
  else take.full=false;
  if (endsLine) {
    // Let a child try this line after following most of it, in any starting step.
    if (!info.ready && line.matched>=Math.ceil(info.total*.7) && !document.body.matches('[data-together="duet"]')) {
      entry.ready=true; record.ready=true; changed=true;
      // "Jingle bells, jingle bells": the very next identical line is a natural
      // echo. Transfer an invitation to try it, never any notes or ownership.
      if (line.matched===info.total) {
        const nextPhrase=prior.phrase+1, melody=SONGS[song].phrases[prior.phrase];
        const repeat=SONGS[song].phrases[nextPhrase];
        if (repeat?.length===melody.length && repeat.every((n,j)=>n===melody[j]) && !lineProgress(song,nextPhrase).ready) {
          record.lines[nextPhrase]={...record.lines[nextPhrase],ready:true};
          emit('lineprogress',{...songDetail(),phrase:nextPhrase,...lineProgress(song,nextPhrase)});
        }
      }
    }
    if (line.found===info.total) {
      const wins=record.gold[prior.phrase] ||= [];
      const first=wins.length===0;
      if (!wins.includes(day)) wins.push(day);
      emit('lineowned',{...songDetail(),phrase:prior.phrase,first});
    }
    line=null;
  }
  if (changed) emit('lineprogress',{...songDetail(),phrase:prior.phrase,...lineProgress(song,prior.phrase)});
  const unaided=Boolean(completed && take.full && take.solo);
  if (completed && take.full) {
    const notes=validPerformance(take.notes);
    if (notes) {
      record.latest={day,notes};
      record.first ||= record.latest;
    }
  }
  if (completed) delete data.pending; else saveCursor(next);
  persist();
  return unaided;
}
document.addEventListener('piano:picker',abandonTake);
document.addEventListener('piano:reset',()=>{
  abandonTake(); data.songs={}; persist();
});
window.pianoLearning = {ownedLines,lineProgress};
