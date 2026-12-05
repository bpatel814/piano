// Standalone synthetic prototype. No family data or game integration.
// Songs are data (redesign item 10). Every note fits the eight keys G4-G5. beats = note lengths for the band's playback.
const BIRTHDAY = Object.freeze([
  ['G4','G4','A4','G4','C5','B4'],
  ['G4','G4','A4','G4','D5','C5'],
  ['G4','G4','G5','E5','C5','B4','A4'],
  ['F5','F5','E5','C5','D5','C5']
].map(l => Object.freeze(l)));
const TWINKLE = Object.freeze([
  ['G4','G4','D5','D5','E5','E5','D5'],
  ['C5','C5','B4','B4','A4','A4','G4'],
  ['D5','D5','C5','C5','B4','B4','A4'],
  ['D5','D5','C5','C5','B4','B4','A4'],
  ['G4','G4','D5','D5','E5','E5','D5'],
  ['C5','C5','B4','B4','A4','A4','G4']
].map(l => Object.freeze(l)));
const CHORDS = Object.freeze({
  C: Object.freeze([130.81, 261.63, 329.63, 392]),
  F: Object.freeze([174.61, 261.63, 349.23, 440]),
  G: Object.freeze([196, 246.94, 293.66, 392]),
  G7: Object.freeze([196, 246.94, 293.66, 349.23, 392]),
  D7: Object.freeze([146.83, 220, 261.63, 369.99])
});
function nurserySong(title, picture, beatMs, phrases, beats) {
  return Object.freeze({
    title, picture, beatMs, phrases: Object.freeze(phrases.map(line => Object.freeze(line.split(' ')))), beats,
    chords: {G4: CHORDS.C, A4: CHORDS.F, B4: CHORDS.G, C5: CHORDS.C, D5: CHORDS.G, E5: CHORDS.C, F5: CHORDS.F, G5: CHORDS.C},
    light: [1567.98, 2093, 2637], jarfull: [523.25, 659.25, 783.99, 1046.5],
  });
}
export const SONGS = Object.freeze({
  spider: nurserySong('Itsy Bitsy Spider', './art/valley/squishy_spider_idle.webp', 380, [
    'G4 C5 C5 C5 D5 E5 E5',
    'E5 D5 C5 D5 E5 C5',
    'E5 E5 F5 G5',
    'G5 F5 E5 F5 G5 E5',
    'C5 C5 D5 E5',
    'E5 D5 C5 D5 E5 C5',
    'G4 G4 C5 C5 C5 D5 E5 E5',
    'E5 D5 C5 D5 E5 C5',
  ], [
    [0.5, 1, 0.5, 1, 0.5, 1.5, 1],
    [0.5, 1, 0.5, 1, 0.5, 2],
    [1.5, 1, 0.5, 2.5],
    [0.5, 1, 0.5, 1, 0.5, 2],
    [1.5, 1, 0.5, 2.5],
    [0.5, 1, 0.5, 1, 0.5, 2],
    [0.5, 0.5, 1, 0.5, 1, 0.5, 1.5, 1],
    [0.5, 1, 0.5, 1, 0.5, 3],
  ]),
  jingle: nurserySong('Jingle Bells', './art/songs/bell.webp', 330, [
    'E5 E5 E5',
    'E5 E5 E5',
    'E5 G5 C5 D5 E5',
    'F5 F5 F5 F5 F5 E5 E5 E5 E5',
    'G5 G5 F5 D5 C5',
  ], [
    [1, 1, 2],
    [1, 1, 2],
    [1, 1, 1.5, 0.5, 4],
    [1, 1, 1.5, 0.5, 1, 1, 1, 0.5, 0.5],
    [1, 1, 1, 1, 4],
  ]),
  bus: nurserySong('Wheels on the Bus', './art/songs/bus.webp', 355, [
    'G4 C5 C5 C5 C5 E5 G5 E5 C5',
    'D5 B4 G4 G5 E5 C5',
    'G4 C5 C5 C5 C5 E5 G5 E5 C5',
    'D5 G4 G4 C5',
  ], [
    [0.5, 1, 0.5, 0.5, 1, 1, 1, 1, 2],
    [1, 1, 2, 1, 1, 2],
    [0.5, 1, 0.5, 0.5, 1, 1, 1, 1, 2],
    [2, 1, 1, 4],
  ]),
  lamb: nurserySong('Mary Had a Little Lamb', './art/songs/lamb.webp', 365, [
    'E5 D5 C5 D5 E5 E5 E5',
    'D5 D5 D5 E5 G5 G5',
    'E5 D5 C5 D5 E5 E5 E5 E5',
    'D5 D5 E5 D5 C5',
  ], [
    [1, 1, 1, 1, 1, 1, 2],
    [1, 1, 2, 1, 1, 2],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [1, 1, 1, 1, 4],
  ]),
  // Jana Gana Mana (Tagore, 1911): the official short version, played straight with Sa on C5.
  // The 'Jaya he' line sits an octave below where it is sung, because the piano's eight keys stop at G5.
  anthem: nurserySong('Jana Gana Mana', './art/songs/anthem-cover.webp', 430, [
    'C5 D5 E5 E5 E5 E5',
    'E5 E5 E5 E5 E5 D5 E5 F5',
    'E5 E5 E5 D5 D5 D5 B4 D5 C5',
    'B4 B4 C5 A4 A4 B4 G4 G4 A4',
    'C5 C5 D5 D5 E5 E5 D5 E5 F5',
  ], [
    [0.5, 0.5, 1, 1, 1, 1],
    [1, 1, 1.5, 0.5, 1, 1, 1, 3],
    [1.5, 0.5, 1, 1.5, 0.5, 1, 0.5, 0.5, 3],
    [1, 1, 2, 1, 1, 2, 1, 1, 2],
    [1, 1, 1, 1, 1, 1, 1, 1, 4],
  ]),
  birthday: Object.freeze({
    title: 'Happy Birthday', picture: './art/valley/cake.webp',
    phrases: BIRTHDAY,
    beats: [[.75,.25,1,1,1,2],[.75,.25,1,1,1,2],[.75,.25,1,1,1,1,2],[.75,.25,1,1,1,3]],
    chords: Object.freeze({G4: CHORDS.C, A4: CHORDS.F, B4: CHORDS.G7, C5: CHORDS.C, D5: CHORDS.G7, E5: CHORDS.C, F5: CHORDS.F, G5: CHORDS.C}),
    light: Object.freeze([1567.98, 2093, 2637]),
    jarfull: Object.freeze([523.25, 659.25, 783.99, 1046.5])
  }),
  twinkle: Object.freeze({
    title: 'Twinkle Twinkle Little Star', picture: './art/valley/star_hero.webp',
    phrases: TWINKLE,
    beats: TWINKLE.map(() => [1,1,1,1,1,1,2]),
    chords: Object.freeze({G4: CHORDS.G, A4: CHORDS.D7, B4: CHORDS.G, C5: CHORDS.C, D5: CHORDS.G, E5: CHORDS.C, F5: CHORDS.D7, G5: CHORDS.G}),
    light: Object.freeze([1567.98, 1975.53, 2349.32]),
    jarfull: Object.freeze([783.99, 987.77, 1174.66, 1567.98])
  })
});
export function chordFor(note, id = SONG_ID) { const s = SONGS[id] || SONGS.birthday; return s.chords[note] || s.chords.G4; }
export const JAR_FULL = 25;
// The song being played. PHRASES is a live binding: importers always see the current song's lines.
export let SONG_ID = 'birthday';
export let PHRASES = BIRTHDAY;
export function useSong(id) { if (!Object.hasOwn(SONGS,id)) id = 'birthday'; SONG_ID = id; PHRASES = SONGS[id].phrases; return id; }
const phrasesOf = id => (SONGS[id] || SONGS.birthday).phrases;
export const KEYS = Object.freeze(['G4','A4','B4','C5','D5','E5','F5','G5']);
export function newSong(stage = 1) {
  if (!Number.isInteger(stage) || stage < 1 || stage > 5) throw new RangeError('stage');
  return {stage, phrase:0, note:0, complete:false};
}
export function press(state, key) {
  if (!KEYS.includes(key)) return {state, sound:null, advanced:false};
  if (state.complete) return {state, sound:key, advanced:false};
  const expected = PHRASES[state.phrase][state.note];
  if (state.stage !== 1 && key !== expected) return {state, sound:key, advanced:false};
  const sound = state.stage === 1 ? expected : key;
  const n = state.note + 1;
  const end = n === PHRASES[state.phrase].length;
  const done = end && state.phrase === PHRASES.length - 1;
  return {state:{...state, phrase:done ? state.phrase : state.phrase + Number(end), note:end ? 0 : n, complete:done}, sound, advanced:true};
}

