// The default music-box voice and output chain from audio.mjs. All onsets use
// the audio clock, so a late animation frame cannot change the performance.
const pitches = { G4:392, A4:440, B4:493.88, C5:523.25, D5:587.33, E5:659.25, F5:698.46, G5:783.99, A5:880, B5:987.77, C6:1046.5 };
const partials = [[1,1,1.5], [2,0.3,0.55], [3,0.1,0.3], [5.4,0.07,0.09]];

export function musicBox(context, volume = 1) {
  const master = context.createGain();
  master.gain.value = volume;
  const glue = context.createDynamicsCompressor();
  Object.entries({threshold:-10, knee:6, ratio:3, attack:0.005, release:0.25})
    .forEach(([key, value]) => { glue[key].value = value; });
  const limiter = context.createDynamicsCompressor();
  Object.entries({threshold:-1.5, knee:0, ratio:20, attack:0.001, release:0.1})
    .forEach(([key, value]) => { limiter[key].value = value; });
  master.connect(glue).connect(limiter).connect(context.destination);
  let ringing = [];
  return (key, at) => {
    ringing = ringing.filter(v => v.until > at);
    const repeated = ringing.find(v => v.key === key);
    const fading = repeated || (ringing.length >= 6 && ringing[0]);
    if (fading) {
      const release = repeated ? 0.06 : 0.015;
      fading.level.gain.setValueAtTime(0.25, at);
      fading.level.gain.linearRampToValueAtTime(0, at + release);
      ringing = ringing.filter(v => v !== fading);
    }
    const level = context.createGain();
    level.gain.value = 0.25;
    level.connect(master);
    for (const [ratio, amp, decay] of partials) {
      const osc = context.createOscillator(), env = context.createGain();
      osc.frequency.value = pitches[key] * ratio;
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(amp, at + 0.003);
      env.gain.setTargetAtTime(0, at + 0.003, decay / 4.5);
      osc.connect(env).connect(level);
      osc.start(at);
      osc.stop(at + 0.003 + decay * 1.5);
    }
    ringing.push({key,level,until:at + 2.253});
  };
}

export function replay(notes, onNote, onEnd, {muted = false, volume = 1} = {}) {
  let ctx, frame, stopped = false;
  function stop() {
    stopped = true;
    cancelAnimationFrame(frame);
    if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
  }
  async function begin() {
    if (!muted) {
      try {
        ctx = new AudioContext();
        await ctx.resume();
      } catch {
        if (ctx && ctx.state !== 'closed') ctx.close().catch(() => {});
        ctx = null;
      }
    }
    if (stopped) return;
    const clock = () => ctx ? ctx.currentTime : performance.now() / 1000;
    const start = clock() + 0.075;
    const play = ctx ? musicBox(ctx, volume) : null;
    let scheduled = 0, shown = 0;
    function tick() {
      if (stopped) return;
      const ms = (clock() - start) * 1000;
      // Schedule ahead in modest batches, including long pauses in a take.
      while (scheduled < notes.length && notes[scheduled].ms <= ms + 1500) {
        const n = notes[scheduled++];
        play?.(n.key, start + n.ms / 1000);
      }
      while (shown < notes.length && notes[shown].ms <= ms) onNote(notes[shown++].key);
      if (ms >= notes.at(-1).ms + 1350) { stop(); onEnd(); }
      else frame = requestAnimationFrame(tick);
    }
    tick();
  }
  begin();
  return stop;
}
