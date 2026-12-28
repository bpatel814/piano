import { tuneBack } from './events.mjs?v=5109452';
import { SONGS, SONG_ID, chordFor } from '../song.mjs?v=5109452';
import { save } from './main.mjs?v=5109452';
import { box, game, status } from './state.mjs?v=5109452';

const freq = { G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, A5: 880, B5: 987.77, C6: 1046.50 };

function setSoundFault(fault) {
  const button = document.querySelector('#mute'),
    warning = document.querySelector('#sound-warning');
  if (fault) button.classList.add('sound-fault');
  else button.classList.remove('sound-fault');
  warning.hidden = !fault;
  button.setAttribute(
    'aria-label',
    fault
      ? 'Sound could not start. Tap a piano key to try again.'
      : game.muted
        ? 'Turn sound on'
        : 'Mute sound',
  );
}

// A returning WebKit context can report "running" even when its output has
// gone silent. Retire the entire graph, including already scheduled effects.
// Rebuild inside the next gesture, never by replaying the child's last key.
let needsTouch = false;
let clock, startupTimer;

function retireAudio() {
  const ctx = game.audio;
  if (!ctx) return;
  clearTimeout(startupTimer);
  clock = null;
  document.dispatchEvent(new Event('piano:audioclose'));
  try { game.master?.disconnect(); } catch {}
  game.audio = game.master = undefined;
  game.voices = [];
  game.fadingVoices = [];
  game.lastPadKey = null;
  game.padUntil = 0;
  noiseBuf = null;
  try { ctx.close()?.catch(() => {}); } catch {}
}

function restAudio() {
  needsTouch = true;
  retireAudio();
}

function stalled(ctx) {
  if (!clock || ctx !== clock.ctx) return false;
  if (ctx.currentTime !== clock.time) {
    clock.time = ctx.currentTime;
    clock.at = performance.now();
  }
  return performance.now() - clock.at > 400;
}

function watchStartup(ctx) {
  clock = {ctx, time:ctx.currentTime, at:performance.now()};
  // A blocked resume can stay pending forever. Don't let a later tap
  // release a backlog of notes, or let a retired context change the UI.
  function checkStartup() {
    if (ctx !== game.audio) return;
    // The very first key after a return may be a long press. Keep its
    // scheduled attack until lift gives Safari a chance to grant activation.
    if (ctx.state === 'suspended' && document.querySelector('.key.band-held')) {
      startupTimer = setTimeout(checkStartup, 250);
      return;
    }
    if (ctx.state !== 'running' || stalled(ctx)) {
      restAudio();
      if (!game.muted && !document.hidden) setSoundFault(true);
    }
  }
  startupTimer = setTimeout(checkStartup, 750);
  ctx.addEventListener('statechange', () => {
    if (ctx !== game.audio) return;
    if (ctx.state === 'running') {
      if (!clock.playing) clock.at = performance.now();
      clock.playing = true;
      setSoundFault(false);
    } else if (ctx.state === 'interrupted' || ctx.state === 'closed' || clock.playing) restAudio();
  });
}

function resumeAudio(ctx) {
  const failed = () => {
    if (ctx === game.audio && ctx.state !== 'running' && !game.muted && !document.hidden)
      setSoundFault(true);
  };
  try { ctx.resume()?.catch(failed); } catch { failed(); }
}

// P04: a warm instrument instead of a bare oscillator. Each note is a few sine partials, each with its own attack and
// decay, so it rings like a music box, a soft piano or bells. Gain structure: the voice itself is loud enough
// (melody peaks about -4 dBFS); a gentle glue compressor and a -1 dB limiter are only a safety net for mashing.
// Off-target notes in Magic play are about 8 dB softer, never harsh. At most 6 melody notes and 4 pad notes ring at once.
// One audio engine for notes and effects; created on the first touch (audio unlock), resumed if the device suspended it.
let onBreak = false;
function setBreakAudio(stopped) {
  onBreak = stopped;
  if (stopped) { silencePiano(); restAudio(); }
}

