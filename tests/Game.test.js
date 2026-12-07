import { describe, it, expect } from 'vitest';
import { Game } from '../src/logic/Game.js';
import { Player } from '../src/logic/Player.js';

// Dado que devuelve los valores de la lista en orden.
function sequence(...values) {
  let i = 0;
  return () => values[i++];
}

function newGame(rollFn = () => 4, startingPlayer = 0) {
  return new Game([new Player('Juan'), new Player('Nahue')], { rollFn, startingPlayer });
}

// Le pone dados directamente al tablero, sin pasar por turnos.
function fill(player, columnIndex, ...values) {
  for (const v of values) player.columns[columnIndex].add(v);
}

describe('Game: creación (N1)', () => {
  it('arranca con el jugador indicado', () => {
    expect(newGame(() => 4, 1).currentTurn).toBe(1);
  });

  it('si no se indica, sortea entre 0 y 1', () => {
    const g = new Game([new Player('a'), new Player('b')]);
    expect([0, 1]).toContain(g.currentTurn);
    expect(g.status).toBe('playing');
    expect(g.currentRoll).toBeNull();
  });

  it('pide exactamente 2 jugadores', () => {
    expect(() => new Game([new Player('a')])).toThrow();
  });
});

describe('Game.roll (N2)', () => {
  it('tira con rollFn y guarda currentRoll', () => {
    const g = newGame(() => 5);
    expect(g.roll()).toBe(5);
    expect(g.currentRoll).toBe(5);
  });

  it('tirar dos veces en el mismo turno: error', () => {
    const g = newGame();
    g.roll();
    expect(() => g.roll()).toThrow();
  });
});

describe('Game.place (N3)', () => {
  it('colocar en columna llena: error y el estado no cambia', () => {
    const g = newGame(() => 4);
    fill(g.players[0], 0, 1, 2, 3);
    g.roll();
    expect(() => g.place(0, 0)).toThrow();
    expect(g.players[0].columns[0].dice).toEqual([1, 2, 3]);
    expect(g.currentRoll).toBe(4);
    expect(g.currentTurn).toBe(0);
  });

  it('jugar fuera de turno: error', () => {
    const g = newGame();
    g.roll();
    expect(() => g.place(1, 0)).toThrow();
  });

  it('colocar sin haber tirado: error', () => {
    const g = newGame();
    expect(() => g.place(0, 0)).toThrow();
  });

  it('columna inválida: error', () => {
    const g = newGame();
    g.roll();
    expect(() => g.place(0, 5)).toThrow();
  });

  it('destruye 2 dados iguales de una vez', () => {
    const g = newGame(() => 4);
    fill(g.players[1], 0, 4, 1, 4);
    g.roll();
    expect(g.place(0, 0).destroyed).toBe(2);
    expect(g.players[1].columns[0].dice).toEqual([1]);
  });

  it('destruye 3 dados iguales de una vez', () => {
    const g = newGame(() => 6);
    fill(g.players[1], 2, 6, 6, 6);
    g.roll();
    expect(g.place(0, 2).destroyed).toBe(3);
    expect(g.players[1].columns[2].dice).toEqual([]);
  });

  it('si la columna de enfrente no tiene ese valor, no destruye nada', () => {
    const g = newGame(() => 3);
    fill(g.players[1], 0, 1, 2);
    g.roll();
    expect(g.place(0, 0).destroyed).toBe(0);
    expect(g.players[1].columns[0].dice).toEqual([1, 2]);
  });

  it('solo toca la columna de enfrente, nunca las otras', () => {
    const g = newGame(() => 4);
    fill(g.players[1], 0, 4);
    fill(g.players[1], 1, 4);
    fill(g.players[1], 2, 4);
    g.roll();
    g.place(0, 1);
    expect(g.players[1].columns[0].dice).toEqual([4]);
    expect(g.players[1].columns[1].dice).toEqual([]);
    expect(g.players[1].columns[2].dice).toEqual([4]);
  });

  it('los dados propios nunca se destruyen', () => {
    const g = newGame(() => 4);
    fill(g.players[0], 0, 4, 4);
    g.roll();
    g.place(0, 0);
    expect(g.players[0].columns[0].dice).toEqual([4, 4, 4]);
  });
});

describe('Game: turnos y fin (N4)', () => {
  it('después de colocar pasa el turno y se borra la tirada', () => {
    const g = newGame();
    g.roll();
    g.place(0, 0);
    expect(g.currentTurn).toBe(1);
    expect(g.currentRoll).toBeNull();
    expect(g.status).toBe('playing');
  });

  it('al llenar el tablero termina en esa jugada, sin turno extra', () => {
    const g = newGame(() => 5);
    fill(g.players[0], 0, 1, 1, 1);
    fill(g.players[0], 1, 2, 2, 2);
    fill(g.players[0], 2, 3, 3);
    g.roll();
    g.place(0, 2);
    expect(g.status).toBe('finished');
    expect(g.currentTurn).toBe(0);
    expect(g.currentRoll).toBeNull();
  });

  it('después de terminada, no se puede tirar ni colocar', () => {
    const g = newGame(() => 5);
    fill(g.players[0], 0, 1, 1, 1);
    fill(g.players[0], 1, 2, 2, 2);
    fill(g.players[0], 2, 3, 3);
    g.roll();
    g.place(0, 2);
    expect(() => g.roll()).toThrow();
    expect(() => g.place(1, 0)).toThrow();
  });
});

describe('Game.winner (N5)', () => {
  it('devuelve null si la partida no terminó', () => {
    expect(newGame().winner()).toBeNull();
  });

  it('devuelve el índice del que tiene más puntos', () => {
    const g = newGame(() => 6);
    fill(g.players[0], 0, 6, 6, 6);
    fill(g.players[0], 1, 6, 6, 6);
    fill(g.players[0], 2, 6, 6);
    fill(g.players[1], 0, 1);
    g.roll();
    g.place(0, 2);
    expect(g.winner()).toBe(0);
  });

  it('puntajes iguales al final: devuelve "draw"', () => {
    const g = newGame(() => 3);
    fill(g.players[0], 0, 1, 1, 1); // 9
    fill(g.players[0], 1, 2, 2, 2); // 18
    fill(g.players[0], 2, 3, 3);    // al colocar el 3: 27. Total 54
    fill(g.players[1], 0, 6, 6, 6); // 54
    g.roll();
    g.place(0, 2);
    expect(g.players[0].score()).toBe(54);
    expect(g.players[1].score()).toBe(54);
    expect(g.winner()).toBe('draw');
  });
});

describe('Game.subscribe (N6)', () => {
  it('avisa en cada tirada, jugada y fin', () => {
    const g = newGame(sequence(4, 2));
    fill(g.players[0], 0, 1, 1, 1);
    fill(g.players[0], 1, 2, 2, 2);
    fill(g.players[0], 2, 3, 3);
    fill(g.players[1], 2, 4, 4);
    const events = [];
    g.subscribe((game, event) => {
      expect(game).toBe(g);
      events.push(event);
    });

    g.roll();
    g.place(0, 2);

    expect(events).toEqual([
      { type: 'roll', player: 0, value: 4 },
      { type: 'place', player: 0, column: 2, value: 4, destroyed: 2 },
      { type: 'end', winner: 0 },
    ]);
  });

  it('se puede desuscribir', () => {
    const g = newGame();
    const events = [];
    const unsubscribe = g.subscribe((_, e) => events.push(e));
    unsubscribe();
    g.roll();
    expect(events).toEqual([]);
  });
});
