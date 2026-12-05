import { SONGS, SONG_ID, validPerformance } from '../song.mjs?v=32622b4';
import { emit, songDetail } from './events.mjs?v=32622b4';
import { todayKey } from './state.mjs?v=32622b4';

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
// Step 2 (Glow follow) fades the glow line by line, the way a teacher waits a moment before pointing.
// A line new to her glows at once. Each clean play of a line lets its glow wait a little longer next time
// (half-second steps, up to 3 s), so a key she remembers can be pressed before it lights. Those notes fill the
// line's marker, and a whole line of them is gold. Clean following alone takes the wait to 1.5 s; going further
// needs her to find keys herself. Waiting for the glow halves the next wait in that line, and a wrong key brings
// the glow 0.6 s later, so she is never left guessing. Magic play, Follow the friend and By heart keep their cues.
export const FADE=Object.freeze({step:500, max:3000, free:1500, grace:400, floor:400, afterMiss:600});
const clampLead=n=>Math.max(0,Math.min(FADE.max,Math.round(n/100)*100));
export function lineLead(song, phrase) {
  if (!Object.hasOwn(SONGS,song) || !SONGS[song].phrases[phrase]) return 0;
  const entry=recordFor(song).lines[phrase];
  if (Number.isFinite(entry?.lead)) return clampLead(entry.lead);
  // Saves from before the fade: a gold line starts in the middle, a line she followed once starts one step in.
  const p=lineProgress(song,phrase);
  return p.owned?FADE.free:p.ready?FADE.step:0;
}
export function fadeOn(state) {
  return learningOn() && state.stage===2 && !state.complete && !document.body.matches('[data-together="duet"]');
}

// Keep observations from this performance separate from permanent awards. A reopened partial
// line can finish as usual, but no unobserved notes can count as independent.
let line, take, run, resume=data.pending, shown = new Set(), missed = new Set();
const waits=new Map(), shownAt=new Map();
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
// noGrace: a glow brought by a wrong key gives no "already reaching" allowance.
export function markShown(state, noGrace=false) {
  if (!learningOn() || state.complete || document.body.matches('.choosing,.free-play')) return;
  restoreCursor(state);
  if (shown.has(cursor(state))) return;
  shown.add(cursor(state)); shownAt.set(cursor(state),noGrace?-Infinity:performance.now()); saveCursor(state); persist();
}
export function hasSeenHelp(state) { restoreCursor(state); return shown.has(cursor(state)); }
export function missedHere(state) { restoreCursor(state); return missed.has(cursor(state)); }
// How long the step-2 glow waits on this note. Zero once she has been shown it (after a reload or a miss).
export function glowWait(state) {
  if (!fadeOn(state)) return 0;
  restoreCursor(state);
  const id=cursor(state);
  if (shown.has(id)) return 0;
  const lineId=[SONG_ID,state.stage,state.phrase].join('/');
  if (run?.id!==lineId) run={id:lineId,wait:lineLead(SONG_ID,state.phrase)};
  waits.set(id,run.wait);
  return run.wait;
}
export function abandonTake(clearSaved=true) {
  line=take=run=null; shown.clear(); missed.clear(); waits.clear(); shownAt.clear();
  if (clearSaved) { resume=null; delete data.pending; persist(); }
}