function audioReady() {
  if (onBreak || game.visitingTreehouse) return false;
  if (needsTouch || document.hidden) return false;
  if (game.audio?.state === 'closed') retireAudio();
  if (!game.audio) {
    try {
      game.audio = new AudioContext();
      watchStartup(game.audio);
    } catch {
      setSoundFault(true);
      status.textContent = 'Sound is unavailable in this browser.';
      return false;
    }
  }
  if (!game.master) {
    game.master = game.audio.createGain();
    game.master.gain.value = typeof game.volume === 'number' ? game.volume : 1;
    const glue = game.audio.createDynamicsCompressor();
    glue.threshold.value = -10;
    glue.knee.value = 6;
    glue.ratio.value = 3;
    glue.attack.value = 0.005;
    glue.release.value = 0.25;
    const limiter = game.audio.createDynamicsCompressor();
    limiter.threshold.value = -1.5;
    limiter.knee.value = 0;
    limiter.ratio.value = 20;
    limiter.attack.value = 0.001;
    limiter.release.value = 0.1;
    game.master.connect(glue).connect(limiter).connect(game.audio.destination);
  }
  if (game.audio.state === 'running') {
    if (clock) clock.playing = true;
    setSoundFault(false);
  } else resumeAudio(game.audio);
  return true;
}

function release(v, when) {
  try {
    v.gain.gain.cancelScheduledValues(when);
    v.gain.gain.setValueAtTime(v.level, when);
    v.gain.gain.linearRampToValueAtTime(0, when + 0.015);
    v.oscs.forEach((o) => {
      try {
        o.stop(when + 0.02);
      } catch {}
    });
  } catch {}
}
function selectedTone() {
  const select = document.querySelector('#sound');
  return select.dataset?.bandVoice === 'true' ? 'voice' : select.value;
}

// A six-harmonic glottal source feeds the open vowel and its brighter upper
// resonance. Keeping the top harmonic below 5 kHz leaves the sung note soft.
function singingSource(ctx, oscillator, envelope, f, t, stop) {
  const real = new Float32Array(7);
  const imag = Float32Array.of(0, 1, .34, .19, .10, .055, .027);
  oscillator.setPeriodicWave(ctx.createPeriodicWave(real, imag, { disableNormalization: true }));
  oscillator.frequency.setValueAtTime(f * 0.975, t);
  oscillator.frequency.exponentialRampToValueAtTime(f, t + .055);
  oscillator.connect(envelope);
  for (const [start, vowel, depth] of [[550,820,.19],[1900,1460,.14]]) {
    const filter = ctx.createBiquadFilter(), mix = ctx.createGain();
    filter.type = 'bandpass'; filter.Q.value = 1.3;
    filter.frequency.setValueAtTime(start,t);
    filter.frequency.exponentialRampToValueAtTime(vowel,t+.075);
    mix.gain.value = depth;
    oscillator.connect(filter).connect(mix).connect(envelope);
  }
  const vibrato = ctx.createOscillator(), depth = ctx.createGain();
  vibrato.frequency.value = 5.3;
  depth.gain.setValueAtTime(0,t);
  depth.gain.setValueAtTime(0,t+.18);
  depth.gain.linearRampToValueAtTime(6,t+.47);
  vibrato.connect(depth).connect(oscillator.detune);
  vibrato.start(t); vibrato.stop(stop);
  return vibrato;
}

