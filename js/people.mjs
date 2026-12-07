import { familyPoses } from './family_pose_catalog.mjs?v=66437af';

// Save IDs and card IDs keep their original spelling. Only labels use the family names Rayna says.
const names = { Mommy:'Mama', Grandpa:'Dada', Hiralba:'Hiral Ba', 'Valley friend':'Pip' };
export const displayName = who => names[who] || who;

const standing = {
  Rayna:'characters_family_child1_card', Mommy:'family_adult1_idle', Daddy:'family_adult2_idle',
  Grandpa:'family_grandpa_idle', Ba:'family_grandma_idle', Veer:'family_child2_idle',
  Ishan:'family_ishan_idle', 'Valley friend':'characters_pip_idle',
};
const slugFor = who => who === 'Valley friend' ? 'pip' : who.toLowerCase();

export function personArt(who, pose = 'wave', season = globalThis.document?.body?.dataset.season) {
  const slug = slugFor(who);
  const poses = familyPoses[slug] || [];
  const cheer = ['cheer','winter-cheer','gift','clap'].includes(pose);
  let requested = pose;
  if (season === 'xmas' && ['wave','cheer'].includes(pose)) requested = 'winter-' + pose;
  if (season !== 'xmas' && pose === 'clap') requested = 'everyday-clap';
  const winterFallback = season === 'xmas' && (cheer ? 'winter-cheer' : 'winter-wave');
  const available = [requested, winterFallback, cheer ? 'cheer' : 'wave', 'idle'].find(p => poses.includes(p));
  if (available) return './art/family/' + slug + '/' + available + '.webp';
  return './art/valley/' + (cheer ? 'celebrate_' + slug : standing[who]) + '.webp';
}

export function setPersonArt(img, who, pose = 'wave') {
  img.dataset.personId = who;
  img.dataset.personPose = pose;
  const seasonalPose = document.body.dataset.season === 'xmas' && img.dataset.winterPose;
  const src = personArt(who, seasonalPose || pose);
  if (img.getAttribute('src') !== src) img.src = src;
  return img;
}

export function personImage(who, pose = 'wave', className = '', winterPose) {
  const img = new Image();
  img.alt = '';
  img.className = className;
  img.draggable = false;
  if (winterPose) img.dataset.winterPose = winterPose;
  return setPersonArt(img, who, pose);
}

globalThis.document?.addEventListener('piano:season', () => {
  for (const img of document.querySelectorAll('img[data-person-id]'))
    setPersonArt(img, img.dataset.personId, img.dataset.personPose);
});
