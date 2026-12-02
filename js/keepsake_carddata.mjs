import { FAMILY, KEYS, validPerformance } from '../song.mjs?v=bb9b349';

// IDs are permanent. Appending a song leaves issued cards readable.
export const concertSongIds = ['birthday','twinkle','spider','jingle','bus','lamb'];
const people = ['Rayna','Mommy','Daddy','Ba','Grandpa','Veer','Ishan','Valley friend'];
const dayMs = 86400000;
const publicCard = 'https://bpatel814.github.io/piano/card.html#';
export const displayName = who => who === 'Grandpa' ? 'Dada' : who === 'Valley friend' ? 'Pip' : who;

function put(bytes, value) {
  while (value >= 128) {
    bytes.push(value % 128 + 128);
    value = Math.floor(value / 128);
  }
  bytes.push(value);
}

function checksum(bytes) {
  let sum = 0xffff;
  for (const byte of bytes) {
    sum ^= byte << 8;
    for (let i = 0; i < 8; i++) sum = ((sum << 1) ^ ((sum & 0x8000) ? 0x1021 : 0)) & 0xffff;
  }
  return sum;
}

export function cardLink(entry) {
  const song = concertSongIds.indexOf(entry.song), who = people.indexOf(entry.who);
  if (song < 0 || who < 0) return null;
  const bytes = [1, song * 8 + who];
  const local = new Date(entry.date);
  put(bytes, Math.floor(Date.UTC(local.getFullYear(), local.getMonth(), local.getDate()) / dayMs));
  put(bytes, entry.notes.length);
  let last = 0;
  for (const {key, ms} of entry.notes) {
    put(bytes, (ms - last) * 8 + KEYS.indexOf(key));
    last = ms;
  }
  const sum = checksum(bytes);
  bytes.push(sum >> 8, sum & 255);
  return publicCard + btoa(String.fromCharCode(...bytes)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
}

export function readCard(hash) {
  try {
    const data = hash.replace(/^#/, '');
    if (!/^[A-Za-z0-9_-]{8,2400}$/.test(data)) return null;
    const bytes = [...atob(data.replaceAll('-','+').replaceAll('_','/'))].map(ch => ch.charCodeAt(0));
    const sum = bytes.pop() + bytes.pop() * 256;
    if (bytes[0] !== 1 || checksum(bytes) !== sum) return null;
    const song = concertSongIds[bytes[1] >> 3], who = people[bytes[1] & 7];
    let pos = 2;
    function take() {
      let value = 0;
      for (let factor = 1; pos < bytes.length && factor <= 128 ** 4; factor *= 128) {
        const byte = bytes[pos++];
        value += (byte % 128) * factor;
        if (byte < 128) return value;
      }
      throw new RangeError();
    }
    const date = take() * dayMs, count = take(), notes = [];
    if (!song || !FAMILY.includes(who) || date < 0 || date > 8640000000000000 || count < 1 || count > 400) return null;
    let ms = 0;
    for (let i = 0; i < count; i++) {
      const value = take();
      ms += Math.floor(value / 8);
      notes.push({key:KEYS[value % 8],ms});
    }
    return pos === bytes.length && validPerformance(notes) ? {song,who,date,notes} : null;
  } catch { return null; }
}

