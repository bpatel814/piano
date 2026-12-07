import { SONGS, SONG_ID, validPerformance } from '../song.mjs?v=66437af';
import { emit, songDetail } from './events.mjs?v=66437af';
import { todayKey } from './state.mjs?v=66437af';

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
// A bite is a short, contiguous piece of a musical line. The nine-note anthem
// lines have three three-note figures, including the three "Jaya he" phrases.
function biteRanges(song, phrase) {
  const total = SONGS[song]?.phrases[phrase]?.length || 0;
  // The two-note pickup on "Hap-py" and the pairs in "Twin-kle, twin-kle"
  // are audible places to stop. Both notes of a pair must be found.
  if (song==='birthday' && total>=6) return total===7 ? [[0,2],[2,5],[5,7]] : [[0,2],[2,6]];
  if (song==='twinkle' && total===7) return [[0,2],[2,4],[4,7]];
  const count = Math.ceil(total / 5);
  const groups = total === 9 && song === 'anthem' ? 3 : count;
  return Array.from({length:groups}, (_,i) => [
    Math.ceil(total*i/groups), Math.ceil(total*(i+1)/groups)
  ]);
}
export function lineProgress(song, phrase) {
  const ranges = biteRanges(song,phrase);
  const total = ranges.at(-1)?.[1] || 0;
  const record = total ? recordFor(song) : null;
  const entry = record?.lines[phrase], owned = Boolean(record?.gold[phrase]?.length);
  const held = ranges.filter((_,i) => isDay(entry?.biteDays?.[i]));
  const covered = held.reduce((sum,[start,end]) => sum + end-start, 0);
  const best = owned ? total : Math.max(covered, Math.max(0,Math.min(total,Number.isInteger(entry?.best) ? entry.best : 0)));
  return {best,total,owned,ready:owned || entry?.ready===true,
    bites:owned ? ranges.length : held.length,biteTotal:ranges.length,
    lastBiteDay: Object.values(entry?.biteDays || {}).filter(isDay).sort().at(-1) || null,
    recoveries:Number.isSafeInteger(entry?.recoveries)?Math.max(0,entry.recoveries):0,
    lastRecoveryDay:isDay(entry?.lastRecoveryDay)?entry.lastRecoveryDay:null};
}
export function dailyLine(song) {
  const lines=SONGS[song].phrases.map((_,i)=>lineProgress(song,i));
  const ready=lines.findIndex(p=>p.ready && !p.owned);
  return ready>=0?ready:Math.max(0,lines.findIndex(p=>!p.owned));
}
// Old diagnostics read this field. Preserve the recorded round-three wait verbatim
// as historical data. Picture matching has no deadline.
export function lineLead(song, phrase) {
  const saved = SONGS[song]?.phrases[phrase] && recordFor(song).lines[phrase]?.lead;
  return Number.isFinite(saved) ? Math.max(0,Math.min(3000,saved)) : 0;
}
let line, take, lastShown, resume=data.pending, shown=new Set(), missed=new Set();
const cursor = state => [SONG_ID,state.stage,state.phrase,state.note].join('/');
function restoreCursor(state) {
  if (!resume || resume.cursor!==cursor(state) || resume.day!==todayKey() ||
      resume.who!==songDetail().who || document.body.matches('.choosing')) return;
  if (isObject(resume.line) && Number.isInteger(resume.line.found) && Number.isInteger(resume.line.matched)) line=resume.line;
  const saved=resume.take;
  if (saved && validPerformance(saved.notes) && Number.isFinite(saved.lastTouch)) {
    const age=saved.notes.at(-1).ms + Math.max(0,Date.now()-saved.lastTouch);
    take={full:age<=600000,solo:saved.solo===true,notes:saved.notes,start:performance.now()-age,lastTouch:saved.lastTouch,
      guideKeys:Math.min(3,Math.max(0,Number(saved.guideKeys)||0)),offeredHelp:saved.offeredHelp===true,
      responseMs:Number(saved.responseMs)||0};
  }
  if (resume.shown) shown.add(cursor(state));
  if (resume.missed) missed.add(cursor(state));
  resume=null;
}
function saveCursor(state) {
  data.pending={cursor:cursor(state),day:todayKey(),who:songDetail().who,line,
    shown:shown.has(cursor(state)),missed:missed.has(cursor(state)),
    take:take?.full?{solo:take.solo,notes:take.notes,lastTouch:take.lastTouch,guideKeys:take.guideKeys||0,
      offeredHelp:take.offeredHelp===true,responseMs:take.responseMs||0}:null};
}
export function markShown(state) {
  if (!learningOn() || state.complete || document.body.matches('.choosing,.free-play')) return;
  restoreCursor(state);
  const id=cursor(state);
  if (!shown.has(id)) { shown.add(id); lastShown={id,at:performance.now()}; saveCursor(state); persist(); }
}
export function hasSeenHelp(state) { restoreCursor(state); return shown.has(cursor(state)); }
export function missedHere(state) { restoreCursor(state); return missed.has(cursor(state)); }

