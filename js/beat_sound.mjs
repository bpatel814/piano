function tone(ctx,bus,time,pitch,level,length) {
  const osc=ctx.createOscillator(), gain=ctx.createGain();
  osc.frequency.value=pitch;
  gain.gain.setValueAtTime(0,time);
  gain.gain.linearRampToValueAtTime(level,time+.025);
  gain.gain.exponentialRampToValueAtTime(.00008,time+length);
  osc.connect(gain).connect(bus);
  osc.onended=()=>{osc.disconnect();gain.disconnect();};
  osc.start(time);osc.stop(time+length+.02);
}
// Warm bass on alternate beats; one soft, upper chord tone answers on beat four.
export function beatSound(ctx,bus,time,tick,level,chord,secondsPerBeat) {
  if(level<1)return;
  if(tick%2===0) {
    tone(ctx,bus,time,chord[0],.055,Math.min(.72,secondsPerBeat*1.6));
    tone(ctx,bus,time,chord[0]*2,.011,Math.min(.39,secondsPerBeat));
  } else if(level===2 && tick%4===3) {
    tone(ctx,bus,time,chord[2]*2,.036,Math.min(.58,secondsPerBeat*1.4));
    tone(ctx,bus,time,chord[2]*4,.006,.22);
  }
}
