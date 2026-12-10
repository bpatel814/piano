// First: read the save of whoever is playing on this iPad.
import './player_store.mjs?v=e3f0024';
import { SONGS } from '../song.mjs?v=e3f0024';
import { ownedLines, recordFor } from './learn_progress.mjs?v=e3f0024';

const $ = id => document.getElementById(id);
const labels = ['The first key I tapped made a sound.', 'After I held a key for a second and lifted, it rang on.', 'In fullscreen, the Home house was clear of the system X.'];
let touchWidth = 'Touch this page to measure';
let main;
try { main = JSON.parse(localStorage.getItem('birthday-piano-prototype-v1')); } catch {}
const dates = new Set(Array.from({length:7}, (_,i) => {
  const d=new Date(); d.setDate(d.getDate()-i);
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,'0'), String(d.getDate()).padStart(2,'0')].join('-');
}));
const gaps = [], gold = [];
let right = 0, total = 0;
const hill = ['birthday','jingle','twinkle','anthem'];
for (const id of [...hill, ...Object.keys(SONGS).filter(k=>!hill.includes(k))]) {
  const song = SONGS[id];
  const rec = recordFor(id);
  const notes = rec.latest?.notes || [];
  for (let i=1; i<notes.length; i++) {
    const gap = notes[i].ms - notes[i-1].ms;
    if (gap >= 0) gaps.push(gap);
  }
  for (const [day, counts] of Object.entries(rec.days)) {
    if (dates.has(day)) { right += counts[0]; total += counts[1]; }
  }
  gold.push(song.title + ' ' + ownedLines(id).length + '/' + song.phrases.length);
}
gaps.sort((a,b)=>a-b);
const median = gaps.length && (gaps[Math.floor((gaps.length-1)/2)] + gaps[Math.floor(gaps.length/2)])/2;
const practice = [
  ['Saved step', main?.stage ?? 'No saved step here'],
  ['Automatic', main ? main.autoMove === false ? 'Off' : 'On' : 'No save here'],
  ['Gold lines', gold.join(' · ')],
  ['Usual time between keys', gaps.length ? (median/1000).toFixed(1)+' s (median of '+gaps.length+' intervals in latest saved song takes)' : 'No saved take with two notes'],
  ['Right on first touch, last 7 days', total ? right+' of '+total+' ('+Math.round(right*100/total)+'%)' : 'No recorded touches']
];
function draw(id, rows) {
  $(id).replaceChildren(...rows.flatMap(([k,v])=>{
    const label=document.createElement('dt'), value=document.createElement('dd');
    label.textContent=k; value.textContent=v; return [label,value];
  }));
}
function device() {
  const s = getComputedStyle($('edges'));
  return [
    ['Build', new URL(import.meta.url).searchParams.get('v') || 'local checkout'],
    ['Screen / game viewport', screen.width+' × '+screen.height+' / '+innerWidth+' × '+innerHeight+' CSS px'],
    ['Opened in', navigator.standalone || matchMedia('(display-mode: standalone)').matches ? 'Home Screen app' : 'Browser tab'],
    ['Safe edges (top, right, bottom, left)', [s.paddingTop,s.paddingRight,s.paddingBottom,s.paddingLeft].join(' / ')],
    ['Finger contact width',touchWidth]
  ];
}
draw('practice', practice);
const refresh = () => draw('device',device());
refresh(); addEventListener('resize',refresh);
addEventListener('pointerdown',e=>{if(e.pointerType==='touch'){touchWidth=e.width>1?e.width.toFixed(1)+' CSS px':'1 CSS px (size unspecified)';refresh();}}, {passive:true});
labels.forEach((text,index)=>{
  const field=document.createElement('fieldset'), title=document.createElement('legend');
  title.textContent=text; field.append(title);
  for(const choice of ['Yes','No']) {
    const label=document.createElement('label'), input=document.createElement('input');
    input.type='radio';input.name='check'+index;input.value=choice;
    label.append(input,choice);field.append(label);
  }
  $('checks').append(field);
});
$('copy').onclick=async()=>{
  const observations=labels.map((text,i)=>[text, document.querySelector('input[name="check'+i+'"]:checked')?.value || 'Not checked']);
  const report=['Rayna’s Piano · iPad check', ...[...device(),...practice,...observations].map(([k,v])=>k+' — '+v)].join('\n');
  try {await navigator.clipboard.writeText(report);$('status').textContent='Copied. Paste it into the piano chat.';}
  catch {$('manual').hidden=false;$('manual').value=report;$('manual').focus();$('manual').select();$('status').textContent='Select Copy to copy this check.';}
};
