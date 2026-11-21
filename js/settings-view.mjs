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
      <p id="gate-question">Grown-up check</p>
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
      <p id="parent-note">Progress will appear here.</p>
      <div class="panel-grid">
        <section aria-label="Step">
          <h3>Step</h3>
          <label id="auto-move-row">
            <input type="checkbox" id="auto-move" disabled checked />
            Automatic (recommended)
          </label>
          <div id="stage-pictures" aria-label="Or choose a step"></div>
          <details id="how-to">
            <summary>How to play</summary>
            <p>
              Pick who the party is for, then let her play. Squishy Spider, Unicorn Kitty and Teddy Bear
              sing along on their keys. Each line lights a candle; at the end she swipes the
              cake to blow them out and the family cheers (pick who comes under Coming to the party). Four
              steps: Magic (any key plays the next note), Follow (the song waits for the glowing key), Follow
              the friend (no glow: the friend on the right key hops with a music note; the glow comes back
              only if she needs it), By heart (nothing at first; a friend calls if she pauses). With Automatic
              on she moves up after two good songs and back if she gets stuck.
            </p>
          </details>
          <div class="panel-row">
            <button id="fullscreen-retry" type="button">Fullscreen</button>
            <button id="choose-birthday" type="button" disabled>Big picker</button>
            <button id="reset-progress" type="button">Reset progress</button>
          </div>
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
          <h3>Party for</h3>
          <div id="who-choices"></div>
          <h3>Coming to the party</h3>
          <div id="party-ticks" aria-label="Who comes to the party after the song"></div>
        </section>
      </div>
    </div>
    <div class="panel-data" hidden>
      <p id="fullscreen-status" role="status">Fullscreen is requested when you choose a birthday.</p>
      <p id="sound-warning" role="status" hidden>Sound could not start.</p>
      <select id="sound" disabled>
        <option value="sine">Music box</option>
        <option value="triangle">Soft piano</option>
        <option value="bell">Bells</option>
      </select>
      <select id="stage" disabled>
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
      <div id="stickers"></div>
      <button id="songbook">
        <svg
          viewBox="0 0 64 64"
          aria-hidden="true"
          fill="none"
          stroke="currentColor"
          stroke-width="4"
          stroke-linejoin="round"
        >
          <path d="M32 18Q20 10 8 15v37q12-4 24 4 12-8 24-4V15q-12-5-24 3Zm0 0v38" />
        </svg>
        <span>Songbook: replay my song</span>
      </button>
    </div>
  </details>
  `;
}