// "Hap-py" returns on the same pitch. Remember that she has echoed it,
// not ownership of any other line. She still has to play its own pickup.
function openingPair(song, phrase) {
  const notes=SONGS[song].phrases[phrase];
  return notes[0]===notes[1] && biteRanges(song,phrase)[0][1]===2 ? notes[0] : null;
}
function canEchoAgain(state) {
  const pitch=state.note===1 && openingPair(SONG_ID,state.phrase);
  return pitch && recordFor(SONG_ID).echoes?.[pitch]===true;
}
// On Glow follow, a child who has never tried looking still gets a real glow.
// Once she tries an unlit key in this phrase, there is no countdown. Choosing
// Follow the friend or By heart asks for unhurried turns right from the start.
export function introductoryWait(state) {
  const progress=lineProgress(SONG_ID,state.phrase), entry=recordFor(SONG_ID).lines[state.phrase];
  if (state.stage!==2 || progress.best || entry?.triedFind || canEchoAgain(state)) return 0;
  return Math.max(2200,Math.min(5500,(take?.responseMs || 1200)+1500));
}

export function offerFind(state) {
  if (!learningOn() || state.stage<2 || state.complete || document.body.matches('[data-together="duet"]')) return false;
  restoreCursor(state);
  if (shown.has(cursor(state))) return false;
  if (take?.guideKeys>0) return false;
  const progress = lineProgress(SONG_ID,state.phrase);
  // The first note in an unfamiliar line is given. A repeated note offers an
  // immediate echo. Once she finds one, let her keep going at any pace.
  const notes=SONGS[SONG_ID].phrases[state.phrase];
  if (line?.phrase===state.phrase && line.guideRest) return false;
  // After an unanswered invitation, keep demonstrating unfamiliar passages
  // for this song. A fresh play offers a new chance; familiar lines stay open.
  if (take?.offeredHelp && introductoryWait(state)) return false;
  return state.stage>=3 || progress.ready || progress.best>0 ||
    (state.note>0 && notes[state.note]===notes[state.note-1]);
}

export function askForGlow(state) {
  markShown(state);
  // Once she asks where a key is, the remainder of this bite is guided too.
  // A new bite or line will offer her another turn.
  const current=currentLine(state,todayKey());
  current.guideRest=true;
  if (introductoryWait(state)) {
    current.requestedIntro=true;
    if (take) take.offeredHelp=true;
  }
  saveCursor(state); persist();
}
function currentLine(state,day) {
  if (!line || line.song!==SONG_ID || line.phrase!==state.phrase || line.stage!==state.stage || line.day!==day)
    line={song:SONG_ID,phrase:state.phrase,stage:state.stage,day,next:state.note,found:0,matched:0};
  return line;
}
export function abandonTake(clearSaved=true) {
  line=take=lastShown=null; shown.clear(); missed.clear();
  if (clearSaved) { resume=null; delete data.pending; persist(); }
}

