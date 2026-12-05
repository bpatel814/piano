import { sound } from './audio.mjs?v=32622b4';
import { FAMILY } from '../song.mjs?v=32622b4';
import { personImage, displayName } from './people.mjs?v=32622b4';
import { game } from './state.mjs?v=32622b4';
import { image, hotspot, pulse, world } from './song_world.mjs?v=32622b4';

export const bus = world('ride', el => {
  const bus = document.createElement('div'); bus.className = 'tour-bus'; bus.dataset.partyObstacle = ''; el.append(bus);
  const driver = document.querySelector('#who').value;
  const riders = FAMILY.filter(name=>name!==driver && !game.away.includes(name)).slice(0,4);
  let turns=0, rolls=0, doorTimer, hornTimer;
  const windows = riders.map((name, i) => {
    const seat=document.createElement('div'); seat.className='bus-seat'; seat.style.setProperty('--seat',i); bus.append(seat);
    seat.dataset.partyRider = name;
    const face=personImage(name,'wave','rider');
    seat.append(face);
    const window=hotspot(bus,'window','Wave to '+displayName(name),()=>{
      pulse(face,[{rotate:'0deg'},{rotate:'-12deg',translate:'0 -9%'},{rotate:'9deg'},{rotate:'0deg'}],650);
      sound(['C5','D5','E5','G5'][i],false,true);
    },null);
    window.style.setProperty('--seat',i); return {seat,window};
  });
  const driverSeat=document.createElement('div');driverSeat.className='bus-seat driver-seat';driverSeat.style.setProperty('--seat',4);bus.append(driverSeat);
  driverSeat.append(personImage(driver,'wave','rider'));
  image(bus,'bodywork','bus');
  const door = image(bus,'bus-door','door');
  function spin() {
    turns+=.85;rolls++;el.dataset.rolls=rolls;bus.style.setProperty('--turn',turns+'turn');
    pulse(bus,[{translate:'0 0'},{translate:'3% -1%'},{translate:'1% 0'}],700);
    sound('G4',false,true);
  }
  const wheels=[0,1].map((_,i)=>{
    const b=hotspot(bus,'wheel',i?'Front wheel':'Back wheel',spin);
    b.classList.add(i?'front':'back');return b;
  });
  const horn=hotspot(bus,'horn','Toot the horn',()=>{
    sound('G4',false,true);clearTimeout(hornTimer);hornTimer=setTimeout(()=>sound('C5',false,true),140);
    pulse(horn,[{scale:'1'},{scale:'.86'},{scale:'1'}],310);
  });
  function seats(n) {
    windows.forEach(({seat,window},i)=>{seat.hidden=i>=n;window.hidden=i>=n||!el.dataset.finished;});
  }
  return {
    draw(state,prior) {
      seats(state.complete ? 4 : state.phrase);
      const played = state.complete ? 28 : [0,9,15,24][state.phrase]+state.note;
      turns=played/8;
      bus.style.setProperty('--turn',turns+'turn');
      wheels.forEach(b=>b.disabled=!state.complete);
      horn.hidden=!state.complete;
      if(prior) pulse(bus,[{translate:'0 0'},{translate:'0 -2%'},{translate:'0 0'}],200);
    },
    line(i) {
      door.classList.add('open');clearTimeout(doorTimer);doorTimer=setTimeout(()=>door.classList.remove('open'),680);
      if(windows[i])pulse(windows[i].seat,[{translate:'0 100%'},{translate:'0 -8%'},{translate:'0 0'}],630);
    },
    toy() { seats(4);wheels.forEach(b=>b.disabled=false);horn.hidden=false; },
    cleanup() {clearTimeout(doorTimer);clearTimeout(hornTimer);},
  };
});

