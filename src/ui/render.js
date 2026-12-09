// Funciones que dibujan el estado de un Game en el DOM.
// No modifican la partida: solo la leen.

// Posiciones de los puntos en una grilla de 3x3 (0..8) para cada cara.
const PIPS = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function createDie(value, className = '') {
  const die = document.createElement('div');
  die.className = `die ${className}`.trim();
  die.dataset.value = value;
  die.setAttribute('role', 'img');
  die.setAttribute('aria-label', `Dado ${value}`);
  for (let i = 0; i < 9; i++) {
    const pip = document.createElement('span');
    pip.className = PIPS[value].includes(i) ? 'pip on' : 'pip';
    die.append(pip);
  }
  return die;
}

// ¿Puede este jugador poner el dado en esta columna ahora mismo?
export function canPlace(game, playerIndex, columnIndex) {
  const column = game.players[playerIndex].columns[columnIndex];
  return (
    game.status === 'playing' &&
    game.currentTurn === playerIndex &&
    game.currentRoll !== null &&
    !column.isFull()
  );
}

function renderColumn(game, playerIndex, columnIndex, lastEvent) {
  const column = game.players[playerIndex].columns[columnIndex];

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'column';
  btn.dataset.column = columnIndex;
  btn.disabled = !canPlace(game, playerIndex, columnIndex);
  btn.setAttribute('aria-label', `Columna ${columnIndex + 1}, ${column.score()} puntos`);

  const slots = document.createElement('div');
  slots.className = 'slots';
  column.dice.forEach((value, i) => {
    const repeated = column.count(value);
    const classes = [];
    if (repeated === 2) classes.push('x2');
    if (repeated >= 3) classes.push('x3');
    const isNew =
      lastEvent?.type === 'place' &&
      lastEvent.player === playerIndex &&
      lastEvent.column === columnIndex &&
      i === column.dice.length - 1;
    if (isNew) classes.push('new');
    slots.append(createDie(value, classes.join(' ')));
  });
  for (let i = column.dice.length; i < column.rows; i++) {
    const empty = document.createElement('div');
    empty.className = 'slot-empty';
    slots.append(empty);
  }

  // Columna del rival que acaba de perder dados
  const wasHit =
    lastEvent?.type === 'place' &&
    lastEvent.destroyed > 0 &&
    lastEvent.player !== playerIndex &&
    lastEvent.column === columnIndex;
  if (wasHit) btn.classList.add('hit');

  const score = document.createElement('span');
  score.className = 'column-score';
  score.textContent = column.score();

  btn.append(slots, score);
  return btn;
}

export function renderPlayer(container, game, playerIndex, lastEvent) {
  const player = game.players[playerIndex];
  const isTurn = game.status === 'playing' && game.currentTurn === playerIndex;
  const winner = game.winner();

  container.classList.toggle('active', isTurn);
  container.classList.toggle('winner', winner === playerIndex);
  container.replaceChildren();

  // Panel lateral: nombre, puntaje y bandeja del dado
  const info = document.createElement('div');
  info.className = 'info';

  const name = document.createElement('h2');
  name.className = 'name';
  name.textContent = player.name;

  const total = document.createElement('p');
  total.className = 'total';
  total.innerHTML = `<span class="total-number">${player.score()}</span> puntos`;

  const tray = document.createElement('div');
  tray.className = 'tray';
  if (isTurn && game.currentRoll !== null) {
    const justRolled = lastEvent?.type === 'roll';
    tray.append(createDie(game.currentRoll, justRolled ? 'rolled' : ''));
  } else if (isTurn) {
    const rollBtn = document.createElement('button');
    rollBtn.type = 'button';
    rollBtn.className = 'btn primary roll';
    rollBtn.dataset.action = 'roll';
    rollBtn.textContent = 'Tirar dado';
    tray.append(rollBtn);
  } else {
    const placeholder = document.createElement('div');
    placeholder.className = 'slot-empty tray-empty';
    tray.append(placeholder);
  }

  info.append(name, total, tray);

  // Tablero de 3 columnas
  const board = document.createElement('div');
  board.className = 'board';
  player.columns.forEach((_, c) => board.append(renderColumn(game, playerIndex, c, lastEvent)));

  container.append(info, board);
}

export function winnerText(game) {
  const winner = game.winner();
  if (winner === null) return '';
  return winner === 'draw' ? '¡Empate!' : `¡Ganó ${game.players[winner].name}!`;
}

// Texto de estado a partir de los eventos de la última jugada
// (un place puede venir seguido de un end en la misma jugada).
export function statusText(game, events = []) {
  const name = i => game.players[i].name;
  const current = name(game.currentTurn);
  const roll = events.find(e => e.type === 'roll');
  const place = events.find(e => e.type === 'place');

  if (roll) return `${current} sacó un ${roll.value}. Elegí una columna.`;
  if (place) {
    let text = `${name(place.player)} puso un ${place.value} en la columna ${place.column + 1}.`;
    if (place.destroyed > 0) {
      const plural = place.destroyed === 1 ? 'dado' : 'dados';
      text += ` ¡Rompió ${place.destroyed} ${plural} de ${name(1 - place.player)}!`;
    }
    text += game.status === 'playing' ? ` Turno de ${current}.` : ` ${winnerText(game)}`;
    return text;
  }
  return `Empieza ${current}. Tirá el dado.`;
}
