import { initShine } from './shine.mjs?v=9500cb2';
import { prefersStill, react, stopReaction, stopReactions, warmDance } from './family_reactions.mjs?v=9500cb2';
export const stillMotion = prefersStill;

// The window frames the driver's visible face. The sleigh rider travels with the team.
// Sample the living seat once per frame so another key can move it mid-orbit.
function orbitMovingRider(jarBox, rider, stageGuest) {
  const lights = Array.from({length:5}, () => {
    const light = document.createElement('span');
    light.className = 'party-jar-fly';
    Object.assign(light.style,{left:'0',top:'0',opacity:'0'});
    document.body.append(light);
    return light;
  });
  const start = performance.now();
  function frame(now) {
    const progress = Math.max(0,(now-start)/2100);
    const finale = document.body.matches('.celebrating');
    if (progress>=1 || document.body.matches('.choosing,.free-play') ||
        (!rider.isConnected && !finale) || stillMotion()) {
      lights.forEach(light=>light.remove());
      return;
    }
    const box = (finale ? stageGuest : rider).getBoundingClientRect();
    const travel = Math.min(1,progress/.28);
    const blend = travel*travel*(3-2*travel);
    const turn = Math.max(0,(progress-.28)/.72);
    const startX = jarBox.left+jarBox.width*.5, startY=jarBox.top+jarBox.height*.3;
    lights.forEach((light,i)=>{
      const angle = 2*Math.PI*(i/lights.length+turn);
      const x = box.left+box.width*(.5+.55*Math.cos(angle));
      const y = box.top+box.height*(.44+.34*Math.sin(angle));
      light.style.transform='translate('+((1-blend)*startX+blend*x)+'px,'+
        ((1-blend)*startY+blend*y-Math.sin(Math.PI*travel)*18)+'px)';
      light.style.opacity=String(Math.min(1,progress/.13,(1-progress)/.16));
    });
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
export function initDance() {
  initShine();
  const guest = document.querySelector('#birthday-guest');
  const art = document.querySelector('#birthday-guest-art');
  const jar = document.querySelector('#firefly-jar');
  let energy = 0, step = 0, lastTap = 0, lastFrame = -Infinity, restTimer;

  function rest() {
    clearTimeout(restTimer);
    stopReactions();
    energy = step = lastTap = 0;
    lastFrame = -Infinity;
    guest.dataset.dance = 'breathing';
  }
  for (const event of ['songstart','picker','pick','reset','free','songend','season'])
    document.addEventListener('piano:' + event, rest);
  document.addEventListener('piano:pick', ({detail}) => warmDance(detail.who));
  document.addEventListener('visibilitychange', () => { if (document.hidden) rest(); });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change',rest);
  if (!document.body.matches('.choosing')) warmDance(art.dataset.personId);
  document.addEventListener('piano:note', ({detail: d}) => {
    const mood = document.body.dataset.guestMood;
    // The Christmas sleigh and the lullaby animate their own seated and sleeping people.
    if (mood === 'sleepy' || d.song === 'jingle' || document.body.matches('.choosing:not(.selecting),.free-play,.celebrating')) return;
    // The anthem is played straight: the listener stands still and only looks proud at the end of a line.
    if (d.song === 'anthem') { if (d.advanced && d.lineEnd && art) react(art,['proud'],950); return; }
    const target = d.song === 'bus' ? document.querySelector('.driver-seat .rider') : art;
    if (!d.advanced || !target) return;
    const now = performance.now();
    energy = Math.min(10, Math.max(0, energy - Math.max(0, now - lastTap - 600) / 620) + (d.stage === 1 && d.correct ? 1.35 : 1));
    lastTap = now;
    const level = energy >= 7.5 ? 3 : energy >= 3.5 ? 2 : 1;
    guest.dataset.dance = ['breathing','bounce','step','dance'][level];
    clearTimeout(restTimer);
    restTimer = setTimeout(rest,3600);
    if (stillMotion()) {
      if (d.lineEnd) react(target,['proud'],950);
      return;
    }
    // A glissando can deliver eight notes in a frame. Keep the figure readable while every note still sounds.
    if (now-lastFrame < 115 && !d.lineEnd) return;
    lastFrame = now;
    const left = ++step % 2 === 1;
    const pose = d.lineEnd || (level===3 && step%4===0) ? 'dance-finish' : left ? 'dance-left' : 'dance-right';
    react(target,[pose],level===1 ? 550 : 820);
  });
  document.addEventListener('piano:lineowned', ({detail}) => {
    if (detail.song === 'twinkle' || detail.song === 'jingle' || document.body.matches('.choosing,.free-play,.celebrating')) return;
    const target = detail.song === 'bus' ? document.querySelector('.driver-seat .rider') : art;
    if (!target) return;
    detail.handled = true;
    react(target,stillMotion()||detail.song==='anthem'?['proud']:['clap','proud'],300,2200);
  });
  const picker = document.querySelector('#birthday-pictures');
  new MutationObserver(records => {
    if (!document.body.matches('.choosing:not(.selecting)') || stillMotion()) return;
    for (const {target} of records) {
      if (!target.matches('button.today-wave:not(.played):not(.family-hop)') || !target.clientWidth) continue;
      const image = target.firstElementChild;
      if (image?.dataset.personPose === 'wave') react(image,['dance-left','dance-right'],310,380);
    }
  }).observe(picker,{subtree:true,attributes:true,attributeFilter:['class']});
  let wasFull = false;
  new MutationObserver(() => {
    const full = jar.classList.contains('jar-full');
    if (full && !wasFull && !stillMotion()) {
      const a = jar.getBoundingClientRect(), b = guest.getBoundingClientRect();
      const riding = document.body.dataset.guestMood === 'ride' && !document.body.matches('.celebrating');
      const rider = riding && document.querySelector('.song-world .driver-seat, .song-world .sleigh-rider');
      if (a.width && rider) orbitMovingRider(a, rider, guest);
      else if (a.width && b.width && !riding) {
        for (let i=0;i<5;i++) {
          const fly=document.createElement('span');
          fly.className='party-jar-fly';
          document.body.append(fly);
          const frames=[{left:a.left+a.width*.5+'px',top:a.top+a.height*.3+'px',opacity:0}];
          for(let k=0;k<=12;k++) {
            const angle=(i/5+k/12)*Math.PI*2;
            frames.push({left:b.left+b.width*(.5+Math.cos(angle)*.54)+'px',
              top:b.top+b.height*(.45+Math.sin(angle)*.30)+'px',opacity:k===12?0:1,offset:.28+.72*k/12});
          }
          fly.animate(frames,{duration:2000+i*80,easing:'ease-in-out'}).onfinish=()=>fly.remove();
        }
      }
    }
    wasFull=full;
  }).observe(jar,{attributes:true,attributeFilter:['class']});
  new MutationObserver(() => {
    if (!document.body.matches('.celebrating')) stopReaction(art);
  }).observe(document.body,{attributes:true,attributeFilter:['data-guest-mood']});
  rest();
}
