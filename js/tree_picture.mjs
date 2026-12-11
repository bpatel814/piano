import {image as picture} from './keepsake_scene.mjs?v=5f02658';
import {personArt} from './people.mjs?v=5f02658';
import {learnedBells} from './xmas_tree.mjs?v=5f02658';
const seasonArt = name => './art/season/'+name+'.webp';
function positioned(img,x,y) {
  img.style.left=(x*100)+'%'; img.style.top=(y*100)+'%';
  return img;
}
export function ornamentArt(o) {
  const node=document.createElement('span'); node.className='tree-ornament';
  node.append(picture(seasonArt('ornament-'+o.color)));
  const face=picture(personArt(o.who || 'Mommy','wave','xmas'));face.className='ornament-face';node.append(face);
  return node;
}
export function branches(data,large=false,bells=learnedBells(data)) {
  const tree=document.createElement('span');tree.className='practice-tree';
  // The child's ornaments remain visible even when the Christmas Eve lights come on.
  tree.append(picture(seasonArt('tree-bare')));
  if(data.star) {
    const lights=picture(seasonArt('lights'));lights.className='tree-lights';
    tree.append(lights);
    const star=picture(seasonArt('star'));star.className='tree-star';tree.append(star);
  }
  for(const o of data.ornaments.filter(o=>o.at)) tree.append(positioned(ornamentArt(o),...o.at));
  for(const i of bells){
    const bell=picture('./art/songs/bell.webp');bell.className='tree-bell';
    tree.append(positioned(bell,[.42,.57,.32,.51,.67][i],[.29,.36,.44,.48,.52][i]));
  }
  if(large) tree.classList.add('large');
  return tree;
}
