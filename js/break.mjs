/** A device-local clock. No player names, save data, server or other game required. */
export function installBreakTimer({ key, parent, pause, checked = false }) {
  const minute = 60000, hour = 60 * minute;
  const day = time => new Date(time - 4 * hour).toDateString();
  const read = () => {
    try {
      const s = JSON.parse(localStorage.getItem(key));
      if (s && [0, 10, 15].includes(s.minutes) && Number.isSafeInteger(s.start) &&
          Number.isSafeInteger(s.last) && s.last >= s.start && s.start >= 0) return s;
    } catch {}
    // A fresh choice is required after the automatic timers were retired.
    return { minutes: 0, start: 0, last: 0 };
  };
  let state = read(), locked = false, pending = 0, priorFocus;
  const held = new Set();
  function write() {
    try { localStorage.setItem(key, JSON.stringify(state)); } catch {}
  }
  const row = document.createElement('button');
  row.id = 'break-time';
  row.type = 'button';
  if (parent.firstElementChild?.tagName === 'SUMMARY') parent.firstElementChild.after(row); else parent.prepend(row);
  const panel = document.createElement('dialog');
  panel.id = 'play-rest';
  panel.setAttribute('aria-labelledby','rest-title');
  document.body.append(panel);
  const label = () => { row.textContent = 'Break timer · ' + (state.minutes ? state.minutes + ' min' : 'Off'); };
  function show(title, line) {
    panel.innerHTML = '<div class="rest-moon" aria-hidden="true">☾</div><h2 id="rest-title"></h2><p></p><div class="rest-actions"></div>';
    panel.querySelector('h2').textContent = title;
    panel.querySelector('p').textContent = line;
    if (!panel.open) {
      priorFocus = document.activeElement;
      panel.inert = false;
      panel.showModal();
    }
  }
  function button(text, action) {
    const el = document.createElement('button');
    el.type = 'button';
    el.textContent = text;
    el.onclick = action;
    panel.querySelector('.rest-actions').append(el);
    return el;
  }
  function close() {
    panel.close();
    if (priorFocus?.isConnected) priorFocus.focus({ preventScroll:true });
  }
  function rest() {
    gate();
  }
  function choose() {
    show('Break timer', 'Choose a new session for this game on this device. A full hour away resets the clock.');
    for (const minutes of [10, 15, 0]) {
      button(minutes ? 'Start ' + minutes + ' min' : locked ? 'Resume without timer' : 'Timer off', () => {
        const now = minutes ? Date.now() : 0;
        state = {minutes, start: now, last: now};
        write();
        refresh();
      });
    }
    button('Back', () => locked ? rest() : close());
    panel.querySelector('button').focus();
  }
  function gate() {
    const a = 10 + Math.floor(Math.random()*9), b = 3 + Math.floor(Math.random()*7);
    show(locked ? 'Time for a break' : 'Break timer',
      'Grown-ups, tap the answer to ' + (locked ? 'unlock play' : 'change the timer') + '.');
    const question = document.createElement('p');
    question.textContent = a + ' + ' + b + ' = ?';
    question.setAttribute('aria-live', 'polite');
    panel.querySelector('p').after(question);
    const correct = a + b;
    const first = correct - Math.floor(Math.random()*3);
    for (let answer = first; answer < first + 3; answer++) {
      button(String(answer), () => {
        if (answer === correct) choose();
        else question.textContent = 'Try again. ' + a + ' + ' + b + ' = ?';
      });
    }
    if (!locked) button('Back', close);
    panel.querySelector('button').focus();
  }
  row.onclick = () => checked ? choose() : gate();
  panel.addEventListener('cancel', e => { e.preventDefault(); if (locked) rest(); else close(); });
  panel.addEventListener('close', () => { if (locked && !panel.open) rest(); });
  // A settings change in another tab or a full rest can clear a locked screen.
  function refresh() {
    label();
    if (locked) { locked = false; pause(false); }
    if (panel.open) close();
    pending = 0;
    tick();
  }
  function tick(start = false) {
    const t = Date.now();
    if (state.start && (t < state.start || day(t) !== day(state.start) || t - state.last >= hour)) {
      state.start = state.last = 0;
      write();
      if (locked) refresh();
    }
    if (!state.minutes || locked || document.hidden) return;
    if (!state.start) {
      if (!start) return;
      state.start = state.last = t;
      write();
    }
    if (t >= state.start + state.minutes * minute) {
      // Let a stroke or a held key finish, with a bound for a lost pointerup.
      if (held.size && t - (pending ||= t) < 4000) return;
      state.last = Math.min(t, state.start + state.minutes * minute);
      write();
      held.clear();
      locked = true;
      rest();
      pause(true);
    } else if (t - state.last >= 15000) {
      state.last = t;
      write();
    }
  }
  window.addEventListener('storage', e => {
    if (e.key !== key) return;
    const next = read();
    const changed = next.start !== state.start || next.minutes !== state.minutes;
    state = next;
    if (changed) refresh(); else tick();
  });
  // Child input doesn't bubble into the piano. Count it on the same opt-in clock,
  // including the first tap after a long rest or a visit restored on reload.
  function watch(target) {
    for (const name of ['pointerdown','pointerup','pointercancel','keydown','keyup','click']) {
      target.addEventListener(name, e => {
        if (panel.open && panel.contains(e.target)) return;
        const id = e.pointerId ?? e.code;
        if (name === 'pointerdown' || name === 'keydown') {
          tick(true);
          if (!locked && !panel.open) held.add(id);
        } else if (name !== 'click') held.delete(id);
        if (locked || panel.open) { e.stopImmediatePropagation(); e.preventDefault(); }
      }, true);
    }
    target.addEventListener('blur', () => held.clear());
  }
  watch(window);
  document.addEventListener('piano:visit-ready', event => watch(event.detail));
  window.addEventListener('pageshow', () => tick());
  document.addEventListener('visibilitychange', () => { held.clear(); tick(); });
  setInterval(() => tick(), 500);
  label();
  tick();
}