export function observeTap(prior, keyPlayed, advanced, endsLine, next) {
  if (!learningOn()) return false;
  restoreCursor(prior);
  resume=null;
  const completed=next.complete;
  const day=todayKey(), song=SONG_ID, record=recordFor(song);
  const id=cursor(prior), firstTouch=!missed.has(id), fading=fadeOn(prior);
  const since=shown.has(id)?(shownAt.has(id)?performance.now()-shownAt.get(id):Infinity):-1;
  // Step 2: pressed before the glow lit, or so soon after that she was already reaching for the key.
  // Steps 3 and 4: pressed before the friend called or the glow came.
  const beforeCue=fading?(waits.get(id)||0)>0 && since<=FADE.grace:prior.stage>=3 && !shown.has(id);
  const independent=!document.hidden && !document.body.matches('.choosing,[data-together="duet"]') && beforeCue;
  const correct=keyPlayed===SONGS[song].phrases[prior.phrase][prior.note];
  if (!line || line.song!==song || line.phrase!==prior.phrase || line.stage!==prior.stage || line.day!==day)
    line={song,phrase:prior.phrase,stage:prior.stage,day,next:prior.note,from:prior.note,found:0,matched:0,misses:0};
  if (!take) take={full:prior.phrase===0 && prior.note===0, solo:true, notes:[], start:performance.now()};
  if (!Array.isArray(record.days[day])) record.days[day]=[0,0];
  if (firstTouch) {
    record.days[day][0] += Number(correct);
    record.days[day][1]++;
  }
  if (!correct) missed.add(id);
  const info=lineProgress(song,prior.phrase), lead=lineLead(song,prior.phrase);
  const entry=isObject(record.lines[prior.phrase])?record.lines[prior.phrase]:(record.lines[prior.phrase]={});
  let changed=false;
  if (advanced && line.next===prior.note) {
    line.next++;
    // Guided mode only advances on the right key. Count first-touch matches
    // here so searching every key cannot qualify every line for a long wait.
    if (correct && (firstTouch || independent)) line.matched++;
    if (independent && correct) {
      line.found++;
      if (fading) emit('notefound',{...songDetail(),phrase:prior.phrase,note:prior.note,key:keyPlayed});
      if (line.found>info.best) { entry.best=line.found; changed=true; }
      if (!firstTouch) {
        entry.recoveries=info.recoveries+1; entry.lastRecoveryDay=day; changed=true;
        emit('recovered',{...songDetail(),phrase:prior.phrase});
      }
    } else if (correct && !firstTouch) line.misses=(line.misses||0)+1;
    // Inside the line: a note she found keeps the full wait; a note she waited for halves the next one.
    if (fading && correct && run?.id===[song,prior.stage,prior.phrase].join('/'))
      run.wait=independent?lead:run.wait/2<FADE.floor?0:Math.round(run.wait/2);
  }
  if (advanced && (!independent || !correct)) take.solo=false;
  const elapsed=Math.round(performance.now()-take.start);
  take.lastTouch=Date.now();
  if (take.notes.length<400 && elapsed<=600000) take.notes.push({key:keyPlayed,ms:elapsed});
  else take.full=false;
  if (endsLine) {
    // A line she has followed through mostly on the first touch is "ready" (Grown-ups and older saves read it).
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
    // Between plays: a clean line lets the glow wait half a second longer next time. Past 1.5 s that
    // takes keys she found herself (a third of the line); waiting through a long wait brings it back,
    // and two misses bring it a second sooner.
    if (fading && line.from===0) {
      const misses=line.misses||0;
      let next=lead;
      if (misses>=2) next=lead-1000;
      // Finding a third of the line herself shows she knows it, even with one slip.
      else if (line.found*3>=info.total || (!misses && lead<FADE.free)) next=lead+FADE.step;
      else if (!misses && !line.found && lead>FADE.free) next=lead-FADE.step;
      entry.lead=clampLead(next);
      // "Jingle bells, jingle bells": an identical next line she has not tried yet starts at the same wait.
      const melody=SONGS[song].phrases[prior.phrase], repeat=SONGS[song].phrases[prior.phrase+1];
      if (!misses && repeat?.length===melody.length && repeat.every((n,j)=>n===melody[j]) &&
          !Number.isFinite(record.lines[prior.phrase+1]?.lead))
        record.lines[prior.phrase+1]={...record.lines[prior.phrase+1],lead:Math.max(lineLead(song,prior.phrase+1),entry.lead)};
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
window.pianoLearning = {ownedLines,lineProgress,lineLead};
