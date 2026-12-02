import { SONGS, SONG_ID, validPerformance } from '../song.mjs?v=4a09ef9';
import { emit, songDetail } from './events.mjs?v=4a09ef9';
import { todayKey } from './state.mjs?v=4a09ef9';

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
  return data.songs[song] = {ready:false, gold:{}, days:{}};
}
export function ownedLines(song) {
  if (!Object.hasOwn(SONGS,song)) return [];
  const gold = recordFor(song).gold;
  return SONGS[song].phrases.flatMap((_,i) => Array.isArray(gold[i]) && gold[i].length ? [i] : []);
}
export function dailyLine(song, day = todayKey()) {
  const gold = recordFor(song).gold;
  const next = SONGS[song].phrases.findIndex((_,i) => !Array.isArray(gold[i]) || gold[i].filter(d=>d < day).length < 2);
  return next < 0 ? 0 : next;
}
export function isHerTurn(state) {
  if (!learningOn() || state.complete || state.stage < 2 || !recordFor(SONG_ID).ready) return false;
  return dailyLine(SONG_ID) === state.phrase || ownedLines(SONG_ID).length === SONGS[SONG_ID].phrases.length;
}

// Keep observations from this performance separate from permanent awards. A reopened partial
// line can finish as usual, but no unobserved notes can count as independent.
let line, take, resume=data.pending, shown = new Set(), missed = new Set();
const cursor = state => [SONG_ID,state.stage,state.phrase,state.note].join('/');
function restoreCursor(state) {
  if (!resume || resume.cursor!==cursor(state) || resume.day!==todayKey() ||
      resume.who!==songDetail().who || document.body.matches('.choosing')) return;
  if (isObject(resume.line)) line=resume.line;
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
export function abandonTake(clearSaved=true) {
  line=take=null; shown.clear(); missed.clear();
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
    line={song,phrase:prior.phrase,stage:prior.stage,day,next:0,clean:true,solo:true};
  if (!take) take={full:prior.phrase===0 && prior.note===0, solo:true, notes:[], start:performance.now()};
  if (!Array.isArray(record.days[day])) record.days[day]=[0,0];
  if (firstTouch) {
    record.days[day][0] += Number(correct);
    record.days[day][1]++;
  }
  if (!correct) missed.add(id);
  else if (!firstTouch && independent) emit('recovered',{...songDetail(),phrase:prior.phrase});
  if (line.next!==prior.note || !correct) line.clean=false;
  if (!independent) line.solo=false;
  if (!independent || !correct) take.solo=false;
  const elapsed=Math.round(performance.now()-take.start);
  take.lastTouch=Date.now();
  if (take.notes.length<400 && elapsed<=600000) take.notes.push({key:keyPlayed,ms:elapsed});
  else take.full=false;
  if (advanced) line.next=prior.note+1;
  if (endsLine) {
    if (line.clean && prior.stage >= 2) {
      record.ready=true;
      if (line.solo) {
        const wins=record.gold[prior.phrase] ||= [];
        const first=wins.length===0;
        if (!wins.includes(day)) wins.push(day);
        emit('lineowned',{...songDetail(),phrase:prior.phrase,first});
      }
    }
    line=null;
  }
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
window.pianoLearning = {ownedLines};
