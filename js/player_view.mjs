// The grown-up's switch for who is learning on this iPad, and a small portrait that shows when it is not Rayna.
import { PLAYERS, currentPlayer, playersWithSaves, switchPlayer } from './player_store.mjs?v=f2761dd';
import { displayName, personImage } from './people.mjs?v=f2761dd';

export function initPlayers() {
  const player = currentPlayer(), row = document.querySelector('#player-choices'), started = playersWithSaves();
  for (const name of PLAYERS) {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.player = name;
    button.setAttribute('aria-pressed', String(name === player));
    button.setAttribute('aria-label', name === player ? displayName(name) + ' is playing' : 'Switch to ' + displayName(name) + '’s own save');
    const label = document.createElement('span');
    label.textContent = displayName(name);
    button.append(personImage(name, 'wave'), label);
    if (started.includes(name) && name !== 'Rayna') button.dataset.started = 'yes';
    button.onclick = () => switchPlayer(name);
    row.append(button);
  }
  document.querySelector('#player-now').textContent = displayName(player);
  document.querySelector('#player-note').textContent = (player === 'Rayna'
    ? 'Rayna is playing. '
    : displayName(player) + ' is playing. Rayna’s save is put away and is not changed. ') +
    'Each person keeps their own step, gold lines, tree and keepsakes. Tap a picture to switch.';
  if (player === 'Rayna') return;
  document.querySelector('#coach-title').textContent = 'How ' + displayName(player) + ' is doing';
  // Everyone at the iPad can see whose piano this is right now.
  const badge = document.createElement('div');
  badge.id = 'player-badge';
  badge.setAttribute('role', 'img');
  badge.setAttribute('aria-label', displayName(player) + ' is playing');
  badge.append(personImage(player, 'wave'));
  document.body.append(badge);
}
