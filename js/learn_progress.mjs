import { SONGS, SONG_ID, validPerformance } from '../song.mjs?v=2d6d9f9';
import { emit, songDetail } from './events.mjs?v=2d6d9f9';
import { todayKey } from './state.mjs?v=2d6d9f9';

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
        migrateParts(song,record.lines);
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
// A part ("bite") is a short piece of a musical line: two or three notes, about what a child of three can
// hold in mind. Until Dec 9 2026 parts could be four or five notes long; those older, longer parts are below.
function biteRanges(song, phrase) {
  return oldBiteRanges(song,phrase).flatMap(([start,end]) => {
    const length=end-start, pieces=Math.ceil(length/3);
    return Array.from({length:pieces}, (_,i) => [start+Math.ceil(length*i/pieces), start+Math.ceil(length*(i+1)/pieces)]);
  });
}
// A part she earned under the longer scheme keeps every shorter part inside it.
function migrateParts(song, lines) {
  for (const [phrase,entry] of Object.entries(lines)) {
    if (!isObject(entry) || !isObject(entry.biteDays) || entry.parts===2) continue;
    const old=oldBiteRanges(song,Number(phrase)), now=biteRanges(song,Number(phrase)), days={};
    for (const [index,day] of Object.entries(entry.biteDays)) {
      const range=old[index];
      if (!range || !isDay(day)) continue;
      now.forEach(([start,end],i) => { if (start>=range[0] && end<=range[1]) days[i]=day; });
    }
    entry.biteDays=days; entry.parts=2;
  }
}
// The nine-note anthem lines have three three-note figures, including the three "Jaya he" phrases.
function oldBiteRanges(song, phrase) {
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
// as historical data.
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
// Glow follow (step 2) teaches one short part of each song at a time. Balk, Dec 8-9 2026: he parks her on
// step 2, and a wait on every note "feels like it's too long to be a default". So the next key lights at once
// everywhere except on the part she is learning, and there only after she has followed it cleanly on two plays.
// On that part the light holds back for one fixed moment. Playing it before the light makes the part hers.
// Tune this after watching her: it has to be long enough to remember and press, not so long that she stalls.
export const YOUR_TURN_WAIT_MS = 2500;
// The first note of a part waits longer: her hand may be at the other end of the keyboard, and at the start of a
// song the keys are still sliding up after Play again (audit, Dec 9: a child needing 2.4 s never earned the opening).
export const YOUR_TURN_FIRST_MS = 4000;
const CLEAN_PLAYS = 2, MISSED_PLAYS = 2;
// At most one part is her turn in each play, so a play never becomes a string of waits.
const turnsThisPlay = new Set();
// The part she is learning: the first one in the song that is not yet hers.
export function learningPart(song) {
  const record=recordFor(song);
  for (const phrase of SONGS[song].phrases.keys()) {
    if (record.gold[phrase]?.length) continue;
    const ranges=biteRanges(song,phrase), days=record.lines[phrase]?.biteDays;
    const bite=ranges.findIndex((_,i)=>!isDay(days?.[i]));
    if (bite>=0) return {phrase,bite,start:ranges[bite][0],end:ranges[bite][1]};
  }
  return null;
}
const triesFor = (entry,bite) => (isObject(entry.tries) ? entry.tries[bite] : null) || {clean:0,miss:0};
// How long the light holds back for the note she is on (0: it lights at once).
export function holdGlow(state) {
  if (!learningOn() || state.stage!==2 || state.complete || document.body.matches('.choosing,.free-play,[data-together="duet"]')) return 0;
  const part=learningPart(SONG_ID);
  if (!part || part.phrase!==state.phrase || state.note<part.start || state.note>=part.end) return 0;
  const id=part.phrase+'.'+part.bite;
  if (turnsThisPlay.size && !turnsThisPlay.has(id)) return 0;
  restoreCursor(state);
  if (shown.has(cursor(state))) return 0;
  const tries=triesFor(recordFor(SONG_ID).lines[state.phrase] || {},part.bite);
  if (tries.clean<CLEAN_PLAYS || tries.miss>=MISSED_PLAYS) return 0;
  const current=currentLine(state,todayKey());
  // Once the light has had to show a note of this part, the rest of it lights at once on this play.
  if (current.heldPart===part.bite && current.heldGiven) return 0;
  current.heldPart=part.bite;
  turnsThisPlay.add(id);
  return state.note===part.start ? YOUR_TURN_FIRST_MS : YOUR_TURN_WAIT_MS;
}
export function markShown(state) {
  if (!learningOn() || state.complete || document.body.matches('.choosing,.free-play')) return;
  restoreCursor(state);
  if (line && line.song===SONG_ID && line.phrase===state.phrase && Number.isInteger(line.heldPart)) line.heldGiven=true;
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
function currentLine(state,day) {
  if (!line || line.song!==SONG_ID || line.phrase!==state.phrase || line.stage!==state.stage || line.day!==day)
    line={song:SONG_ID,phrase:state.phrase,stage:state.stage,day,next:state.note,found:0,matched:0};
  return line;
}
export function abandonTake(clearSaved=true) {
  line=take=lastShown=null; shown.clear(); missed.clear(); turnsThisPlay.clear();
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
    if (prior.note===start) { line.biteRun=0; line.cleanRun=0; }
    if (line.cleanRun===prior.note-start && eligible && correct && firstTouch) line.cleanRun++;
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
          entry.parts=2;
          entry.biteDays[bite]=day;
          changed=true;
          emit('biteowned',{...songDetail(),stage:prior.stage,phrase:prior.phrase,note:prior.note,key:keyPlayed,bite,day});
        }
      }
      // Step 2 keeps count for every part not yet hers: two clean follows earn that part a turn before the light
      // (parts still come up one at a time, in order), and two turns in a row that needed the light give her
      // one easy play before the next turn. Counting every part, not only the current one, means a child who
      // remembers moves on as soon as a part is hers (audit, Dec 9: est. first gold line at play 5, not 7).
      if (prior.stage===2 && eligible) {
        if (isDay(entry.biteDays?.[bite])) { if (isObject(entry.tries)) delete entry.tries[bite]; }
        else {
          const tries={...triesFor(entry,bite)};
          if (line.heldPart===bite) tries.miss++;
          else if (tries.miss>=MISSED_PLAYS) tries.miss=0;
          else if (line.cleanRun===end-start) tries.clean=Math.min(CLEAN_PLAYS,tries.clean+1);
          if (!isObject(entry.tries)) entry.tries={};
          entry.tries[bite]=tries; changed=true;
        }
        delete line.heldPart; delete line.heldGiven;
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
    // Magic play (step 1) plays the right note on any key, so it never marks a line.
    if (prior.stage>=2 && !info.ready && line.matched>=Math.ceil(info.total*.7) && !document.body.matches('[data-together="duet"]')) {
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
window.pianoLearning = {ownedLines,lineProgress,lineLead,learningPart};