// Synthetic practice state, independent of real family saves.
export function newPractice(stage = 2) {
  if (!Number.isInteger(stage) || stage < 2 || stage > 5) throw new RangeError('practice stage');
  return {stage, unlocked:1, phrase:0, note:0, repetitions:0, mistakes:0, extraHelp:false, cycleComplete:false, clean:true, joining:false, complete:false};
}
export function practicePress(state, key) {
  if (!KEYS.includes(key) || state.complete) return {state,sound:KEYS.includes(key)?key:null,advanced:false};
  const phrase=PHRASES[state.phrase], expected=phrase[state.note];
  if(key!==expected){const mistakes=state.mistakes+1;return {state:{...state,mistakes,extraHelp:mistakes>=3,clean:false},sound:key,advanced:false};}
  const next=state.note+1, end=next===phrase.length, completed=end&&state.phrase===PHRASES.length-1;
  return {state:{...state,phrase:end&&!completed?state.phrase+1:state.phrase,note:end?0:next,unlocked:end&&!completed?Math.max(state.unlocked,state.phrase+2):state.unlocked,repetitions:0,mistakes:0,extraHelp:false,cycleComplete:end,clean:true,joining:false,complete:completed},sound:key,advanced:true,completed};
}

// Validate only the module's own progress. Unknown versions and malformed data are ignored.
export function restoreProgress(value) {
  if (value && value.song != null && !Object.hasOwn(SONGS,value.song)) return null;
  const P = phrasesOf(value && value.song);
  if (!value || value.v !== 1 || !value.state || typeof value.state !== 'object') return null;
  const s=value.state;
  if (!Number.isInteger(s.stage)||s.stage<1||s.stage>5||!Number.isInteger(s.phrase)||s.phrase<0||s.phrase>=P.length||!Number.isInteger(s.note)||s.note<0||s.note>=P[s.phrase].length)return null;
  if(s.stage===1){if(Object.keys(s).some(k=>!['stage','phrase','note','complete'].includes(k)))return null;if(typeof s.complete!=='boolean')return null;return {stage:1,phrase:s.phrase,note:s.note,complete:s.complete};}
  if(Object.keys(s).some(k=>!['stage','unlocked','phrase','note','repetitions','mistakes','extraHelp','cycleComplete','clean','joining','complete'].includes(k)))return null;
  if(!Number.isInteger(s.unlocked)||s.unlocked<1||s.unlocked>P.length||s.phrase>=s.unlocked||!Number.isInteger(s.repetitions)||s.repetitions<0||s.repetitions>100000||!Number.isInteger(s.mistakes)||s.mistakes<0||s.mistakes>100000||typeof s.extraHelp!=='boolean'||typeof s.cycleComplete!=='boolean'||typeof s.clean!=='boolean'||(s.joining!=null&&typeof s.joining!=='boolean')||(s.complete!=null&&typeof s.complete!=='boolean')||(s.joining&&s.unlocked<2))return null;
  return {stage:s.stage,unlocked:s.unlocked,phrase:s.phrase,note:s.note,repetitions:s.repetitions,mistakes:s.mistakes,extraHelp:s.extraHelp,cycleComplete:s.cycleComplete,clean:s.clean,joining:s.joining===true,complete:s.complete===true};
}

