import { Column } from './Column.js';

export class Player {
  constructor(name, columns = 3, rows = 3) {
    this.name = name;
    this.columns = Array.from({ length: columns }, () => new Column(rows));
  }

  score() {
    return this.columns.reduce((total, col) => total + col.score(), 0);
  }

  isBoardFull() { // Funcion que se fija si el tablero esta lleno 
    return this.columns.every(col => col.isFull());
  }
}