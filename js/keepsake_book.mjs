import { SONGS } from '../song.mjs?v=32622b4';
import { cardLink, displayName } from './keepsake_carddata.mjs?v=32622b4';
import { readConcerts } from './keepsake_store.mjs?v=32622b4';

async function copyConcert(item, row, feedback) {
  const url = cardLink(item);
  if (!url) return;
  if (typeof navigator.share === 'function') {
    try { await navigator.share({url}); feedback.textContent = 'Share sheet closed.'; return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  try {
    await navigator.clipboard.writeText(url);
    feedback.textContent = 'Link copied.';
  } catch {
    let field = row.querySelector('input');
    if (!field) {
      field = document.createElement('input');
      field.readOnly = true;
      field.setAttribute('aria-label', 'Concert link');
      row.append(field);
    }
    field.value = url;
    field.focus(); field.select();
    feedback.textContent = 'Select and copy this link.';
  }
}

export function renderConcertBook() {
  const section = document.querySelector('#songbook-section');
  if (!section) return;
  let book = section.querySelector('.ks-book');
  if (!book) {
    book = document.createElement('div');
    book.className = 'ks-book';
    section.append(book);
  }
  const feedback = document.createElement('p');
  feedback.setAttribute('role','status');
  const title = document.createElement('h3');
  title.textContent = 'Kept concerts';
  book.replaceChildren(title);
  for (const item of readConcerts()) {
    const row = document.createElement('div');
    row.className = 'ks-book-row';
    const label = document.createElement('span');
    label.textContent = (SONGS[item.song]?.title || 'Concert') + (item.family ? ' with the family' : ' for ' + displayName(item.who))
      + ' · ' + new Date(item.date).toLocaleDateString();
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = 'Copy link';
    button.onclick = () => copyConcert(item,row,feedback);
    row.append(label,button); book.append(row);
  }
  if (!book.querySelector('button')) {
    const empty = document.createElement('p');
    empty.textContent = 'Finish a song to keep its concert here.';
    book.append(empty);
  }
  const strip = document.createElement('a');
  strip.className = 'ks-strip-link';
  strip.href = './strip.html';
  strip.target = '_blank';
  strip.rel = 'noopener noreferrer';
  strip.textContent = 'Print piano key strip';
  book.append(feedback,strip);
}
