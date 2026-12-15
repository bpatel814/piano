// Fit the guests around their host, keeping clear of the painted cake, keys and live controls.
// Candidate seats include obstacle edges, so a corner seat still fits between two controls.
export function seatFamily(layer, floor, obstacles, sizes) {
  const actors = Array.from(layer.children);
  const width = innerWidth;
  const isPhone = innerHeight <= 500;
  const birthday = document.body.dataset.songScene === 'birthday';
  const maxHeight = isPhone ? Math.min(110,innerHeight*.30) :
    birthday ? Math.min(264,width*.214,floor*.4) : Math.min(204,width*.166);
  const minHeight = Math.min(maxHeight,isPhone ? 90 : width*.1465);
  const margin = 5;
  const overlap = (a,b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
  const order = actors.map((img,i) => {
    const [w,h] = sizes[img.dataset.who];
    const front = ['Mommy','Daddy','Rayna','Hiralba'].includes(img.dataset.who);
    const x = actors.length === 1 ? .25 : .065 + .87*i/(actors.length-1);
    return {img,ratio:w/h,x,y:front ? .945 : .665};
  }).sort((a,b)=>b.ratio-a.ratio);
  const heights = [maxHeight,...(birthday && !isPhone ? [maxHeight*.95,maxHeight*.90] : []),
    (maxHeight+minHeight)/2,minHeight,minHeight*.92,minHeight*.82,minHeight*.72];
  // Crowded sets can have room on both sides while the center is occupied by a toy.
  // Seat from either aisle before reducing the size of everyone on stage.
  const from = x => [...order].sort((a,b)=>Math.abs(a.x-x)-Math.abs(b.x-x));
  const seatOrders = [order, from(0), from(1), from(.5), from(.25), from(.75)];
  // On shallow stages try packing from the aisle before shrinking the guests.
  if (isPhone) seatOrders.push(order.map(actor => ({...actor, x:1, y:1})));
  for (const height of heights) for (const seating of seatOrders) {
    const blocked = [...obstacles], plan=[];
    for (const actor of seating) {
      const w = height*actor.ratio, aimX=width*actor.x-w/2, aimY=floor*actor.y-height;
      const xs = [aimX, margin, width-w-margin], ys=[aimY,margin,floor-height-margin];
      for (const b of blocked) {
        xs.push(b.l-w-margin,b.r+margin);
        ys.push(b.t-height-margin,b.b+margin);
      }
      let best=null, score=Infinity;
      for (const x of xs) for (const y of ys) {
        if (x<margin-.01 || y<margin-.01 || x+w>width-margin+.01 || y+height>floor-margin+.01) continue;
        const rect={l:x,r:x+w,t:y,b:y+height};
        const cost=Math.pow(x-aimX,2)+Math.pow((y-aimY)*1.22,2) + Math.pow(Math.max(0,floor*.51 - rect.b)*5,2);
        if (cost < score && !blocked.some(b=>overlap(rect,b))) { best=rect;score=cost; }
      }
      if (!best) break;
      blocked.push(best);
      plan.push({img:actor.img,rect:best,w});
    }
    if (plan.length !== actors.length) continue;
    for (const {img,rect,w} of plan) {
      Object.assign(img.style,{left:rect.l+'px',top:rect.t+'px',height:height+'px',width:w+'px'});
      // A walk-in stops short of a neighboring button or guest even in a tight seat.
      const left = rect.l+w/2<width/2;
      let clearance = 36;
      for (const other of blocked) {
        if (other===rect || other.b<rect.t-6 || other.t>rect.b+6) continue;
        if (left && other.r<=rect.l) clearance=Math.min(clearance,rect.l-other.r);
        if (!left && other.l>=rect.r) clearance=Math.min(clearance,other.l-rect.r);
      }
      img.style.setProperty('--entry',(left?-1:1)*Math.max(0,clearance-3)+'px');
      img.style.setProperty('--toward',rect.l+w/2<width/2?'1':'-1');
    }
    return true;
  }
  return false;
}
