// Animate the existing two puppet poses, anchored at their feet.
export const stillMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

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
export function initDance(setPose) {
  const guest = document.querySelector('#birthday-guest');
  const art = document.querySelector('#birthday-guest-art');
  const jar = document.querySelector('#firefly-jar');
  let energy = 0, step = 0, lastTap = 0, timers = [], motion;

  function rest() {
    timers.forEach(clearTimeout);
    timers = [];
    motion?.cancel();
    energy = step = lastTap = 0;
    guest.dataset.dance = 'breathing';
    if (!document.body.matches('.celebrating')) setPose(document.body.dataset.guestMood === 'cheer');
  }
  for (const event of ['songstart','picker','reset','free']) document.addEventListener('piano:' + event, rest);
  document.addEventListener('piano:songend', () => {
    timers.forEach(clearTimeout);
    motion?.cancel();
  });
  document.addEventListener('piano:note', ({detail: d}) => {
    const mood = document.body.dataset.guestMood;
    if (mood === 'ride' || mood === 'sleepy') { rest(); return; }
    timers.forEach(clearTimeout);
    const now = performance.now();
    energy = Math.min(10, Math.max(0, energy - Math.max(0, now - lastTap - 600) / 620) + (d.stage === 1 && d.correct ? 1.35 : 1));
    lastTap = now;
    step++;
    const level = energy >= 7.5 ? 3 : energy >= 3.5 ? 2 : 1;
    guest.dataset.dance = ['breathing','bounce','step','dance'][level];
    const dear = d.song === 'birthday' && d.phrase === 2 && d.note >= 4;
    const side = step % 2 ? 1 : -1;
    setPose(mood === 'cheer' || (stillMotion() ? !!(step % 2) : dear || d.lineEnd || (level === 3 && step % 2)));
    motion?.cancel();
    if (!stillMotion()) {
      const hop = dear ? 24 : d.lineEnd ? 17 : level * 3;
      const lean = side * (level === 1 ? 1.8 : level * 2.4);
      motion = art.animate([
        {transform:'translateY(-1%) scale(1.025,.97)'},
        {transform:'translate(' + (level > 1 ? side * 5 : 0) + '%,-' + hop + '%) rotate(' + lean + 'deg)', offset:.4},
        {transform:'none'}
      ], {duration:dear || d.lineEnd ? 530 : 320, easing:'ease-out'});
    }
    timers = [setTimeout(() => { guest.dataset.dance = level > 1 ? 'step' : 'bounce'; },1800),
      setTimeout(()=>{guest.dataset.dance = 'bounce';setPose(mood === 'cheer');},3300),setTimeout(rest,5400)];
  });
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
    if (!document.body.matches('.celebrating')) rest();
  }).observe(document.body,{attributes:true,attributeFilter:['data-guest-mood']});
  rest();
}