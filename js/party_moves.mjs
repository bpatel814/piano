import { sound } from './audio.mjs?v=48a8dc7';
import { prefersStill, react } from './family_reactions.mjs?v=48a8dc7';

const notes = {Daddy:'G4',Mommy:'C5',Ba:'A4',Hiralba:'E5',Grandpa:'B4',Veer:'D5',Ishan:'E5',Fia:'D5','Valley friend':'G5',Rayna:'F5'};

export function initPartyTouches() {
  let beat = 0, lastBeat = -Infinity;
  document.addEventListener('piano:party', () => { beat=0; lastBeat=-Infinity; });
  document.addEventListener('piano:partykey', ({detail}) => {
    if (detail.song === 'twinkle' || document.querySelector('.gift-party')) return;
    const now = performance.now();
    if (now-lastBeat < 180) return;
    lastBeat = now;
    const guests = Array.from(document.querySelectorAll('#birthday-guest-art,#family-scene .fam'))
      .filter(img => !img.closest('[data-moving],[data-fed="eating"]') && img.getClientRects().length);
    if (!guests.length) return;
    const next = guests[beat++ % guests.length];
    // After the anthem the family listens proudly; nobody dances to it.
    const still = prefersStill() || document.body.dataset.songScene === 'anthem';
    react(next,[still ? 'proud' : beat%2 ? 'dance-left' : 'dance-right'],650);
  });
  document.addEventListener('pointerdown', e => {
    if (e.button !== 0 || !document.body.matches('.celebrating') || document.body.dataset.guestMood === 'sleepy' || document.querySelector('#settings').open) return;
    const actor = e.target.closest('#birthday-guest,#family-scene .fam');
    if (!actor || actor.dataset.moving || actor.dataset.fed === 'eating') return;
    // While the cake is being shared, a guest who is still waiting gets a slice for that touch instead (party_serving.mjs).
    if (document.body.dataset.serving === 'cake' && !actor.dataset.fed && document.querySelector('#party-plates button:not(:disabled)')) return;
    const img = actor.matches('img') ? actor : actor.querySelector('#birthday-guest-art');
    const who = img.dataset.personId;
    actor.dataset.moving = 'yes';
    sound(notes[who],false,true);
    react(img,prefersStill()||document.body.dataset.songScene==='anthem'?['proud']:['dance-left','dance-right','dance-finish'],240,440);
    setTimeout(() => { delete actor.dataset.moving; },930);
  });
}