// Completion markers contain no performance or touch data.
export function markStageCompleted(markers,stage) {
  const previous=Array.isArray(markers)?markers.filter(n=>Number.isInteger(n)&&n>=1&&n<=5):[];
  if(!Number.isInteger(stage)||stage<1||stage>5)return [...new Set(previous)].sort();
  return [...new Set([...previous,stage])].sort();
}

// Musical notes only, stored on this device for songbook playback. No audio or touch coordinates.
export function validPerformance(notes) {
  if(!Array.isArray(notes)||notes.length<1||notes.length>400)return null;
  let prev=-1, output=[];
  for(const n of notes){if(!n||typeof n!=='object'||Object.keys(n).some(k=>!['key','ms'].includes(k))||!KEYS.includes(n.key)||!Number.isFinite(n.ms)||n.ms<0||n.ms>600000||n.ms<prev)return null;prev=n.ms;output.push({key:n.key,ms:Math.round(n.ms)});}
  return output;
}
// Only a genuine straight-through note prefix is retained on-device.
export function validFinalDraft(state,notes,P=PHRASES) {
  if(!state || state.stage<2 || state.stage>5 || state.complete)return null;
  const prefixLength=P.slice(0,state.phrase).reduce((n,p)=>n+p.length,0)+state.note;
  const valid=validPerformance(notes), expected=P.flat();
  if(!valid || valid.length!==prefixLength || valid.length>=expected.length || !valid.every((n,i)=>n.key===expected[i]))return null;
  return valid;
}
export function compatibleSave(saved) {
  if(!saved||typeof saved!=='object'||Array.isArray(saved)||saved.v!==1||!Number.isInteger(saved.stage)||saved.stage<1||saved.stage>5)return false;
  if(Object.keys(saved).some(k=>!['v','stage','who','state','completedStages','performances','candles','cakeReady','incentive','finalDraft','sound','together','fullscreenPreference','autoMove','songHits','nextStage','playedToday','volume','panelTheme','song','byHeart','copyAt','away'].includes(k)))return false;
  if(saved.away!=null&&!validAway(saved.away))return false;
  if(saved.copyAt!=null&&!validCopyAt(saved.copyAt))return false;
  if(saved.byHeart!=null&&!(typeof saved.byHeart==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(saved.byHeart)))return false;
  if(saved.song!=null&&!Object.hasOwn(SONGS,saved.song))return false;
  if(saved.volume!=null&&!(typeof saved.volume==='number'&&saved.volume>=0.2&&saved.volume<=1))return false;
  if(saved.panelTheme!=null&&!['auto','light','dark'].includes(saved.panelTheme))return false;
  if(saved.playedToday!=null&&!validPlayedToday(saved.playedToday))return false;
  if(saved.autoMove!=null&&typeof saved.autoMove!=='boolean')return false;
  if(saved.songHits!=null&&!validSongHits(saved.songHits))return false;
  if(saved.nextStage!=null&&!(Number.isInteger(saved.nextStage)&&saved.nextStage>=1&&saved.nextStage<=4))return false;
  if(saved.sound!=null&&!['sine','triangle','bell'].includes(saved.sound))return false;
  if(saved.together!=null&&typeof saved.together!=='boolean')return false;
  if(saved.fullscreenPreference!=null&&typeof saved.fullscreenPreference!=='boolean')return false;
  if(saved.who!=null&&!FAMILY.includes(saved.who))return false;
  if(saved.state!=null&&(!restoreProgress(saved)||saved.state.stage!==saved.stage))return false;
  if(saved.completedStages!=null&&(!Array.isArray(saved.completedStages)||saved.completedStages.some(x=>!Number.isInteger(x)||x<1||x>5)))return false;
  if(saved.performances!=null&&(typeof saved.performances!=='object'||Array.isArray(saved.performances)||Object.entries(saved.performances).some(([k,v])=>!['1','2','3','4','5'].includes(k)||!validPerformance(v))))return false;
  if(saved.candles!=null&&(!Array.isArray(saved.candles)||saved.candles.length!==4||saved.candles.some(x=>typeof x!=='boolean')))return false;
  if(saved.cakeReady!=null&&typeof saved.cakeReady!=='boolean')return false;
  if(saved.incentive!=null&&!validIncentive(saved.incentive))return false;
  if(saved.finalDraft!=null&&!validFinalDraft(saved.state,saved.finalDraft,phrasesOf(saved.song)))return false;
  return true;
}
// Model-side timing guard only; this is not a rendered flash-safety certification.
export function visualDelay(now,last){return Math.max(0,350-(now-last))}
// Direction relative to the keyboard viewport, in CSS-pixel coordinates.
export function keyDirection(left,width,scroll,viewport) {
  if (![left,width,scroll,viewport].every(Number.isFinite) || width<=0 || viewport<=0)return 'unknown';
  if(left<scroll)return 'left';
  if(left+width>scroll+viewport)return 'right';
  return 'visible';
}

