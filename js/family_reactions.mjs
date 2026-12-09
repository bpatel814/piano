import { anthemPose } from './anthem_art.mjs?v=896654e';
import { personArt, setPersonArt } from './people.mjs?v=896654e';

const active = new Map();
const warmed = new Set();
export const prefersStill = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

function dressed(pose) {
  if (document.body.dataset.season !== 'xmas') return pose === 'clap' ? 'everyday-clap' : pose;
  return pose === 'clap' ? 'clap' : 'winter-' + pose;
}

export function warmDance(who) {
  if (!who) return;
  for (const pose of ['dance-left','dance-right','dance-finish','proud']) {
    const url = personArt(who,dressed(pose));
    if (warmed.has(url)) continue;
    warmed.add(url);
    const im = new Image();
    im.src = url;
    im.decode?.().catch(() => {});
  }
}

export function stopReaction(img) {
  const entry = active.get(img);
  if (!entry) return;
  clearTimeout(entry.timer);
  active.delete(img);
  if (img.isConnected && img.dataset.personId === entry.who && img.dataset.personPose === entry.last)
    setPersonArt(img,entry.who,entry.rest);
}

// A later note, a different person or a scene change takes ownership of the same image.
export function react(img, poses, frameMs, holdMs = frameMs) {
  if (!img?.isConnected || !img.dataset.personId || img.dataset.winterPose) return;
  const who = img.dataset.personId;
  const old = active.get(img);
  clearTimeout(old?.timer);
  const rest = old?.who === who && old.last === img.dataset.personPose ? old.rest : img.dataset.personPose;
  const entry = {who,rest,timer:0,last:null};
  active.set(img,entry);
  function frame(i) {
    if (active.get(img) !== entry) return;
    if (!img.isConnected || img.dataset.personId !== who || (i && img.dataset.personPose !== entry.last)) {
      active.delete(img);
      return;
    }
    entry.last = document.body.dataset.songScene === 'anthem' ? anthemPose(who) : dressed(poses[i]);
    setPersonArt(img,who,entry.last);
    const done = i + 1 === poses.length;
    entry.timer = setTimeout(done ? () => stopReaction(img) : () => frame(i+1), done ? holdMs : frameMs);
  }
  frame(0);
}

export function stopReactions() {
  for (const img of active.keys()) stopReaction(img);
}
