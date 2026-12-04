import { SONG_ID, newSong } from '../song.mjs?v=c4a4d08';

// Item 6: who she has played for today, so the picker can show them in their party hat.
const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

const helpLines = new Set();

const box = document.querySelector('#keys');

const status = document.querySelector('#status');

function settingsPanel() {
  return document.querySelector('#settings');
}

const game = {
  away: [],
  autoMove: true,
  songHits: [],
  nextStage: null,
  wholeSongEvidence: true,
  songTapCount: 0,
  songHitCount: 0,
  songWrong: 0,
  songMaxGap: 0,
  lastTapAt: 0,
  byHeart: null,
  playedToday: { date: todayKey(), who: [] },
  state: newSong(1),
  incentive: { hits: 0, taps: 0, fireflies: 0, lineHits: 0, lineTaps: 0, invite: false },
  audio: undefined,
  master: undefined,
  muted: false,
  lastGlowAt: -Infinity,
  playback: [],
  songbookPlaying: false,
  free: false,
  pendingHintScroll: false,
  cueNote: null,
  voices: [],
  fadingVoices: [],
  lastPadKey: null,
  padUntil: 0,
  lightTimers: new Map(),
  completedStages: [],
  performances: {},
  sessionNotes: [],
  startedAt: 0,
  tooLong: false,
  captureEligible: true,
  cakeReady: false,
  candles: [false, false, false, false],
  hasInvited: false,
  practiceFinished: false,
  lastCueAt: performance.now(),
  helpWait: 1500,
  nextCue: null,
  jarResetTimer: 0,
  partyTime: false,
  justLit: -1,
  candlesBlown: 0,
  volume: 1,
  panelTheme: 'auto',
  fullscreenPreference: false,
};

function songCompletionStatus() {
  return SONG_ID === 'twinkle' ? 'Twinkle complete! Play the stars.' : 'Happy birthday!';
}

export { box, game, helpLines, settingsPanel, songCompletionStatus, status, todayKey };
