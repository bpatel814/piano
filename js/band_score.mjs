// Each tick is an eighth note. Four beats per chord, four chords in the walk.
export const STEP = 60 / 96 / 2;
export const PARTS = ['rabbit','bee','fox'];
const chords = [[130.8128,164.8138,195.9977],[174.6141,220,261.6256],[195.9977,246.9417,293.6648],[130.8128,164.8138,195.9977]];

function pluck(ctx, dest, t, f, level, length, endFrequency = f) {
  const osc = ctx.createOscillator(), gain = ctx.createGain();
  osc.frequency.setValueAtTime(f,t);
  if (endFrequency !== f) osc.frequency.exponentialRampToValueAtTime(endFrequency,t + length*.7);
  gain.gain.setValueAtTime(0,t);
  gain.gain.linearRampToValueAtTime(level,t+.008);
  gain.gain.exponentialRampToValueAtTime(Math.max(.000001,level*.003),t+length);
  gain.gain.linearRampToValueAtTime(0,t+length+.015);
  osc.connect(gain).connect(dest); osc.start(t); osc.stop(t+length+.02);
}
export function playPart(ctx, dest, part, tick, t) {
  const beat = tick % 8, chord = chords[Math.floor(tick/8)%4];
  if (part === 'rabbit' && (beat === 0 || beat === 3 || beat === 4)) {
    pluck(ctx,dest,t,beat===3?310:220,beat===3?.017:.032,.14,95);
  } else if (part === 'bee' && (beat === 0 || beat === 4)) {
    pluck(ctx,dest,t,chord[0],.032,.82);
    pluck(ctx,dest,t,chord[0]*2,.006,.45);
  } else if (part === 'fox' && beat%2 === 0) {
    const f = chord[[1,2,0,2][beat/2]]*4;
    pluck(ctx,dest,t,f,.021,.34);
    pluck(ctx,dest,t,f*2,.003,.15);
  } else return false;
  return true;
}
