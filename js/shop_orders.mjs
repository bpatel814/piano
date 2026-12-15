import {localDay} from './season.mjs?v=48a8dc7';
const saveKey='birthday-piano-x-ice-cream-shop-v1';
// Dec 8 2026, Balk: "keep valley. piano is no go". Rayna's Valley keeps the only ice cream shop.
// Retired, not deleted: set this to true to bring the Piano's shop back (the full shop test is in
// git history at 11d9309, tests/sec_ice_cream_shop.cjs). Her saved shop record is never touched while it is off.
export const shopInPiano=false;
const customers=['Daddy','Ba','Hiralba','Chellar','Mommy','Bear','Grandpa','Rayna','Veer','Ishan','Fia','Valley friend','Unicorn Kitty'];
const flavours=['strawberry','cocoa','vanilla','mint','mango'];
const toppings=['cherry','sprinkles','wafer'];
let memory={songs:0,served:0,matched:0,openDay:''};
export function shopRecord() {
  try {
    const data=JSON.parse(localStorage.getItem(saveKey));
    if(data && ['songs','served','matched'].every(k=>Number.isSafeInteger(data[k])&&data[k]>=0))memory=data;
  } catch {}
  return {...memory};
}
function update(fn) {
  const next=shopRecord();fn(next);memory=next;
  try {localStorage.setItem(saveKey,JSON.stringify(next));} catch {}
  return next;
}
export function earnShopVisit() {return update(r=>{r.songs++;r.openDay=localDay();});}
export function shopOpen(record) {return record.openDay===localDay();}
export function ingredients(record) {
  return {bases:['cone','cup'],flavours:flavours.slice(0,Math.min(5,2+record.songs)),
    toppings:toppings.slice(0,Math.min(3,record.songs))};
}
export function nextOrder(record) {
  const stock=ingredients(record), i=record.served;
  const count=record.matched>=7?3:record.matched>=2?2:1;
  const scoops=Array.from({length:count},(_,j)=>stock.flavours[(i+j)%stock.flavours.length]);
  return {who:customers[i%Math.min(customers.length,3+record.songs)],base:stock.bases[i%2],scoops,topping:stock.toppings[i%stock.toppings.length]};
}
export function serveOrder(order,made) {
  const exact=made.base===order.base && made.topping===order.topping && made.scoops.join()===order.scoops.join();
  return {exact,record:update(r=>{r.served++;if(exact)r.matched++;})};
}
