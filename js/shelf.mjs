import { SONG_ID, SONGS, useSong } from '../song.mjs?v=5109452';
import { soundWithTone } from './audio.mjs?v=5109452';
import { noteCardClosed, paintClose } from './way_back.mjs?v=5109452';

let pendingSong;
const hillSongs = ['birthday', 'jingle', 'twinkle', 'anthem'];
const bookSelection = new Image();
bookSelection.alt = '';
bookSelection.className = 'book-selection';
let previewTimers = [];
function stopPreview() {
  previewTimers.forEach(clearTimeout);
  previewTimers = [];
}
function preview(id) {
  stopPreview();
  const song = SONGS[id];
  const strike = note => soundWithTone(note, false, true, id === 'anthem' ? 'triangle' : null);
  let at = 0;
  song.phrases[0].forEach((note, i) => {
    if (i === 0) strike(note);
    else previewTimers.push(setTimeout(() => strike(note), at));
    at += song.beats[0][i] * (song.beatMs || 300);
  });
}
function markSongChoice(id) {
  document.body.dataset.shelfSong = id;
  for (const b of document.querySelectorAll('.song-choice'))
    b.setAttribute('aria-pressed', String(b.dataset.song === id));
  const more = document.querySelector('#more-songs');
  if (hillSongs.includes(id)) {
    bookSelection.remove();
    more.setAttribute('aria-label', 'More songs');
  } else {
    bookSelection.src = SONGS[id].picture;
    more.append(bookSelection);
    more.setAttribute('aria-label', 'More songs, ' + SONGS[id].title + ' selected');
  }
}
function chooseSong(id) {
  useSong(id);
  document.body.classList.toggle('twinkle', SONG_ID === 'twinkle');
  pendingSong = SONG_ID;
  markSongChoice(pendingSong);
}
let songWobbled = false;
function wobbleSongChoice() {
  if (songWobbled) return;
  songWobbled = true;
  setTimeout(() => {
    const b = document.querySelector('#song-choices .song-choice[aria-pressed="false"]');
    if (!b || !document.body.classList.contains('choosing')) return;
    b.classList.add('wobble');
    setTimeout(() => b.classList.remove('wobble'), 1200);
  }, 1200);
}
function syncShelf() {
  pendingSong = SONG_ID;
  markSongChoice(pendingSong);
}
function confirmSong() {
  stopPreview();
  chooseSong(pendingSong ?? SONG_ID);
}
function initShelf() {
  const row = document.querySelector('#song-choices');
  const more = document.querySelector('#more-songs');
  const library = document.querySelector('#song-library');
  const covers = library.querySelector('.library-covers');
  const ids = [...hillSongs, ...Object.keys(SONGS).filter(id => !hillSongs.includes(id))];
  const hour = new Date().getHours();
  for (const id of ids) {
    const song = SONGS[id];
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'song-choice';
    button.dataset.song = id;
    if (id === 'twinkle' && (hour >= 18 || hour < 5)) button.classList.add('bedtime-suggestion');
    button.setAttribute('aria-label', song.title);
    const img = new Image();
    img.src = song.picture;
    img.alt = '';
    button.append(img);
    if (hillSongs.includes(id)) row.insertBefore(button, more);
    else {
      const title = document.createElement('span');
      title.className = 'library-title';
      title.textContent = song.title;
      button.append(title);
      covers.append(button);
    }
  }
  syncShelf();
  function selectCover(e) {
    const b = e.target.closest('.song-choice');
    if (!b || !document.body.matches('.choosing:not(.selecting)')) return;
    row.querySelector('.bedtime-suggestion')?.classList.remove('bedtime-suggestion');
    pendingSong = b.dataset.song;
    markSongChoice(pendingSong);
    if (library.open) library.close();
    document.dispatchEvent(new CustomEvent('piano:songchoice', {detail:{song:pendingSong}}));
    preview(pendingSong);
  }
  row.addEventListener('click', selectCover);
  covers.addEventListener('click', selectCover);
  more.addEventListener('click', () => {
    if (!document.body.matches('.choosing:not(.selecting)') || library.open) return;
    stopPreview();
    library.showModal();
    (covers.querySelector('[aria-pressed="true"]') || covers.firstElementChild).focus();
  });
  // The Valley's painted cross puts the book away (js/way_back.mjs); a tap beside the book does too, with the same
  // short guard, so the second tap of a double tap cannot start a song on the hill underneath.
  paintClose(document.querySelector('#close-song-library')).onclick = () => library.close();
  library.addEventListener('click', e => {
    const r = library.getBoundingClientRect();
    if (e.target === library && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) {
      noteCardClosed();
      library.close();
    }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) stopPreview(); });
  document.addEventListener('piano:concertopen', stopPreview);
  document.querySelector('#stages').addEventListener('pointerdown', stopPreview);
}

export function restoreCover(song) {
  if (Object.hasOwn(SONGS, song)) {
    pendingSong = song;
    markSongChoice(song);
  }
}
export { chooseSong, confirmSong, initShelf, syncShelf, wobbleSongChoice, stopPreview };
