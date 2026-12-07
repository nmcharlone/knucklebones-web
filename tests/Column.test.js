import { describe, it, expect } from 'vitest';
import { Column } from '../src/logic/Column.js';

function columnWith(...values) {
  const col = new Column();
  for (const v of values) col.add(v);
  return col;
}

describe('Column.score', () => {
  it.each([
    [[3], 3],
    [[2, 5], 7],
    [[4, 4], 16],
    [[4, 4, 4], 36],
    [[5, 5, 2], 22],
    [[6, 6, 6], 54],
    [[1, 3, 6], 10],
    [[], 0],
  ])('%j vale %i', (values, expected) => {
    expect(columnWith(...values).score()).toBe(expected);
  });
});

describe('Column.add', () => {
  it('agrega dados hasta llenarse', () => {
    const col = columnWith(1, 2);
    expect(col.isFull()).toBe(false);
    col.add(3);
    expect(col.dice).toEqual([1, 2, 3]);
    expect(col.isFull()).toBe(true);
  });

  it('tira error si la columna está llena', () => {
    const col = columnWith(1, 2, 3);
    expect(() => col.add(4)).toThrow();
    expect(col.dice).toEqual([1, 2, 3]);
  });

  it('respeta la cantidad de filas del constructor', () => {
    const col = new Column(2);
    col.add(1);
    col.add(1);
    expect(col.isFull()).toBe(true);
    expect(() => col.add(1)).toThrow();
  });
});

describe('Column.count', () => {
  it('cuenta los dados de un valor', () => {
    const col = columnWith(4, 2, 4);
    expect(col.count(4)).toBe(2);
    expect(col.count(2)).toBe(1);
    expect(col.count(6)).toBe(0);
  });
});

describe('Column.removeAll', () => {
  it('borra 1 dado y no toca los demás', () => {
    const col = columnWith(3, 5, 2);
    expect(col.removeAll(5)).toBe(1);
    expect(col.dice).toEqual([3, 2]);
  });

  it('borra 2 dados iguales y no toca los demás', () => {
    const col = columnWith(4, 1, 4);
    expect(col.removeAll(4)).toBe(2);
    expect(col.dice).toEqual([1]);
  });

  it('borra 3 dados iguales', () => {
    const col = columnWith(6, 6, 6);
    expect(col.removeAll(6)).toBe(3);
    expect(col.dice).toEqual([]);
  });

  it('un valor que no está no cambia nada y devuelve 0', () => {
    const col = columnWith(1, 2, 3);
    expect(col.removeAll(5)).toBe(0);
    expect(col.dice).toEqual([1, 2, 3]);
  });
});