// Magic-play encouragement: reward only deliberate matching notes; wrong notes still advance.
export function magicIncentive(previous, expected, played, endOfPhrase = false) {
  const p = previous || {hits:0, taps:0, fireflies:0, lineHits:0, lineTaps:0, invite:false};
  if (!KEYS.includes(expected) || !KEYS.includes(played)) return p;
  const correct = expected === played, lineHits = p.lineHits + Number(correct), lineTaps = p.lineTaps + 1;
  const qualified = (p.qualified||0) + Number(endOfPhrase && lineHits / lineTaps >= .8);
  return {hits:p.hits+Number(correct), taps:p.taps+1, qualified, fireflies:Math.min(JAR_FULL,p.fireflies+Number(correct)),
    lineHits:endOfPhrase?0:lineHits, lineTaps:endOfPhrase?0:lineTaps,
    invite:endOfPhrase && lineTaps > 0 && lineHits / lineTaps >= .8};
}

export function validIncentive(p){return !!p && typeof p==="object" && Object.keys(p).every(k=>["hits","taps","fireflies","lineHits","lineTaps","invite","qualified"].includes(k)) && [p.hits,p.taps,p.fireflies,p.lineHits,p.lineTaps].every(x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000) && p.hits<=p.taps && p.fireflies<=40 && (p.qualified==null||(Number.isSafeInteger(p.qualified)&&p.qualified>=0&&p.qualified<=1000000)) && p.lineHits<=p.lineTaps && typeof p.invite==="boolean"}