function strike(t, f, level, shape, pad = false) {
  game.voices = game.voices.filter((v) => v.until > t);
  if (!pad)
    game.voices
      .filter((v) => !v.pad && v.f === f)
      .forEach((v) => {
        game.voices.splice(game.voices.indexOf(v), 1);
        game.fadingVoices.push({ ...v, until: t + 0.08 });
        try {
          v.gain.gain.cancelScheduledValues(t);
          v.gain.gain.setValueAtTime(v.level, t);
          v.gain.gain.linearRampToValueAtTime(0, t + 0.06);
          v.oscs.forEach((o) => {
            try {
              o.stop(t + 0.07);
            } catch {}
          });
        } catch {}
      });
  const same = game.voices.filter((v) => v.pad === pad);
  if (same.length >= (pad ? 5 : 6)) {
    const old = same[0];
    game.voices.splice(game.voices.indexOf(old), 1);
    if (old.pad) game.lastPadKey = null;
    game.fadingVoices = game.fadingVoices.filter((v) => v.until > t);
    game.fadingVoices.push({ ...old, until: t + 0.02 });
    release(old, t);
  }
  const out = game.audio.createGain();
  out.gain.value = level;
  out.connect(game.master);
  const oscs = [];
  const modulators = [];
  const envelopes = [];
  let end = t;
  for (const [ratio, amp, decay] of shape.partials) {
    const o = game.audio.createOscillator(),
      g = game.audio.createGain();
    o.type = 'sine';
    o.frequency.value = f * ratio;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(amp, t + shape.attack);
    g.gain.setTargetAtTime(0, t + shape.attack, decay / 4.5);
    g.connect(out);
    const stop = t + shape.attack + decay * 1.5;
    if (shape.sung) modulators.push(singingSource(game.audio,o,g,f,t,stop));
    else o.connect(g);
    o.start(t);
    o.stop(stop);
    end = Math.max(end, stop);
    oscs.push(o);
    envelopes.push({gain:g.gain, amp, decay, stop});
  }
  const v = {
    f,
    oscs: [...oscs,...modulators],
    envelopes, start: t, attack: shape.attack,
    gain: out,
    level,
    pad,
    until: end,
    node: { stop: () => release(v, game.audio.currentTime) },
  };
  game.voices.push(v);
}

// A touch becomes a hold only after the initial attack. A short tap keeps the
// original automation and oscillator stop times sample for sample.
function sustainVoice(voice) {
  if (!voice || !game.voices.includes(voice) || voice.sustained) return;
  const now = game.audio.currentTime, end = voice.start + 2;
  if (now >= end - 0.08) return;
  voice.sustained = true;
  voice.until = end;
  voice.envelopes.forEach(({gain, amp, decay, stop}, i) => {
    if (stop <= now) return;
    const amplitude = amp * Math.exp(-(now - voice.start - voice.attack) / (decay / 4.5));
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(amplitude, now);
    gain.exponentialRampToValueAtTime(Math.max(0.000001, amplitude * 0.38), end - 0.08);
    gain.linearRampToValueAtTime(0, end);
    voice.oscs[i].stop(end);
  });
}

// The jam sustains under her finger. Let the sound die away from its current
// level on lift, keeping the short emergency stop for mute and interruptions.
function releaseJamVoice(voice) {
  if (voice?.sustained && game.voices.includes(voice)) {
    voice.gain.gain.setTargetAtTime(0, game.audio.currentTime, .29);
  }
}

const STAR_BELL = {
  attack: 0.012,
  partials: [
    [1, 1, 0.58],
    [2, 0.22, 0.24],
    [3, 0.06, 0.12],
  ],
};

function starChime(frequency) {
  if (game.muted) return;
  try {
    if (!audioReady()) return;
    strike(game.audio.currentTime, frequency, 0.12, STAR_BELL);
  } catch {}
}

function sound(note, harmony = false, soft = false) {
  const anthem = SONG_ID === 'anthem' && !game.free && !document.querySelector('#settings').open && !document.body.matches('.choosing');
  return soundWithTone(note, harmony && !anthem, soft, anthem ? 'triangle' : null);
}