export function observeTap(prior, keyPlayed, advanced, endsLine, next) {
  if (!learningOn()) return false;
  restoreCursor(prior);
  resume=null;
  const completed=next.complete;
  const day=todayKey(), song=SONG_ID, record=recordFor(song);
  const id=cursor(prior), firstTouch=!missed.has(id);
  const eligible=prior.stage>=2 && !document.hidden && !document.body.matches('.choosing,[data-together="duet"]');
  const independent=eligible && !shown.has(id);
  const correct=keyPlayed===SONGS[song].phrases[prior.phrase][prior.note];
  currentLine(prior,day);
  if (!take) take={full:prior.phrase===0 && prior.note===0, solo:true, notes:[], start:performance.now()};
  if (line.requestedIntro) take.offeredHelp=true;
  if (!Array.isArray(record.days[day])) record.days[day]=[0,0];
  if (firstTouch) {
    record.days[day][0] += Number(correct);
    record.days[day][1]++;
  }
  if (!correct) {
    // Repeatedly sweeping for a note needs a demonstration. Keep offering
    // real positions until she matches three notes on her first touch.
    if (!firstTouch) take.guideKeys=3;
    missed.add(id);
  } else if (firstTouch && take.guideKeys) take.guideKeys--;
  const info=lineProgress(song,prior.phrase);
  const entry=isObject(record.lines[prior.phrase])?record.lines[prior.phrase]:(record.lines[prior.phrase]={});
  let changed=false;
  if (eligible && independent) entry.triedFind=true;
  if (correct && lastShown?.id===id) take.responseMs=performance.now()-lastShown.at;
  if (advanced && line.next===prior.note) {
    line.next++;
    if (correct && (firstTouch || independent)) line.matched++;
    if (independent && correct) {
      line.found++;
      emit('notefound',{...songDetail(),stage:prior.stage,phrase:prior.phrase,note:prior.note,key:keyPlayed});
      if (line.found>(entry.best||0)) { entry.best=line.found; changed=true; }
      if (!firstTouch) {
        entry.recoveries=info.recoveries+1; entry.lastRecoveryDay=day; changed=true;
        emit('recovered',{...songDetail(),stage:prior.stage,phrase:prior.phrase,note:prior.note,key:keyPlayed});
      }
    }
    const ranges=biteRanges(song,prior.phrase);
    const bite=ranges.findIndex(([,end])=>prior.note<end);
    const [start,end]=ranges[bite];
    // Observe the entire segment in sequence. Only the first note of a line
    // can be a supplied starting pitch. A reload without its observations
    // cannot manufacture an award for the missing prefix.
    if (prior.note===start) line.biteRun=0;
    if (prior.note===0) line.givenPickup=eligible && firstTouch && correct && !independent && !!openingPair(song,prior.phrase);
    if (line.biteRun===prior.note-start && eligible && correct &&
        (independent || (prior.note===0 && firstTouch && end-start>=3))) line.biteRun++;
    if (prior.note===1 && openingPair(song,prior.phrase) && independent && correct) {
      // After an earlier independent echo, a second one from a supplied
      // starting pitch completes this pickup. A demonstrated second note
      // never qualifies, and no credit is copied to the earlier line.
      if (line.givenPickup && canEchoAgain(prior)) line.biteRun=2;
      if (!isObject(record.echoes)) record.echoes={};
      record.echoes[keyPlayed]=true;
    }
    if (prior.note+1===end) {
      line.guideRest=false;
      if (line.biteRun===end-start) {
        (line.playedBites ||= [])[bite]=true;
        if (!info.owned && !isDay(entry.biteDays?.[bite])) {
          if (!isObject(entry.biteDays)) entry.biteDays={};
          entry.biteDays[bite]=day;
          changed=true;
          emit('biteowned',{...songDetail(),stage:prior.stage,phrase:prior.phrase,note:prior.note,key:keyPlayed,bite,day});
        }
      }
      if (!info.owned && ranges.every((_,i)=>isDay(entry.biteDays?.[i]))) {
        record.gold[prior.phrase]=[day]; changed=true; line.newlyOwned=true;
        emit('lineowned',{...songDetail(),phrase:prior.phrase,first:true});
      }
    }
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
    if (info.owned && !line.newlyOwned && biteRanges(song,prior.phrase).every((_,i)=>line.playedBites?.[i])) {
      const wins=record.gold[prior.phrase];
      if (!wins.includes(day)) wins.push(day);
      emit('lineowned',{...songDetail(),phrase:prior.phrase,first:false});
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
