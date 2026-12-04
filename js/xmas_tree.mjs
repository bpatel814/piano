import {currentSeason} from './season.mjs?v=c4a4d08';

const key = 'birthday-piano-x-tree-';
export const firstFamily = ['Mommy','Daddy','Grandpa','Hiralba','Ba'];
const colors = ['red','blue','heart','gold'];
const memory = new Map();
function location() {
  const {day} = currentSeason();
  const year = Number(day.slice(0,4)) - Number(day.slice(5,7)==='01');
  let store;
  let preview = false;
  try {
    preview = Boolean(sessionStorage.getItem('birthday-piano-x-christmas-preview'));
    store = preview ? sessionStorage : localStorage;
  } catch {}
  return {store, id:key+year+(preview?'-preview':'')};
}
export function readTree() {
  const {store,id}=location();
  let data = memory.get(id);
  try { const saved=store?.getItem(id); if(saved) data=JSON.parse(saved); } catch {}
  if(!data || !Array.isArray(data.ornaments)) return {ornaments:[], gold:[]};
  return {...data, ornaments:data.ornaments.filter(o=>o && typeof o.day==='string' && typeof o.color==='string'), gold:Array.isArray(data.gold)?data.gold:[]};
}
export function changeTree(change) {
  const {store,id}=location(), data=readTree();
  change(data);
  memory.set(id,data);
  try {store?.setItem(id,JSON.stringify(data));} catch {}
  return data;
}
export function addSongGift({song,who}) {
  const {day,season}=currentSeason();
  if(!season) return;
  changeTree(data=>{
    if(data.ornaments.filter(o=>o.day===day).length>=3) return;
    const index=data.ornaments.length;
    data.ornaments.push({day, color:colors[index%colors.length], who:firstFamily[index]||who, song});
  });
}
export function rememberBell(phrase) {
  if(!currentSeason().season || !Number.isInteger(phrase) || phrase<0 || phrase>4) return;
  changeTree(data=>{if(!data.gold.includes(phrase)) data.gold.push(phrase);});
}
export function learnedBells(data) {
  return [...new Set([...data.gold, ...(window.pianoLearning?.ownedLines('jingle') || [])])].filter(x=>Number.isInteger(x)&&x>=0&&x<5).sort();
}
export function hangHere(data, x, y) {
  const ornament=data.ornaments.find(o=>o.open&&!o.at);
  if(!ornament) return false;
  // Snap a small miss onto the nearest branch of the tree's taper.
  const height=Math.max(.20,Math.min(.85,y));
  const reach=.08+height*.43;
  ornament.at=[Math.max(.5-reach,Math.min(.5+reach,x)),height];
  return true;
}