function soundWithTone(note, harmony, soft, requestedTone) {
  if (game.muted) return;
  try {
    if (!audioReady()) return;
    const t = game.audio.currentTime,
      tone = requestedTone || selectedTone();
    // [frequency ratio, amplitude, decay seconds]. Music box: bright tine with a quick metallic ping. Soft piano: warm
    // Soft piano has a short hammer attack, quick upper harmonics and a little woody body beneath the fundamental.
    const VOICES = {
        voice: {sung:true,attack:.025,level:.80,partials:[[1,1,1.5]]},
        sine: {
          attack: 0.003,
          partials: [
            [1, 1, 1.5],
            [2, 0.3, 0.55],
            [3, 0.1, 0.3],
            [5.4, 0.07, 0.09],
          ],
        },
        triangle: {
          attack: 0.004,
          level: 1.38,
          partials: [
            [0.5, 0.11, 0.56],
            [1, 1, 1.24],
            [1.002, 0.17, 0.82],
            [2, 0.42, 0.32],
            [3, 0.23, 0.19],
            [4, 0.13, 0.115],
            [5, 0.06, 0.075],
          ],
        },
        bell: {
          attack: 0.002,
          partials: [
            [1, 0.68, 2.4],
            [2, 0.3, 1.6],
            [2.76, 0.22, 1.1],
            [5.4, 0.1, 0.5],
            [8.93, 0.04, 0.25],
          ],
        },
      },
      PAD = {
        attack: 0.05,
        partials: [
          [1, 1, 1.6],
          [2, 0.22, 0.8],
          [3, 0.06, 0.4],
        ],
      },
      MELODY_LEVEL = 0.25,
      SOFT_LEVEL = 0.1,
      PAD_LEVEL = 0.029,
      ECHO_LEVEL = 0.045;
    // Melody and per-song harmony chords (C/F/G7 for Happy Birthday, G/C/D7 for Twinkle).
    const shape = VOICES[tone] || VOICES.sine;
    strike(
      t,
      freq[note],
      (soft === 'echo' ? ECHO_LEVEL : soft ? SOFT_LEVEL : MELODY_LEVEL) * (shape.level ?? 1),
      shape,
    );
    if (harmony) {
      const chord =
        typeof chordFor === 'function'
          ? chordFor(note)
          : note === 'F5' || note === 'A4'
            ? [174.61, 261.63, 349.23, 440]
            : note === 'B4' || note === 'D5'
              ? [196, 246.94, 293.66, 349.23, 392]
              : [130.81, 261.63, 329.63, 392];
      const signature = chord.join(',');
      if (signature !== game.lastPadKey || t >= game.padUntil) {
        chord.forEach((f, i) =>
          strike(t, f, PAD_LEVEL * (i === 0 ? 0.7 : 1) * (chord.length === 5 ? 0.85 : 1), PAD, true),
        );
        game.lastPadKey = signature;
        game.padUntil = t + 0.66;
      }
    }
  } catch (e) {
    setSoundFault(true);
    status.textContent = 'Sound is unavailable in this browser.';
  }
}

// Redesign item 5: small synthesised effects, all well under the melody (measured 8 to 20 dB under one note), none sudden.
// Mute silences them. light: key-matched whoosh + sparkle; pff: candle breath; tada: C-major candle resolution;
// hello: choosing a person; again: Play Again; jarfull: one soft key-matched shimmer when the 25-firefly jar bursts.
let noiseBuf = null;

