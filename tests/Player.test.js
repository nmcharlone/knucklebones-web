import { describe, it, expect } from 'vitest';
import { Player } from '../src/logic/Player.js';
import { rollDie } from '../src/logic/dice.js';

describe('Player', () => {
  it('arranca con 3 columnas vacías por defecto', () => {
    const p = new Player('Juan');
    expect(p.name).toBe('Juan');
    expect(p.columns).toHaveLength(3);
    expect(p.columns.every(c => c.dice.length === 0)).toBe(true);
    expect(p.score()).toBe(0);
  });

  it('acepta otra cantidad de columnas y filas', () => {
    const p = new Player('Nahue', 4, 2);
    expect(p.columns).toHaveLength(4);
    expect(p.columns.every(c => c.rows === 2)).toBe(true);
  });

  it('suma el puntaje de todas las columnas', () => {
    const p = new Player('Juan');
    p.columns[0].add(4);
    p.columns[0].add(4);
    p.columns[1].add(2);
    expect(p.score()).toBe(18);
  });

  it('tablero de tres columnas [6,6,6] da 162', () => {
    const p = new Player('Juan');
    for (const col of p.columns) {
      col.add(6);
      col.add(6);
      col.add(6);
    }
    expect(p.score()).toBe(162);
  });

  it('isBoardFull solo es true cuando todas las columnas están llenas', () => {
    const p = new Player('Juan');
    expect(p.isBoardFull()).toBe(false);
    p.columns[0].add(1); p.columns[0].add(1); p.columns[0].add(1);
    p.columns[1].add(2); p.columns[1].add(2); p.columns[1].add(2);
    p.columns[2].add(3); p.columns[2].add(3);
    expect(p.isBoardFull()).toBe(false);
    p.columns[2].add(3);
    expect(p.isBoardFull()).toBe(true);
  });
});

describe('rollDie', () => {
  it('con random fijo en 0 devuelve 1', () => {
    expect(rollDie(6, () => 0)).toBe(1);
  });

  it('con random fijo en 0.9999 devuelve 6', () => {
    expect(rollDie(6, () => 0.9999)).toBe(6);
  });

  it('siempre devuelve un entero entre 1 y 6', () => {
    for (let i = 0; i < 1000; i++) {
      const n = rollDie();
      expect(Number.isInteger(n)).toBe(true);
      expect(n).toBeGreaterThanOrEqual(1);
      expect(n).toBeLessThanOrEqual(6);
    }
  });

  it('respeta la cantidad de caras', () => {
    expect(rollDie(20, () => 0.9999)).toBe(20);
  });
});
