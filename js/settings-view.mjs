// The grown-up panel is mounted before the game wires its settings controls.
export function mountSettings() {
  document.querySelector('.controls').innerHTML = `
  <details id="settings" data-theme="auto">
    <summary class="sr">Grown-up settings</summary>
    <div class="panel-head">
      <h2>Grown-ups</h2>
      <button id="panel-close" type="button" aria-label="Close grown-up settings">&#10005;</button>
    </div>
    <div id="gate-view">
      <p id="gate-question" tabindex="-1">Grown-up check</p>
      <p id="gate-answer" aria-live="polite">&nbsp;</p>
      <div id="gate-pad" aria-label="Number pad">
        <button type="button" data-digit="1">1</button>
        <button type="button" data-digit="2">2</button>
        <button type="button" data-digit="3">3</button>
        <button type="button" data-digit="4">4</button>
        <button type="button" data-digit="5">5</button>
        <button type="button" data-digit="6">6</button>
        <button type="button" data-digit="7">7</button>
        <button type="button" data-digit="8">8</button>
        <button type="button" data-digit="9">9</button>
        <button type="button" data-digit="0">0</button>
        <button type="button" data-digit="back" aria-label="Delete">&#9003;</button>
      </div>
    </div>
    <div id="settings-view" hidden>
      <details id="players">
        <summary>Who is playing · <span id="player-now"></span></summary>
        <div id="player-choices" role="group" aria-label="Who is playing on this iPad"></div>
        <p id="player-note"></p>
      </details>
      <details id="home-screen" hidden>
        <summary>Full screen on this iPad</summary>
        <div class="home-screen-body"></div>
      </details>
      <section id="coach" aria-labelledby="coach-title">
        <a href="./check.html" id="ipad-check" style="float:right;margin-inline-start:.75em">Check this iPad</a>
        <h3 id="coach-title">How she’s doing</h3>
        <p id="coach-summary" tabindex="-1"></p>
        <div id="coach-songs" aria-label="Progress on the hill songs"></div>
        <p id="coach-tip"></p>
        <div class="coach-actions">
        <button id="line-then" type="button">Then</button>
        <button id="line-now" type="button">Now</button>
        <span id="line-listening" role="status"></span>
          <button type="button" id="coach-copy">Copy her week</button>
          <a href="./strip.html" class="ks-strip-link" target="_blank" rel="noopener noreferrer">Print piano key strip</a>
        </div>
        <div id="coach-week" aria-label="Practice over the last seven days"></div>
        <label id="glow-wait-row"><input id="line-learning-on" type="checkbox"> Line learning: short parts she plays before the light turn gold, one part at a time</label>
      <details id="line-progress">
        <summary>Lines, dates and recordings <span id="line-overview"></span></summary>
        <label>Song <select id="line-progress-song"></select></label>
        <p id="line-summary"></p>
        <p id="line-history"></p>
        <details><summary>Lines and days played</summary>
          <ol id="line-dates"></ol><p id="line-days"></p>
        </details>
        <p>Listen to the keys she touched, including her timing and any extra notes.</p>
      </details>
      </section>
      <details id="instrument-settings"><summary>Step, sound and family settings</summary>
      <div class="panel-grid">
        <section aria-label="Step">
          <h3>Step</h3>
          <p id="parent-note" tabindex="-1">Progress will appear here.</p>
          <label id="auto-move-row" hidden>
            <input type="checkbox" id="auto-move" disabled checked />
            Automatic (previous setting)
          </label>
          <div id="stage-pictures" aria-label="Or choose a step"></div>
          <details id="how-to">
            <summary>How to play</summary>
            <p>Pick a song and who to play it for, then tap the piano keys.</p>
            <p>Happy Birthday: light four candles as you play, then tap or swipe them out.</p>
            <p>Twinkle: wake six stars as you play. Tap all six at the end for a surprise.</p>
            <p>Magic play: any key plays the next note. Glow follow: tap the glowing key; on the part she is learning it waits a moment.
              Follow the friend: the friend on the next key hops first, then its key lights if help is needed.
              By heart: no cue at first. After a pause the friend hops, then its key lights.
              You choose her step. She keeps each part she plays herself.</p>
              <p>Finish a song to earn its step sticker, even with help. The progress note records By Heart separately, only after a full song without cues.</p>
          </details>
          <div class="panel-row">
            <button id="fullscreen-retry" type="button">Fullscreen</button>
            <button id="choose-birthday" type="button" disabled>Big picker</button>
            <button id="reset-progress" type="button">Reset progress</button>
          </div>
          <div id="reset-status" role="status"></div>
          <p id="fullscreen-status" role="status"></p>
          <div class="panel-row" id="theme-row">
            Panel
            <button type="button" data-theme-choice="auto">Auto</button>
            <button type="button" data-theme-choice="light">Light</button>
            <button type="button" data-theme-choice="dark">Dark</button>
          </div>
        </section>
        <section aria-label="Sound and party">
          <h3>Sound</h3>
          <div id="sound-choices">
            <button type="button" data-tone="sine">Music box</button>
            <button type="button" data-tone="triangle">Soft piano</button>
            <button type="button" data-tone="bell">Bells</button>
          </div>
          <label class="panel-row" for="volume">
            Volume
            <input type="range" id="volume" min="20" max="100" step="5" value="100" />
          </label>
          <div id="sound-preview-status" role="status"></div>
          <p id="sound-warning" role="status" hidden>Tap a piano key to restart sound.</p>
          <small>If the keys are quiet, check the iPad volume, Silent Mode and the selected speaker.</small>
          <h3>Party for</h3>
          <div id="who-choices"></div>
          <h3>Coming to the party</h3>
          <div id="party-ticks" aria-label="Who comes to the party after the song"></div>
          <label><input type="checkbox" id="again-takeover-on" checked /> After the party, Play again fills the screen (hold the grown-up button 2 s to keep playing)</label>
        </section>
      </div>
      </details>
      <details id="christmas-settings">
        <summary>Christmas</summary>
        <label><input type="checkbox" id="christmas-on" /> Celebrate from December 1 through January 1</label>
        <div class="panel-row">
          <label>Try a day <input type="date" id="season-day" /></label>
          <button type="button" id="season-today">Use today</button>
        </div>
      </details>
      <details id="today-birthdays">
        <summary>Birthdays</summary>
        <p>On their birthday, their picture holds three balloons. Dates stay on this device.</p>
        <div id="today-dates"></div>
      </details>
      <section id="songbook-section" aria-labelledby="songbook-title">
        <h3 id="songbook-title">Songbook</h3>
        <p id="songbook-empty">Finish a song to earn your first sticker.</p>
        <div id="stickers" class="panel-row"></div>
        <div id="songbook-status" role="status"></div>
      </section>
    </div>
    <div class="panel-data" hidden>
      <select id="sound" disabled>
        <option value="sine">Music box</option>
        <option value="triangle">Soft piano</option>
        <option value="bell">Bells</option>
      </select>
      <select id="learning-stage" disabled>
        <option value="1">Magic play</option>
        <option value="2">Glow follow</option>
        <option value="3">Follow the friend</option>
        <option value="4">By heart</option>
      </select>
      <button id="next" hidden>
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          stroke-width="5"
          stroke-linecap="round"
        >
          <path d="M12 32h40M38 18l14 14-14 14" />
        </svg>
        <span>Try next</span>
      </button>
      <button id="free">
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          stroke-width="4"
          stroke-linejoin="round"
        >
          <rect x="7" y="17" width="50" height="34" rx="7" />
          <path d="M20 18v32M32 18v32M44 18v32" />
        </svg>
        <span>Free play</span>
      </button>
      <button id="again" aria-label="Play again">
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          stroke-width="5"
          stroke-linecap="round"
          stroke-linejoin="round"
        >
          <path d="M15 26a19 19 0 1 1 0 17M15 13v13h13" />
        </svg>
        <span>Play again</span>
      </button>
    </div>
  </details>
  `;
}