function sfx(kind) {
  if (game.muted) return;
  try {
    if (!audioReady()) return;
    const t = game.audio.currentTime;
    const tone = (f, at, dur, level) => {
      const o = game.audio.createOscillator(),
        g = game.audio.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0, t + at);
      g.gain.linearRampToValueAtTime(level, t + at + 0.006);
      g.gain.setTargetAtTime(0, t + at + 0.006, dur / 4.5);
      o.connect(g).connect(game.master);
      o.start(t + at);
      o.stop(t + at + dur * 1.4);
    };
    const noise = (at, dur, level, from, to, q = 0.8) => {
      if (!noiseBuf) {
        noiseBuf = game.audio.createBuffer(1, Math.round(game.audio.sampleRate * 0.6), game.audio.sampleRate);
        const d = noiseBuf.getChannelData(0);
        for (let k = 0; k < d.length; k++) d[k] = Math.random() * 2 - 1;
      }
      const src = game.audio.createBufferSource(),
        f = game.audio.createBiquadFilter(),
        g = game.audio.createGain();
      src.buffer = noiseBuf;
      f.type = 'bandpass';
      f.Q.value = q;
      f.frequency.setValueAtTime(from, t + at);
      f.frequency.exponentialRampToValueAtTime(to, t + at + dur);
      g.gain.setValueAtTime(0, t + at);
      g.gain.linearRampToValueAtTime(level, t + at + dur * 0.3);
      g.gain.linearRampToValueAtTime(0, t + at + dur);
      src.connect(f).connect(g).connect(game.master);
      src.start(t + at);
      src.stop(t + at + dur + 0.02);
    };
    const songSfx = typeof SONGS !== 'undefined' && typeof SONG_ID !== 'undefined' ? SONGS[SONG_ID] : null;
    // light (a star or candle lighting at the end of a line): key-matched soft sparkle.
    if (kind === 'light') {
      const ln = songSfx?.light || [1567.98, 2093, 2637];
      noise(0, 0.35, 0.04, 400, 2400);
      tone(ln[0], 0.24, 0.45, 0.016);
      tone(ln[1], 0.31, 0.45, 0.013);
      tone(ln[2], 0.38, 0.55, 0.011);
    }
    // pff: a candle going out, a soft breath with a low whoosh under it.
    else if (kind === 'pff') {
      noise(0, 0.3, 0.3, 2600, 650, 0.7);
      noise(0.03, 0.36, 0.16, 700, 180, 0.9);
    }
    // tada: the last candle; resolves warmly on C major for Happy Birthday.
    else if (kind === 'tada') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, k) => tone(f, k * 0.06, 1.1, 0.03));
    } else if (kind === 'hello') {
      tone(523.25, 0, 0.55, 0.07);
      tone(659.25, 0.17, 0.7, 0.07);
    } else if (kind === 'again') {
      tone(392, 0, 0.45, 0.06);
      tone(523.25, 0.12, 0.45, 0.06);
      tone(659.25, 0.24, 0.7, 0.06);
    } else if (kind === 'won') {
      // A line she played by herself: four rising music-box bells in the song's key, after her last note rings.
      const notes = songSfx?.jarfull || [523.25, 659.25, 783.99, 1046.5];
      notes.forEach((f, k) => {
        const at = 0.3 + k * 0.12, last = k === notes.length - 1;
        tone(f, at, last ? 1.8 : 0.9, 0.065);
        tone(f * 2, at, last ? 0.9 : 0.45, 0.018);
        tone(f * 3, at, last ? 0.4 : 0.25, 0.006);
      });
    } else if (kind === 'jarfull') {
      (songSfx?.jarfull || [523.25, 659.25, 783.99, 1046.5]).forEach((f, k) => tone(f, k * 0.07, 1.3, 0.035));
    } else if (kind === 'door') {
      // Going through the doorway back: two soft, low wooden taps, like the Valley's door.
      [0, 0.22].forEach((at, k) => {
        tone(196 - k * 20, at, 0.16, 0.08 - k * 0.012);
        tone(311, at, 0.1, 0.022);
        noise(at, 0.05, 0.05, 1000, 450, 1.2);
      });
    }
  } catch {}
}

function silencePiano(keepBand = false) {
  if (!keepBand) tuneBack(false);
  if (game.songbookPlaying) document.querySelector('#songbook-status').textContent = '';
  game.songbookPlaying = false;
  if (!keepBand) {
    game.playback.forEach(clearTimeout);
    game.playback = [];
  }
  box.querySelectorAll('.key').forEach((k) => {
    if (k.classList.contains('replay-note')) {
      clearTimeout(game.lightTimers.get(k));
      game.lightTimers.delete(k);
      k.classList.remove('replay-note');
    }
  });
  [...game.voices, ...game.fadingVoices].forEach((v) => {
    try {
      v.node.stop();
    } catch {}
  });
  game.voices = [];
  game.fadingVoices = [];
  game.lastPadKey = null;
  game.padUntil = 0;
}

