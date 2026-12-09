# knucklebones-web

Juego web de **Knucklebones** (el minijuego de dados de *Cult of the Lamb*) para 2 jugadores, hecho desde cero.

Las reglas completas están en [`Knucklebones (Cult of the Lamb) reglas completas.md`](./Knucklebones%20(Cult%20of%20the%20Lamb)%20reglas%20completas.md) y el diseño de la lógica está en [`diseno-juego.md`](./diseno-juego.md).

## Alcance (primera etapa)

- 2 jugadores **en la misma pantalla**, por turnos. La versión online queda para más adelante.
- **JavaScript puro con clases** (sin TypeScript).
- La lógica del juego (el "backend") **no toca el DOM ni la red**: son objetos que se pueden testear solos.
- Tests con **Vitest** e interfaz con **Vite**.

## Reglas en una línea cada una

- Cada jugador tiene un tablero de **3 columnas × 3 filas**.
- En su turno tira **un d6** y **tiene que** ponerlo en una columna propia con lugar.
- Al ponerlo, se **destruyen todos los dados del mismo valor** en la **columna de enfrente** (mismo índice) del rival.
- Puntaje de una columna: por cada valor, `valor × cantidad × cantidad`. El total es la suma de las 3 columnas.
- La partida termina **apenas un tablero se llena**, sin turno extra para el otro. Gana quien tenga más puntos; si empatan, es **empate**.

## Cómo correr el juego

