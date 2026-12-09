import { FAMILY, SONGS, validPerformance } from '../song.mjs?v=2d6d9f9';
import { concertSongIds } from './keepsake_carddata.mjs?v=2d6d9f9';

const storeKey = 'birthday-piano-x-keepsake';

function concert(value) {
  if (!value || !FAMILY.includes(value.who) || !(Object.hasOwn(SONGS, value.song) || concertSongIds.includes(value.song))
      || !Number.isSafeInteger(value.date) || value.date <= 0 || value.date > 8640000000000000) return null;
  const notes = validPerformance(value.notes);
  return notes && { who: value.who, song: value.song, date: value.date, notes,
    ...(value.family === true ? {family:true} : {}) };
}

export function readConcerts() {
  try {
    const raw = JSON.parse(localStorage.getItem(storeKey));
    return Array.isArray(raw) ? raw.slice(0, 60).map(concert).filter(Boolean) : [];
  } catch { return []; }
}

export function keepConcert({ detail }) {
  const entry = concert({ ...detail, date: Date.now() });
  if (!entry) return;
  try {
    localStorage.setItem(storeKey, JSON.stringify([entry, ...readConcerts().slice(0, 59)]));
  } catch { /* Storage may be unavailable in private browsing. The song can still finish. */ }
  // The concert wall's door appears with her first kept concert, a song or a family concert.
  document.dispatchEvent(new Event('piano:concertkept'));
}
