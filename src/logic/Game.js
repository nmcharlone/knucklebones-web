import { rollDie } from './dice.js';

export class Game {
  constructor(players, { rollFn = rollDie, startingPlayer = null } = {}) {
    if (!Array.isArray(players) || players.length !== 2) {
      throw new Error('La partida necesita 2 jugadores');
    }
    this.players = players;
    this.rollFn = rollFn;
    this.currentTurn = startingPlayer ?? Math.floor(Math.random() * 2); // 0 o 1
    this.currentRoll = null;   // null = todavía no tiró en este turno
    this.status = 'playing';   // "playing" | "finished"
    this.listeners = [];
  }

  get currentPlayer() {
    return this.players[this.currentTurn];
  }

  get opponent() {
    return this.players[1 - this.currentTurn];
  }

  // Patrón Observer: fn(game, evento) en cada cambio.
  // Devuelve una función para desuscribirse.
  subscribe(fn) {
    this.listeners.push(fn);
    return () => {
      this.listeners = this.listeners.filter(l => l !== fn);
    };
  }

  emit(event) {
    for (const fn of this.listeners) fn(this, event);
  }

  roll() {
    if (this.status === 'finished') throw new Error('La partida terminó');
    if (this.currentRoll !== null) throw new Error('Ya tiraste en este turno');
    this.currentRoll = this.rollFn();
    this.emit({ type: 'roll', player: this.currentTurn, value: this.currentRoll });
    return this.currentRoll;
  }

  place(playerIndex, columnIndex) {
    // 1. Validaciones
    if (this.status === 'finished') throw new Error('La partida terminó');
    if (playerIndex !== this.currentTurn) throw new Error('No es tu turno');
    if (this.currentRoll === null) throw new Error('Primero tenés que tirar');
    const player = this.players[playerIndex];
    const column = player.columns[columnIndex];
    if (!column) throw new Error('Columna inválida');
    if (column.isFull()) throw new Error('Esa columna está llena');

    // 2. Poner el dado
    const value = this.currentRoll;
    column.add(value);

    // 3. Destruir los del mismo valor en la columna de enfrente
    const destroyed = this.opponent.columns[columnIndex].removeAll(value);
    this.emit({ type: 'place', player: playerIndex, column: columnIndex, value, destroyed });

    // 4. Terminar la partida o pasar el turno
    this.currentRoll = null;
    if (player.isBoardFull()) {
      this.status = 'finished';
      this.emit({ type: 'end', winner: this.winner() });
    } else {
      this.currentTurn = 1 - this.currentTurn;
    }

    return { value, columnIndex, destroyed };
  }

  // Índice del ganador, "draw" si empatan, null si no terminó.
  winner() {
    if (this.status !== 'finished') return null;
    const [a, b] = this.players.map(p => p.score());
    if (a === b) return 'draw';
    return a > b ? 0 : 1;
  }
}