Requisito: [Node.js](https://nodejs.org/) 22.12 o más nuevo (lo piden Vite y Vitest). Para ver qué versión tenés: `node -v`.

1. Descargá el proyecto y entrá a la carpeta:

   ```bash
   git clone https://github.com/nmcharlone/knucklebones-web.git
   cd knucklebones-web
   ```

2. Instalá las dependencias (Vite y Vitest). Se hace una sola vez:

   ```bash
   npm install
   ```

3. Levantá el juego:

   ```bash
   npm run dev
   ```

4. Abrí **http://localhost:5173** en el navegador. Para cortarlo, `Ctrl + C` en la terminal.

> No se puede abrir `index.html` con doble clic: el proyecto usa módulos de JavaScript e importa el CSS desde `main.js`, y eso lo resuelve Vite.

### Versión final (build)

```bash
npm run build     # arma la versión final en la carpeta dist/
npm run preview   # la sirve en http://localhost:4173 para probarla
```

### Cómo jugar

Pongan los nombres y arranca. En tu turno tocá **Tirar dado** (o `Espacio`) y después la columna donde va el dado (o `1`, `2`, `3`).

## Cómo correr los tests

```bash
npm test             # corre los tests una vez
npm run test:watch   # los vuelve a correr cada vez que guardás
```

## Estructura de carpetas

```
index.html          la página: header, main con las pantallas y footer
public/
  favicon.svg
src/
  main.js           conecta la página con el juego (clics, teclado, pantallas)
  style.css         estilos
  ui/
    render.js       dibuja tableros, dados y puntajes
  logic/            reglas del juego, sin DOM
    Column.js
    Player.js
    Game.js
    dice.js
tests/
  Column.test.js
  Player.test.js
  Game.test.js
```

Usamos módulos ES (`"type": "module"` en `package.json`, con `import` / `export`).

## Interfaz compartida (el contrato entre las dos partes)

Esto es lo que **Juan entrega** y **Nahue usa**. Si alguien necesita cambiarlo, se avisa antes, porque rompe el trabajo del otro.

```js
// src/logic/Column.js
export class Column {
  constructor(rows = 3)
  dice                 // number[]: valores colocados, en orden (largo <= rows)
  isFull()             // boolean: dice.length === rows
  count(n)             // cuántas veces aparece n
  add(n)               // agrega un dado; tira Error si la columna está llena
  removeAll(n)         // borra todos los dados de valor n y devuelve cuántos borró
  score()              // puntaje de la columna (valor × cantidad²)
}

// src/logic/Player.js
export class Player {
  constructor(name, { columns = 3, rows = 3 } = {})
  name
  board                // Column[]
  score()              // suma de score() de sus columnas
  isBoardFull()        // true si todas las columnas están llenas
}
```

```js
// src/logic/dice.js
export function rollDie(sides = 6, random = Math.random)  // número entre 1 y sides
```

```js
// src/logic/Game.js  (lo hace Nahue)
export class Game {
  constructor(players, { rollFn = rollDie, startingPlayer } = {})
  players              // Player[]
  currentTurn          // índice del jugador que juega (0 o 1)
  currentRoll          // número tirado, o null si todavía no tiró
  status               // "playing" | "finished"
  roll()               // tira el dado del turno; error si ya tiró
  place(playerIndex, columnIndex)  // coloca el dado, destruye, cambia turno o termina
  winner()             // índice del ganador, "draw" si empatan, null si no terminó
  subscribe(fn)        // patrón Observer: fn(game, evento) en cada cambio
}
```

`rollFn` se pasa por parámetro para que en los tests el dado sea predecible (por ejemplo, `() => 4`).

## Tareas (solo lógica, sin interfaz)

Las dos partes se pueden hacer **en paralelo**. Mientras Juan termina `Column` y `Player`, Nahue puede arrancar `Game` con una versión mínima propia de esas clases que respete el contrato de arriba.

### Juan: tablero y puntaje

- [x] **J1. Armar el proyecto:** `npm init`, `"type": "module"`, instalar Vitest (`npm i -D vitest`), scripts `test` y `test:watch`, carpetas `src/logic` y `tests`. Subirlo primero para que Nahue lo tenga.
- [x] **J2. `Column`:** `dice`, `isFull`, `count`, `add`, `removeAll`.
- [x] **J3. Puntaje de columna:** `score()` con `valor × cantidad²`.
- [x] **J4. `Player`:** tablero de N columnas, `score()` total, `isBoardFull()`.
- [x] **J5. `rollDie`** en `dice.js`, con `sides` y `random` como parámetros.
- [x] **J6. Tests** en `Column.test.js` y `Player.test.js`:
  - `[3]` = 3, `[2,5]` = 7, `[4,4]` = 16, `[4,4,4]` = 36, `[5,5,2]` = 22, `[6,6,6]` = 54, `[1,3,6]` = 10, columna vacía = 0
  - `add` en columna llena tira error
  - `removeAll` borra 1, 2 o 3 dados iguales y no toca los demás
  - `removeAll` de un valor que no está no cambia nada y devuelve 0
  - Tablero de tres columnas `[6,6,6]` da 162
  - `rollDie` siempre devuelve un entero entre 1 y 6 (probar con `random` fijo en 0 y en 0.9999)

### Nahue: partida, turnos y fin

- [x] **N1. `Game`:** crear la partida con 2 jugadores, sortear quién empieza (o usar `startingPlayer`).
- [x] **N2. `roll()`:** tira con `rollFn` y guarda `currentRoll`. No se puede tirar dos veces en el mismo turno.
- [x] **N3. `place()`:** validar (partida en curso, es su turno, ya tiró, columna con lugar), poner el dado y **destruir** los del mismo valor en la columna de enfrente del rival (`removeAll`).
- [x] **N4. Fin y turno:** si el que jugó llenó su tablero, `status = "finished"`; si no, pasa el turno y `currentRoll = null`.
- [x] **N5. `winner()`:** índice del ganador o `"draw"` si empatan.
- [x] **N6. Observer:** `subscribe(fn)` y avisar en cada tirada, jugada y fin (el evento puede decir cuántos dados se destruyeron, para el log).
- [x] **N7. Tests** en `Game.test.js`, usando `rollFn` fijo:
  - Colocar en columna llena: error y el estado no cambia
  - Jugar fuera de turno o sin haber tirado: error
  - Tirar dos veces en el mismo turno: error
  - Destruir 2 o 3 dados iguales de una vez
  - Si la columna de enfrente no tiene ese valor, no se destruye nada
  - Solo se toca la columna de enfrente, nunca las otras
  - Los dados propios nunca se destruyen
  - Al llenar el tablero termina en esa jugada, sin turno extra
  - Puntajes iguales al final: `winner()` devuelve `"draw"`
  - Después de terminada, no se puede tirar ni colocar

### Juntos, al final

- [ ] Reemplazar las versiones mínimas que haya usado Nahue por las clases reales de Juan y correr todos los tests.
- [ ] Revisar el código del otro antes de mergear (un PR por tarea o por grupo de tareas).

## Después

- Interfaz con HTML, CSS y JS, usando Vite, que se engancha a `Game` como observador.
- Jugadores los dos desde una misma pantalla 

