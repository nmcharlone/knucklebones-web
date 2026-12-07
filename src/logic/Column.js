// src/logic/Column.js
export class Column {
  constructor(rows = 3) {
    this.rows = rows;
    this.dice = [];
  }

  isFull() {
    return this.dice.length >= this.rows;
  }

  count(value) {
    return this.dice.filter(d => d === value).length;
  }

  add(value) {
    if (this.isFull()) throw new Error('La columna está llena');
    this.dice.push(value);
  }

  removeAll(value) {
    const removed = this.count(value);
    this.dice = this.dice.filter(d => d !== value);
    return removed;
  }
  
  score() {
    const distinct = new Set(this.dice);
     let total = 0;
     for (const value of distinct) {
        const n = this.count(value);
        total += value * n * n;
        }
        return total;
    }
  
}