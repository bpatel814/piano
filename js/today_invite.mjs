import { displayName } from './people.mjs?v=48a8dc7';
import { todayKey } from './state.mjs?v=48a8dc7';

const key = 'birthday-piano-x-today';
const dayFormat = /^\d{4}-\d\d-\d\d$/;
let memory = {};

function read() {
  try {
    const value = JSON.parse(localStorage.getItem(key));
    if (value && typeof value === 'object' && !Array.isArray(value)) return value;
  } catch {}
  return memory;
}

function write(data) {
  memory = data;
  try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
}

export function songsToday(day=todayKey(), data=read()) {
  const count=data.daySongs?.day===day ? data.daySongs.count : 0;
  const listeners=Object.values(data.lastPlayed || {}).filter(last=>last===day).length;
  return Math.min(3,Math.max(Number.isSafeInteger(count) ? count : 0,listeners));
}

function rememberPlay(who, newHat) {
  const data = read();
  const day=todayKey();
  data.daySongs={day,count:Math.min(3,songsToday(day,data)+1)};
  data.lastPlayed = {...data.lastPlayed, [who]:todayKey()};
  if (newHat) data.pendingHat = {who, day:todayKey()};
  write(data);
}

function resetTodayPlays() {
  const data = read(), day = todayKey();
  const history = data.lastPlayed;
  if (history && typeof history === 'object') {
    data.lastPlayed = Object.fromEntries(Object.entries(history).filter(([, last]) => last !== day));
  }
  delete data.pendingHat;
  delete data.daySongs;
  delete data.danceDay;
  write(data);
}

function takeHatMoment(day, everyone) {
  const data = read();
  const who = data.pendingHat?.day === day ? data.pendingHat.who : null;
  const dance = everyone && data.danceDay !== day;
  if (data.pendingHat || dance) {
    delete data.pendingHat;
    if (dance) data.danceDay = day;
    write(data);
  }
  return {who, dance};
}

function birthdayDate(data, who) {
  return data.birthdays?.[who] ?? (who === 'Rayna' ? [4, 4] : who === 'Fia' ? [12, 15] : null);
}

export function birthdayToday(who, data = read(), now = new Date()) {
  const date = birthdayDate(data, who);
  return Array.isArray(date) && date[0] === now.getMonth() + 1 && date[1] === now.getDate();
}

function dailyInvite(names, mainFamily, played) {
  const day = todayKey(), data = read(), previous = data.invitation;
  const now = new Date(), birthdays = names.filter(who => birthdayToday(who, data, now));
  if (birthdays.length) {
    const who = birthdays.includes(previous?.who) ? previous.who : birthdays[0];
    if (previous?.day !== day || previous.who !== who || previous.birthday !== true) {
      data.invitation = {day, who, birthday:true};
      write(data);
    }
    return data.invitation;
  }
  if (previous?.day === day && names.includes(previous.who) && !previous.birthday) return previous;
  const hasPrevious = dayFormat.test(previous?.day) && names.includes(previous.who);
  const pool = hasPrevious ? names.filter(who => who !== previous.who) : mainFamily;
  const lastPlayed = who => played?.date === day && played.who.includes(who) ? day :
    dayFormat.test(data.lastPlayed?.[who]) ? data.lastPlayed[who] : '';
  const oldest = pool.map(lastPlayed).sort()[0];
  const waiting = pool.filter(who => lastPlayed(who) === oldest);
  const offset = Math.floor(Date.parse(day+'T00:00:00Z') / 86400000);
  const who = waiting[((offset % waiting.length) + waiting.length) % waiting.length];
  data.invitation = {day, who};
  write(data);
  return data.invitation;
}

let resize;
function decorateInvite(picker, who, birthday) {
  resize?.disconnect();
  picker.querySelector('.today-invited')?.classList.remove('today-invited');
  picker.querySelector('.today-props')?.remove();
  const card = Array.from(picker.children).find(card => card.dataset.who === who);
  if (!card) return;
  card.classList.add('today-invited');
  const sprite = card.firstElementChild, props = document.createElement('span');
  props.className = 'today-props';
  props.setAttribute('aria-hidden', 'true');
  const balloon = new Image();
  balloon.src = './art/today/balloon.webp';
  balloon.alt = '';
  props.append(balloon);
  if (birthday) {
    props.classList.add('birthday-balloons');
    props.append(balloon.cloneNode(), balloon.cloneNode());
    const cake = new Image();
    cake.alt = '';
    cake.src = './art/valley/cake.webp';
    cake.className = 'birthday-cake-badge';
    props.append(cake);
  }
  card.append(props);
  const place = () => {
    if (!sprite.naturalWidth || !card.clientWidth) return;
    const ratio = sprite.naturalWidth / sprite.naturalHeight;
    const w = Math.min(sprite.clientWidth, sprite.clientHeight * ratio), h = w / ratio;
    const side = card.getBoundingClientRect().left + card.clientWidth / 2 > innerWidth * .84 ? -1 : 1;
    const offset = birthday ? Math.min(card.clientWidth * .39, w * .49 + h * .2) : w * .49;
    props.style.left = (card.clientWidth / 2 + side * offset) + 'px';
    props.style.bottom = h * .53 + 'px';
    props.style.height = Math.max(32,Math.min(91,h*.48)) + 'px';
  };
  resize = new ResizeObserver(place);
  resize.observe(sprite);
  sprite.addEventListener('load', place, {once:true});
  place();
}

const months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const monthLengths = [31,29,31,30,31,30,31,31,30,31,30,31];

function buildBirthdays(names, onChange) {
  const rows = document.querySelector('#today-dates');
  for (const who of names) {
    const label = displayName(who);
    const row = document.createElement('div'), name = document.createElement('span');
    const month = document.createElement('select'), day = document.createElement('select');
    name.textContent = label;
    month.setAttribute('aria-label', label + ' birthday month');
    day.setAttribute('aria-label', label + ' birthday day');
    month.add(new Option('Month', ''));
    months.forEach((name, index) => month.add(new Option(name, String(index+1))));
    const stored = birthdayDate(read(), who);
    if (Array.isArray(stored) && Number.isInteger(stored[0]) && monthLengths[stored[0]-1])
      month.value = String(stored[0]);
    function fillDays(selected) {
      day.replaceChildren(new Option('Day', ''));
      const count = monthLengths[Number(month.value)-1] || 0;
      for (let n=1;n<=count;n++) day.add(new Option(String(n), String(n)));
      day.disabled = !count;
      day.value = selected >= 1 && selected <= count ? String(selected) : '';
    }
    fillDays(Array.isArray(stored) ? stored[1] : 0);
    row.append(name, month, day);
    rows.append(row);
    row.onchange = event => {
      if (event.target === month) fillDays(Number(day.value));
      const data = read();
      data.birthdays = {...data.birthdays};
      if (month.value) data.birthdays[who] = [Number(month.value), Number(day.value)];
      else if (who === 'Rayna' || who === 'Fia') data.birthdays[who] = [];
      else delete data.birthdays[who];
      write(data);
      onChange();
    };
  }
}

export { buildBirthdays, dailyInvite, decorateInvite, rememberPlay, resetTodayPlays, takeHatMoment };