// Learning without being taught (Fable, PIANO_LEARNING_20261116.md). Four steps, each the whole song once, never announced:
// 1 Magic (any key plays the song), 2 Follow (the song waits for the glowing key), 3 Copy me (the band shows a few notes, she
// plays them back), 4 By heart (no glow; help fades in after a pause that stretches as she gets better).
// Up: 1->2 two songs at 80%+ glowing keys; 2->3 two songs with at most three wrong keys and no stall over 4 s; 3->4 two songs
// where at least three quarters of the lines needed no rescue. Down one step: two rough songs in a row. A rough song is one
// where most lines needed rescue, or with more wrong keys than a long song allows (more than ten, or more than four in every
// ten notes, whichever is larger). One rough song alone never moves her: a three-year-old has silly songs.
// history = the last two results for the current step (100 good, 0 not yet, ROUGH_SONG a rough one).
export const STEPS = 4, AUTO_UP_PERCENT = 80, AUTO_UP_SONGS = 2, STUCK_LINES = 3, ROUGH_SONG = 1;
export function validSongHits(x){return Array.isArray(x)&&x.length<=AUTO_UP_SONGS&&x.every(p=>Number.isInteger(p)&&p>=0&&p<=100)}
export function autoStageAfterSong(stage, history, song) {
  const recent = validSongHits(history) ? history : [];
  if (stage === 1 && Number.isInteger(song?.hitPercent) && song.hitPercent >= 0 && song.hitPercent <= 100) {
    const next = [...recent, song.hitPercent].slice(-AUTO_UP_SONGS);
    return next.length === AUTO_UP_SONGS && next.every(p => p >= AUTO_UP_PERCENT) ? {stage:2, songHits:[]} : {stage:1, songHits:next};
  }
  if (stage >= 2 && stage <= STEPS && song && typeof song === 'object') {
    const lines = Number.isInteger(song.lines) && song.lines > 0 ? song.lines : 4;
    const rescued = Number.isInteger(song.rescuedLines) ? song.rescuedLines : Number.isInteger(song.helpLines) ? song.helpLines : 0;
    const wrong = Number.isInteger(song.wrong) ? song.wrong : 0;
    const notes = Number.isInteger(song.notes) && song.notes > 0 ? song.notes : 0;
    if (rescued >= STUCK_LINES * lines / 4 || wrong > Math.max(10, Math.round(notes * .4)))
      return recent.at(-1) === ROUGH_SONG ? {stage:stage - 1, songHits:[]} : {stage, songHits:[...recent, ROUGH_SONG].slice(-AUTO_UP_SONGS)};
    if (stage === STEPS) return {stage, songHits:recent.filter(p => p !== ROUGH_SONG)};
    // A Step 2 pause of up to eight seconds still counts toward moving up.
    const good = stage === 2 ? wrong <= 3 && (Number(song.maxGapMs) || 0) <= 8000 : lines - rescued >= Math.ceil(lines * .75);
    const next = [...recent, good ? 100 : 0].slice(-AUTO_UP_SONGS);
    return next.length === AUTO_UP_SONGS && next.every(p => p === 100) ? {stage:stage + 1, songHits:[]} : {stage, songHits:next};
  }
  return {stage, songHits:recent};
}
// Old saves used five stages (3 Colour path, 4 Little hints, 5 By heart). Map them onto the four steps: 3 -> 3, 4 and 5 -> 4.
export function migrateSave(saved) {
  if (!saved || typeof saved !== 'object') return saved;
  const to = n => n === 5 ? 4 : n, out = {...saved};
  if (out.stage === 5) out.stage = 4;
  if (out.state && out.state.stage === 5) out.state = {...out.state, stage:4};
  if (Array.isArray(out.completedStages)) out.completedStages = [...new Set(out.completedStages.map(to))].sort();
  if (out.performances && typeof out.performances === 'object' && out.performances['5']) { const p = {...out.performances}; if (!p['4']) p['4'] = p['5']; delete p['5']; out.performances = p; }
  if (out.nextStage === 5) out.nextStage = 4;
  return out;
}

