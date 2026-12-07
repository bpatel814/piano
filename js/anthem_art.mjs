import { familyPoses } from './family_pose_catalog.mjs?v=66437af';

export function anthemPose(who, applauding = false) {
  const poses = familyPoses[who.toLowerCase()];
  if (poses?.includes('anthem-proud')) return 'anthem-proud';
  return applauding ? 'everyday-clap' : 'proud';
}

// Both stages use one hoist. Its shaft and the cloth always share the same origin.
export function makeAnthemMast() {
  const mast = document.createElement('div');
  mast.className = 'anthem-mast';
  const pole = new Image(), flag = new Image();
  pole.className = 'anthem-pole';
  pole.src = './art/songs/flagpole.webp';
  pole.alt = '';
  flag.className = 'anthem-flag';
  flag.src = './art/songs/flag.webp';
  flag.alt = 'The Indian tricolour on its flagpole';
  mast.append(pole, flag);
  return mast;
}
