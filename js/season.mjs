const prefKey = 'birthday-piano-x-christmas';
let enabled = true, preview = '';
try { enabled = localStorage.getItem(prefKey) !== 'off'; } catch {}
// A date preview is for this tab. Closing the game brings back the real calendar.
try { preview = sessionStorage.getItem(prefKey + '-preview') || ''; } catch {}

export function localDay(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}

export function seasonOn(day, on = true) {
  const monthDay = day.slice(5);
  const xmas = on && (monthDay.startsWith('12-') || monthDay === '01-01');
  const phase = !xmas ? '' : monthDay === '12-24' ? 'eve' : monthDay === '12-25' ? 'day' :
    monthDay < '12-01' || monthDay > '12-25' ? 'after' : 'before';
  return {season:xmas ? 'xmas' : '', day, phase};
}

export function currentSeason() {
  return seasonOn(/^\d{4}-\d{2}-\d{2}$/.test(preview) ? preview : localDay(), enabled);
}

function publish() {
  const next = currentSeason(), body = document.body.dataset;
  if(body.season === next.season && body.seasonDay === next.day) return;
  const month = Number(next.day.slice(5, 7));
  const hill = ['winter', 'spring', 'summer', 'autumn'][Math.floor((month % 12) / 3)];
  Object.assign(body, {season:next.season, seasonDay:next.day, seasonPhase:next.phase, hill});
  document.dispatchEvent(new CustomEvent('piano:season', {detail:next}));
}

export function initSeason() {
  const toggle = document.querySelector('#christmas-on'), day = document.querySelector('#season-day');
  toggle.checked = enabled;
  day.value = preview;
  toggle.addEventListener('change', () => {
    enabled = toggle.checked;
    try { localStorage.setItem(prefKey,enabled?'on':'off'); } catch {}
    publish();
  });
  function tryDay(value) {
    preview = value;
    day.value = value;
    try { sessionStorage.setItem(prefKey+'-preview',value); } catch {}
    publish();
  }
  day.addEventListener('change',()=>tryDay(day.value));
  document.querySelector('#season-today').addEventListener('click',()=>tryDay(''));
  function midnight() {
    publish();
    const time = new Date();
    time.setHours(24,0,0,100);
    setTimeout(midnight,Math.max(1000,time.getTime()-Date.now()));
  }
  midnight();
  document.addEventListener('visibilitychange',()=>{if(!document.hidden) publish();});
}