// Who she has played the song for today (picker shows them wearing their party hat). Names only, no times.
// Balk, Nov 16: Ba (grandmother) and the cousins Veer and Ishan are birthday people too.
export const FAMILY = Object.freeze(['Rayna','Mommy','Daddy','Grandpa','Hiralba','Ba','Veer','Ishan','Valley friend']);
export function validPlayedToday(x){return !!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>k==='date'||k==='who')&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)&&Array.isArray(x.who)&&x.who.length<=FAMILY.length&&x.who.every(n=>FAMILY.includes(n))&&new Set(x.who).size===x.who.length}

// Validate the legacy Copy me cursor before restoring old saves.
function validCopyAt(x){return !!x&&typeof x==='object'&&!Array.isArray(x)&&Object.keys(x).every(k=>['phrase','note','level'].includes(k))&&[x.phrase,x.note,x.level].every(Number.isInteger)&&x.phrase>=0&&x.phrase<6&&x.note>=0&&x.note<8&&x.level>=0&&x.level<=2}

// Who is NOT coming to the family scene after the song (grown-up ticks). Missing or empty = everyone comes.
export function validAway(x){return Array.isArray(x)&&x.length<=FAMILY.length&&x.every(n=>FAMILY.includes(n))&&new Set(x).size===x.length}
