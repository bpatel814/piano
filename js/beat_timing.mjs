const bounded = value => Math.min(3000, Math.max(210, value));
const median = values => [...values].sort((a,b)=>a-b)[Math.floor(values.length / 2)];

// Divide by the written length of the previous note. A two-beat rest between
// attacks can then be compared with a one-beat rest at the child's own pace.
export function rhythmTracker(initialTempo) {
  let samples = [], tempo = initialTempo, strength = 0, previous;
  return {
    reset() { samples=[]; tempo=initialTempo; strength=0; previous=undefined; },
    tap(at, duration, followTempo = false) {
      const prior=previous;
      previous={at,duration};
      if (!prior) return {tempo,level:0};
      const gap=at-prior.at;
      if (gap>Math.max(4200,tempo*prior.duration*2.6) || gap<=0) {
        samples=[]; strength=0;
        return {tempo,level:0};
      }
      const measure=gap/prior.duration;
      const expected=tempo*prior.duration;
      const tolerance=Math.min(.43*expected,Math.max(85,.27*expected));
      const settled=followTempo || samples.length>=2;
      const steady=Math.abs(gap-expected)<=tolerance;
      if (settled) strength=Math.max(0,Math.min(8,strength+(steady?1:-3)));
      samples.push(measure);
      if (samples.length>5) samples.shift();
      if (!followTempo && samples.length>=2) {
        const middle=median(samples);
        const close=samples.filter(t=>Math.abs(t-middle)<=middle*.25);
        if (middle>=195 && middle<=3100 && close.length>=Math.ceil(samples.length*.6))
          tempo=bounded(median(close));
      }
      return {tempo,level:strength>=6?2:strength>=3?1:0,steady:settled?steady:undefined};
    },
  };
}
const key='birthday-piano-x-beat-v1';
const validPair=p=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isSafeInteger(n)&&n>=0)&&p[0]<=p[1];
function read() {
  try { const d=JSON.parse(localStorage.getItem(key)); if(d?.v===1 && d.days && typeof d.days==='object')return d.days; } catch {}
  return {};
}
export function recordSpacing(song,day,steady) {
  const days=read();
  const entry=days[day] && typeof days[day]==='object' ? days[day] : {};
  const [good,total]=validPair(entry[song])?entry[song]:[0,0];
  entry[song]=[good+Number(steady),total+1];days[day]=entry;
  try {localStorage.setItem(key,JSON.stringify({v:1,days}));} catch {}
}
export function deleteBeatHistory() { try { localStorage.removeItem(key); } catch {} }
export function weekSpacing(song,now=new Date(),days=read()) {
  return [0,7].map(ago=>{
    const end=new Date(now);end.setHours(0,0,0,0);end.setDate(end.getDate()+1-ago);
    const start=new Date(end);start.setDate(start.getDate()-7);
    let good=0,total=0;
    for(const [day,entry] of Object.entries(days)){
      const date=new Date(day+'T12:00:00'),counts=entry?.[song];
      if(date>=start && date<end && validPair(counts)){good+=counts[0];total+=counts[1];}
    }
    return {good,total};
  });
}
export function timingSummary(song) {
  const [current,previous]=weekSpacing(song);
  const show=({good,total})=>total?good+' of '+total+' spaces near her beat ('+Math.round(good/total*100)+'%)':'no measured spaces yet';
  return 'Spacing between correct notes at her own pace. Last seven days: '+show(current)+'. Previous seven days: '+show(previous)+'. Long pauses and the first few notes of a run are left out.';
}
