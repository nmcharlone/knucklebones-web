# Knucklebones: diseño de la lógica del juego

Documento para acordar cómo implementamos la parte "del juego" (modelo, reglas y estado). Todavía no es código: es el plan.

## 1. Reglas (resumen)

- 2 jugadores. Cada uno tiene su propio tablero de **3 columnas x 3 filas** (`Columns` x `Rows`).
- En su turno, el jugador **tira un dado** (d6) y **debe colocarlo** en una columna de su lado que tenga lugar.
- Al colocarlo, se **destruyen todos los dados con ese mismo número** que haya en la **columna opuesta** (la del mismo índice) del rival.
- El puntaje de una columna es la suma, por cada número, de `N * R^2`.
- El puntaje del jugador es la suma de sus columnas.
- La partida termina cuando **uno de los dos tableros se llena**. Gana quien tenga más puntaje (hay que definir qué pasa en caso de empate).

## 2. Fórmula de puntaje

- `N` = número de la cara del dado (1..DiceSides)
- `R` = cantidad de veces que `N` aparece en esa columna (0..Rows)
- Valor de un número en una columna: `R^2 * N`
- Valor de la columna: suma de ese valor para todos los números de 1 a `DiceSides`

Tabla de ejemplo (valor de un número según repeticiones):

| R | Valor | Ejemplo con N = 6 |
|---|-------|-------------------|
| 0 | 0 | 0 |
| 1 | N | 6 |
| 2 | 4 * N | 24 |
| 3 | 9 * N | 54 |

Nota: si parametrizamos `DiceSides` y `Rows`, el mismo código sirve para otros dados y tableros.

## 3. Parámetros configurables

| Nombre | Significado | Valor por defecto |
|--------|-------------|-------------------|
| `players` | cantidad de jugadores | 2 |
| `diceSides` | caras del dado | 6 |
| `rows` | filas por columna (capacidad) | 3 |
| `columns` | columnas por tablero | 3 |

## 4. Modelo de datos

```
Game
  players: Player[]        // 2 jugadores
  currentTurn: índice del jugador que juega
  currentRoll: número tirado (o null si todavía no tiró)
  status: "waiting" | "playing" | "finished"
  observers: lista de observadores

Player
  name
  board: Column[]          // tamaño = columns
  score                    // suma de los puntajes de sus columnas

Column
  dice: number[]           // los valores colocados (largo <= rows)
  score                    // se calcula a partir de dice
  isFull()                 // dice.length == rows
  count(n)                 // cuántas veces aparece n
```

### Decisión a discutir: cómo guardar el contenido de la columna

- **Opción A (tu boceto):** por cada número del 1 al `diceSides`, guardar sus repeticiones, más contadores de `occupied` y `available`.
- **Opción B (propuesta):** guardar solo la lista `dice[]`. Entonces `occupied = dice.length`, `available = rows - dice.length` y las repeticiones salen de contar. Así hay una sola fuente de verdad y no se desincronizan los contadores. Además sirve para dibujar los dados en pantalla.

Recomendación: la B, y calcular los puntajes siempre a partir de `dice[]`.

## 5. Cálculo del estado

```
calculateNumberValue(number, repetitions):
    return repetitions^2 * number

columnScore(column):
    sum = 0
    for n from 1 to diceSides:
        sum += calculateNumberValue(n, column.count(n))
    return sum

playerScore(player):
    return suma de columnScore(c) para cada columna c del tablero
```

Después de cada jugada se recalculan los puntajes de las columnas afectadas y de los dos jugadores.

## 6. Operaciones principales

```
rollDice():
    currentRoll = número aleatorio entre 1 y diceSides

placeNumber(playerIndex, columnIndex):
    validar: partida en curso, es el turno de playerIndex, ya hay un dado tirado,
             y la columna columnIndex no está llena
    oponente = el otro jugador
    columnaOpuesta = oponente.board[columnIndex]      // mismo índice de columna

    // 1) destruir dados del rival
    columnaOpuesta.dice = columnaOpuesta.dice sin los que valen currentRoll

    // 2) colocar el dado propio
    jugador.board[columnIndex].dice.push(currentRoll)

    // 3) recalcular puntajes de columnas y de jugadores
    // 4) si algún tablero quedó lleno -> status = "finished" y se determina ganador
    //    si no -> currentTurn pasa al otro jugador, currentRoll = null
    // 5) notificar a los observadores
```

Importante: la destrucción ocurre en la columna **opuesta** (mismo índice de columna), nunca en otra.

## 7. Patrón Observer

El `Game` es el *sujeto* (subject). Cada vez que cambia el estado (tirada, jugada, fin de partida) llama a `notify()` y todos los *observadores* se actualizan solos.

Posibles observadores:

- **Renderer del tablero:** redibuja dados y columnas.
- **Panel de puntajes y turno:** muestra puntajes y de quién es el turno.
- **Sincronización online:** envía el nuevo estado al otro jugador.
- **Mensajes / log:** "se destruyeron 2 dados de valor 4".

Ventaja: la lógica del juego no sabe nada de HTML ni de la red; la interfaz se engancha como observador.

### ¿Singleton?

No es necesario y conviene evitarlo para `Game`:

- En un servidor online va a haber **una partida por cada par de jugadores**, o sea varias instancias de `Game` al mismo tiempo.
- Singleton complica los tests y deja estado global.
- Si hace falta algo único, sería un `GameManager` o `Lobby` que administra las partidas, y ahí sí tendría sentido (aunque tampoco es obligatorio).

## 8. Flujo de un turno

1. El jugador activo tira el dado (`rollDice`).
2. Elige una columna con lugar.
3. `placeNumber` aplica las reglas y recalcula todo.
4. Se notifica a los observadores y se actualiza la pantalla.
5. Si el juego no terminó, pasa el turno.

## 9. Casos borde a resolver

- Columna llena: no se puede elegir (la interfaz debe deshabilitarla).
- Empate al final de la partida.
- Jugador que se desconecta (online).
- Qué pasa si se recarga la página en medio de una partida.
- Quién tira el dado en el modo online: lo ideal es que lo decida el servidor, para evitar trampas.

## 10. Parte visual

Pendiente de definir.
