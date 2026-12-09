import { sound } from './audio.mjs?v=2d6d9f9';
import { game } from './state.mjs?v=2d6d9f9';
import { hotspot, image, pulse, world } from './song_world.mjs?v=2d6d9f9';

export const lamb = world('dance', el => {
  const meadow = hotspot(el,'meadow','Play with the lamb',()=>{},null);
  const friend = image(el,'little-lamb','lamb');
  friend.dataset.partyObstacle = '';
  let drag;
  function move(x,y) {
    const r=el.getBoundingClientRect(), stage=document.querySelector('#stage').getBoundingClientRect();
    const half=friend.offsetWidth/2, foot=friend.offsetHeight*.62;
    const px=Math.min(innerWidth-half,Math.max(half,x));
    const py=Math.min(stage.bottom-4,Math.max(stage.top+foot,y));
    // Let her call the lamb into any open part of the meadow, including its tappable patch.
    // Its box is anchored at 50% across, 78% down; the drawing is centered inside that box.
    const scale=Math.min(friend.offsetWidth/friend.naturalWidth,friend.offsetHeight/friend.naturalHeight);
    const w=friend.naturalWidth*scale,h=friend.naturalHeight*scale;
    const top=py-friend.offsetHeight*.78+(friend.offsetHeight-h)/2;
    for (const guest of document.querySelectorAll('#family-scene .fam,#birthday-guest')) {
      const g=guest.getBoundingClientRect();
      if(px+w/2>g.left && px-w/2<g.right && top+h>g.top && top<g.bottom) return;
    }
    friend.style.left=(px-r.left)+'px';friend.style.top=(py-r.top)+'px';
  }
  function pet() {
    pulse(friend,[{rotate:'0deg'},{rotate:'-8deg'},{rotate:'7deg'},{rotate:'0deg'}],480);
    const heart=image(el,'pet-heart','heart');
    const r=friend.getBoundingClientRect(), box=el.getBoundingClientRect();
    heart.style.left=(r.left-box.left+r.width*.35)+'px';heart.style.top=(r.top-box.top)+'px';
    setTimeout(()=>heart.remove(),1150);
    sound('E5',false,true);
  }
  function down(e) {
    if(!el.dataset.finished||game.free||document.querySelector('#settings').open||e.clientY>document.querySelector('#stage').getBoundingClientRect().bottom)return;
    if(e.target.closest('button,a,[role=button],#family-scene .fam,#birthday-guest')&&e.target!==meadow)return;
    drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    move(e.clientX,e.clientY);
  }
  function track(e) {
    if(drag?.id!==e.pointerId)return;
    if(Math.hypot(e.clientX-drag.x,e.clientY-drag.y)>8)drag.moved=true;
    move(e.clientX,e.clientY);
  }
  function up(e) {if(drag?.id!==e.pointerId)return;if(!drag.moved)pet();drag=null;}
  function cancel(e) {if(drag?.id===e.pointerId)drag=null;}
  document.addEventListener('pointerdown',down);document.addEventListener('pointermove',track);
  document.addEventListener('pointerup',up);document.addEventListener('pointercancel',cancel);
  return {
    draw(state) {
      const lines=state.complete ? 4 : state.phrase;
      friend.style.left=(84-lines*21)+'%';
    },
    line() {pulse(friend,[{translate:'-50% -78%'},{translate:'-50% -119%'},{translate:'-50% -78%'}],600);},
    cleanup() {
      document.removeEventListener('pointerdown',down);document.removeEventListener('pointermove',track);
      document.removeEventListener('pointerup',up);document.removeEventListener('pointercancel',cancel);
    },
  };
});