function applyVolume() {
  if (game.master)
    try {
      game.master.gain.setTargetAtTime(game.volume, game.audio.currentTime, 0.03);
    } catch {
      game.master.gain.value = game.volume;
    }
}

function selectTone(tone) {
  const select = document.querySelector('#sound');
  if (select.dataset) select.dataset.bandVoice = String(tone === 'voice');
  if (tone !== 'voice') select.value = tone;
  try { localStorage.setItem('birthday-piano-x-band', JSON.stringify({ voice: tone === 'voice' })); } catch {}
  save();
  [
    ['#tone-musicbox', 'sine'],
    ['#tone-piano', 'triangle'],
    ['#tone-bells', 'bell'],
    ['#tone-voice', 'voice'],
  ].forEach(([id, value]) => document.querySelector(id)?.setAttribute('aria-pressed', String(value === tone)));
}

function initMute() {
  window.addEventListener('blur', restAudio);
  window.addEventListener('pagehide', restAudio);
  window.addEventListener('pageshow', e => { if (e.persisted) restAudio(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) restAudio(); });
  // Use capture so a key's own listener schedules its attack exactly once
  // on the new graph. On iPad activation can be deferred until touchend.
  function wake(event) {
    if (!event.isTrusted || document.hidden || game.visitingTreehouse) return;
    const returning = needsTouch;
    needsTouch = false;
    if (game.muted || event.target.closest?.('#mute')) return;
    const ctx = game.audio;
    // A *new* primary contact supersedes a key which still hasn't started.
    // A second finger or the click generated by this contact doesn't.
    const newPress = (event.type === 'pointerdown' && event.isPrimary) ||
      (event.type === 'keydown' && !event.repeat);
    if (ctx && (ctx.state === 'closed' || ctx.state === 'interrupted' ||
        (ctx.state !== 'running' && (clock?.playing || newPress)) || (newPress && stalled(ctx)))) retireAudio();
    if (returning || (ctx && ctx !== game.audio)) audioReady();
    else if (ctx && ctx.state !== 'running') resumeAudio(ctx);
  }
  for (const type of ['pointerdown', 'keydown', 'click'])
    document.addEventListener(type, wake, {capture:true, passive:true});
  document.addEventListener('touchend', () => {
    if (!needsTouch && !document.hidden && !game.muted && game.audio && game.audio.state !== 'running')
      resumeAudio(game.audio);
  }, {capture:true, passive:true});
  document.querySelector('#mute').onclick = () => setQuiet(!game.muted);
}

function setQuiet(value, persist = true) {
    game.muted = !!value;
    if (persist && document.body.hasAttribute('data-house-door')) {
      try { localStorage.setItem('birthday-piano-x-quiet', String(game.muted)); } catch {}
    }
    if (game.muted) {
      silencePiano(game.playback.length > 0 && !game.songbookPlaying);
      retireAudio();
      setSoundFault(false);
    } else if (!game.visitingTreehouse) audioReady();
    const b = document.querySelector('#mute');
    b.innerHTML = `<svg viewBox="0 0 64 64" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"><path d="M10 25h12l13-12v38L22 39H10Z"/><path d="${game.muted ? 'm44 24 13 16m0-16L44 40' : 'M43 22q12 10 0 20M51 14q21 18 0 36'}"/></svg><span>${game.muted ? 'Muted' : 'Sound'}</span>`;
    b.setAttribute('aria-pressed', String(game.muted));
    b.setAttribute('aria-label', game.muted ? 'Turn sound on' : 'Mute sound');
}

function sleepPiano() {
  silencePiano();
  restAudio();
}

export { soundWithTone, selectedTone, audioReady, sustainVoice, releaseJamVoice, applyVolume, initMute, selectTone, sfx, silencePiano, sound, starChime, setBreakAudio, setQuiet, sleepPiano };
