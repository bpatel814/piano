import { sound } from './audio.mjs?v=bb9b349';
import { stillMotion } from './party_dance.mjs?v=bb9b349';

// Each movement uses the original painted, single-piece puppet.
const moves = {
  Daddy: ['G4','scale(1.12,.85)','translateY(-26%) rotate(-5deg)','translateY(-7%)','scale(1.07,.96)'],
  Mommy: ['C5','rotate(-8deg)','rotateY(88deg) translateY(-6%)','rotateY(218deg)','rotateY(350deg)'],
  Ba: ['A4','rotate(-9deg)','rotate(7deg) scaleX(.94)','rotate(-5deg) scaleX(1.06)','rotate(4deg)'],
  Grandpa: ['B4','skewX(5deg) rotate(-3deg)','skewX(-6deg) rotate(3deg)','skewX(5deg)','skewX(-3deg)'],
  Veer: ['D5','translate(-5%,-6%) rotate(-5deg)','translate(6%,-2%) rotate(5deg)','translate(-5%,-7%)','translate(5%,-2%)'],
  Ishan: ['E5','scale(1.08,.87)','translateY(-11%) scale(.96,1.06)','scale(1.07,.92)','translateY(-6%)'],
  'Valley friend': ['G5','translate(5%,-10%) rotate(40deg)','translate(0,-24%) rotate(150deg)','translate(-5%,-12%) rotate(262deg)','rotate(348deg)'],
  Rayna: ['F5','rotate(-8deg) scale(1.05,.95)','rotateY(95deg) translateY(-8%)','rotateY(235deg) rotate(8deg)','rotateY(350deg)']
};

export function initPartyTouches(idleArt) {
  document.addEventListener('pointerdown', e => {
    if (!document.body.classList.contains('celebrating') || document.querySelector('#settings').open) return;
    const actor = e.target.closest('#birthday-guest,#family-scene .fam');
    if (!actor || actor.dataset.moving) return;
    const who = actor.dataset.who || document.querySelector('#who').value;
    const image = actor.matches('img') ? actor : actor.querySelector('#birthday-guest-art');
    const [note,...motion]=moves[who];
    const partyPose=image.getAttribute('src');
    actor.dataset.moving='yes';
    sound(note,false,true);
    if (stillMotion()) image.src='./art/valley/'+idleArt[who]+'.webp';
    else image.animate(['none',...motion,'none'].map(transform=>({transform})),
      {duration:920,easing:'ease-in-out'});
    setTimeout(()=>{
      delete actor.dataset.moving;
      if (image.isConnected && document.body.matches('.celebrating') && image.getAttribute('src')==='./art/valley/'+idleArt[who]+'.webp') image.src=partyPose;
    },930);
  });
}