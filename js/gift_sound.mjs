// Short, hand-played sounds. The ride itself leaves every piano note clear.
export function giftSound(ctx, destination, kind) {
  const at = ctx.currentTime;
  function tone(frequency, delay, duration, level, voices) {
    for (const [ratio, weight] of voices) {
      const osc = ctx.createOscillator(), gain = ctx.createGain();
      const start = at + delay, end = start + duration;
      osc.frequency.setValueAtTime(frequency * ratio, start);
      osc.frequency.exponentialRampToValueAtTime(frequency * ratio * (kind === 'laugh' ? .79 : 1), end);
      gain.gain.setValueAtTime(.00001, start);
      gain.gain.exponentialRampToValueAtTime(level * weight, start + .018);
      gain.gain.exponentialRampToValueAtTime(.00001, end);
      osc.connect(gain).connect(destination);
      osc.start(start); osc.stop(end);
      osc.onended = () => { osc.disconnect(); gain.disconnect(); };
    }
  }
  if (kind === 'laugh') {
    [[175,0],[165,.21],[147,.44]].forEach(([pitch,t]) => tone(pitch,t,.235,.082,[[1,.7],[2,1],[3,.65],[5,.18]]));
  } else if (kind === 'finale') {
    [[523.25,.2],[659.25,.38],[783.99,.56],[1046.5,.78]].forEach(([pitch,t]) => tone(pitch,t,.7,.045,[[1,1],[2,.2],[3,.06]]));
  } else if (kind === 'unwrap') {
    tone(392,0,.24,.065,[[1,1],[2,.28],[3,.12]]);
    tone(587.33,.12,.44,.065,[[1,1],[2,.24],[3,.08]]);
  } else {
    tone(659.25,0,.38,.058,[[1,1],[2,.38],[2.76,.12]]);
  }
}
