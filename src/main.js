import { Game } from './logic/Game.js';
import { Player } from './logic/Player.js';
import { createDie, renderPlayer, statusText, winnerText } from './ui/render.js';
import './style.css';

const landing = document.querySelector('#landing');
const setupForm = document.querySelector('#setup');
const table = document.querySelector('#table');
const statusEl = document.querySelector('#status');
const playerEls = [
  table.querySelector('[data-player="0"]'),
  table.querySelector('[data-player="1"]'),
];
const endDialog = document.querySelector('#end-dialog');

let game = null;
let names = ['Jugador 1', 'Jugador 2'];
let unsubscribe = null;

// --- Pantallas: portada, nombres y mesa ---

const screens = { landing, setup: setupForm, table };
function show(name) {
  for (const [key, el] of Object.entries(screens)) el.hidden = key !== name;
  document.body.dataset.screen = name;
  window.scrollTo({ top: 0 });
  if (name === 'setup') setupForm.querySelector('input').focus();
}

// Botones "Juguemos", logo y links del footer.
document.addEventListener('click', e => {
  const target = e.target.closest('[data-go]');
  if (target) show(target.dataset.go);
});

// Dados de ejemplo de la portada.
for (const slot of document.querySelectorAll('[data-die]')) {
  const die = createDie(Number(slot.dataset.die), slot.hasAttribute('data-broken') ? 'broken' : '');
  slot.replaceWith(die);
}
show('landing');

// Game avisa cada cambio (roll, place, end). Como "place" se emite antes de
// pasar el turno, juntamos los eventos de una jugada y dibujamos una sola vez
// cuando la partida ya quedó en su estado final.
let pendingEvents = [];
function onGameEvent(_game, event) {
  if (pendingEvents.length === 0) queueMicrotask(flush);
  pendingEvents.push(event);
}

function flush() {
  const events = pendingEvents;
  pendingEvents = [];
  render(events);
  if (events.some(e => e.type === 'end')) showEnd();
}

function render(events = []) {
  // El evento que define animaciones: dado nuevo, columna atacada o tirada.
  const highlight = events.find(e => e.type === 'place') ?? events.find(e => e.type === 'roll');
  playerEls.forEach((el, i) => renderPlayer(el, game, i, highlight));
  statusEl.textContent = statusText(game, events);
}

function startGame() {
  unsubscribe?.();
  game = new Game(names.map(n => new Player(n)));
  unsubscribe = game.subscribe(onGameEvent);
  show('table');
  render();
}

function showEnd() {
  const [a, b] = game.players;
  document.querySelector('#end-title').textContent = winnerText(game);
  document.querySelector('#end-scores').textContent =
    `${a.name} ${a.score()} — ${b.score()} ${b.name}`;
  // Un toque de pausa para que se vea el último dado antes del cartel.
  setTimeout(() => endDialog.showModal(), 700);
}

// Envuelve las acciones del juego: si Game rechaza la jugada, lo mostramos.
function tryAction(fn) {
  try {
    fn();
  } catch (err) {
    statusEl.textContent = err.message;
  }
}

function roll() {
  if (game?.status === 'playing' && game.currentRoll === null) tryAction(() => game.roll());
}

function place(columnIndex) {
  if (game?.status === 'playing') tryAction(() => game.place(game.currentTurn, columnIndex));
}

// --- Eventos del DOM ---

setupForm.addEventListener('submit', e => {
  e.preventDefault();
  const data = new FormData(setupForm);
  names = ['p0', 'p1'].map((key, i) => data.get(key).trim() || `Jugador ${i + 1}`);
  startGame();
});

// Un solo listener para los dos tableros (delegación de eventos).
table.addEventListener('click', e => {
  if (e.target.closest('[data-action="roll"]')) return roll();
  const column = e.target.closest('.column');
  const playerEl = e.target.closest('.player');
  if (column && !column.disabled && Number(playerEl.dataset.player) === game.currentTurn) {
    place(Number(column.dataset.column));
  }
});

document.addEventListener('keydown', e => {
  if (table.hidden || endDialog.open) return;
  // En inputs y botones el Espacio/números se comportan como siempre.
  if (e.target.closest('input, textarea, button')) return;
  if (e.key === ' ') {
    e.preventDefault();
    roll();
  } else if (['1', '2', '3'].includes(e.key) && game.currentRoll !== null) {
    const col = Number(e.key) - 1;
    if (!game.currentPlayer.columns[col].isFull()) place(col);
  }
});

document.querySelector('#rematch').addEventListener('click', () => {
  endDialog.close();
  startGame();
});

document.querySelector('#new-players').addEventListener('click', () => {
  endDialog.close();
  unsubscribe?.();
  game = null;
  show('setup');
});
