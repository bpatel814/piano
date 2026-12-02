let lastKey = null;
let pending = false;
let landed;
const again = document.querySelector('#child-again');
const sticker = document.querySelector('#child-earned-sticker');

function fly() {
  if (!pending || !lastKey || sticker.hidden || again.hidden || document.body.classList.contains('choosing')) return;
  const end = sticker.getBoundingClientRect();
  if (!end.width || !end.height || getComputedStyle(again).visibility !== 'visible') return;
  pending = false;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const star = sticker.cloneNode(false);
  star.removeAttribute('id');
  star.className = 'ks-flying-star';
  star.style.width = end.width + 'px';
  star.style.height = end.height + 'px';
  star.style.left = end.left + 'px';
  star.style.top = end.top + 'px';
  document.body.append(star);
  const dx = lastKey.x - end.left - end.width / 2;
  const dy = lastKey.y - end.top - end.height / 2;
  sticker.style.opacity = '0';
  const travel = star.animate([
    {transform:'translate('+dx+'px,'+dy+'px) scale(1.45) rotate(-18deg)'},
    {transform:'translate('+dx*.47+'px,'+(dy*.5-32)+'px) scale(1.65) rotate(6deg)',offset:.5},
    {transform:'none'}
  ], {duration:850,easing:'ease-in-out'});
  landed = () => { travel.cancel(); star.remove(); sticker.style.removeProperty('opacity'); landed = null; };
  travel.onfinish = landed;
}

function clear() {
  pending = false;
  lastKey = null;
  landed?.();
}

document.addEventListener('piano:note', ({detail}) => {
  const k = document.querySelector('#keys [data-note="'+detail.key+'"]');
  if (!k) return;
  const r = k.getBoundingClientRect();
  lastKey = {x:r.left+r.width/2,y:r.top+r.height*.60};
});
document.addEventListener('piano:songend', () => { pending = true; requestAnimationFrame(fly); });
for (const event of ['picker','songstart','reset']) document.addEventListener('piano:'+event,clear);
const observer = new MutationObserver(() => { if (pending) requestAnimationFrame(fly); });
observer.observe(document.body,{attributes:true,attributeFilter:['class']});
observer.observe(again,{attributes:true,attributeFilter:['hidden']});
observer.observe(sticker,{attributes:true,attributeFilter:['hidden']});
