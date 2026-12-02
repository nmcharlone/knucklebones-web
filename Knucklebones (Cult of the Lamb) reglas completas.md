# 🎲 Knucklebones (Cult of the Lamb): reglas completas para hacerlo como web app

## 1. Objetivo del juego

Gana el jugador que tenga **más puntos totales** cuando termina la partida. Los puntos salen de los dados que tenés en tu tablero. El juego tiene dos mecánicas centrales:
- **Sumar puntos** agrupando dados iguales en una misma columna, porque los iguales **multiplican**.
- **Romper los dados del rival** colocando en tu columna un dado del mismo valor que los que él tiene en la columna de enfrente.

---

## 2. Componentes

| Elemento | Detalle |
|---|---|
| **Jugadores** | 2 (en el juego original, vos contra un NPC) |
| **Tableros** | Uno por jugador, de **3 columnas × 3 filas** (9 casillas) |
| **Dado** | 1 dado común de 6 caras (valores 1 a 6) |
| **Enfrentamiento** | La columna 1 de un jugador queda frente a la columna 1 del otro, y lo mismo con la 2 y la 3 |

```
   JUGADOR 2 (arriba)
   [ ][ ][ ]
   [ ][ ][ ]
   [ ][ ][ ]
   ---------  ← las columnas se enfrentan
   [ ][ ][ ]
   [ ][ ][ ]
   [ ][ ][ ]
   JUGADOR 1 (abajo)
```

---

## 3. Cómo se juega (turno a turno)

1. **Se sortea quién empieza** (al azar).
2. En tu turno **tirás el dado**.
3. **Elegís una columna de tu tablero** que tenga lugar libre y ponés el dado ahí. Cada columna admite hasta 3 dados. **No podés pasar el turno:** si hay lugar, tenés que colocarlo.
4. **Se aplica la regla de destrucción** (sección 4).
5. **Se recalculan los puntajes.**
6. **Se verifica si terminó la partida** (sección 6). Si no terminó, le toca al otro jugador.

---

## 4. Regla de destrucción ⚔️

Cuando ponés un dado de valor **X** en tu columna **C**, **se eliminan todos los dados de valor X** que el rival tenga en **su columna C**, la de enfrente.

**Ejemplo:**
- El rival tiene en su columna 2: `[4, 4, 1]`
- Vos ponés un **4** en tu columna 2
- El rival pierde **los dos 4** y su columna queda en `[1]`

**Detalles a tener en cuenta:**
- Solo afecta a la **columna de enfrente**. Las otras dos columnas del rival no se tocan.
- Solo afecta al **rival**. Tus propios dados nunca se destruyen por tus jugadas.
- Los dados que quedan **se reacomodan** hacia el lado del centro para cerrar los huecos. Esto es solo visual y no cambia el puntaje.
- Destruir dados **libera espacio** en el tablero del rival, así que también le alarga la partida.

---

## 5. Sistema de puntaje 🧮

El puntaje se calcula **por columna**, y después se suman las 3 columnas.

### Regla
Dentro de una columna:
- Los dados de **valor distinto** se suman normalmente.
- Los dados de **igual valor** se multiplican: la **suma de esos dados** se multiplica por **cuántos hay**.

> **Fórmula por grupo:** `valor × cantidad × cantidad`

### Tabla de ejemplos

| Columna | Cálculo | Puntos |
|---|---|---|
| `[3]` | 3 | **3** |
| `[2, 5]` | 2 + 5 | **7** |
| `[4, 4]` | (4+4) × 2 | **16** |
| `[4, 4, 4]` | (4+4+4) × 3 | **36** |
| `[5, 5, 2]` | (5+5) × 2 + 2 | **22** |
| `[6, 6, 6]` | (6+6+6) × 3 | **54** ← máximo por columna |
| `[1, 3, 6]` | 1 + 3 + 6 | **10** |

**Puntaje total** = columna 1 + columna 2 + columna 3. El máximo teórico es 162 (tres columnas de `[6,6,6]`).

---

## 6. Fin de la partida 🏁

- La partida **termina en el momento en que alguno de los dos completa sus 9 casillas**.
- No importa quién lo complete: termina en ese mismo instante y el otro jugador **no juega un turno más**.
- **Gana el que tiene más puntos.** Puede pasar que el que llenó su tablero pierda.
- Si los puntajes son iguales, es **empate**.

---

## 7. Estrategia (útil para programar una IA)

- **Apilar iguales** en la misma columna para aprovechar el multiplicador.
- **Atacar** las columnas donde el rival tiene pares o tríos de un valor que te salió.
- **No exponerte:** si apilás 6s en una columna, el rival puede destruirlos todos con un solo 6.
- **Controlar el ritmo:** si vas ganando, te conviene llenar tu tablero rápido para cerrar la partida.

---

## 8. Guía para implementarlo como web app 💻

### Modelo de datos (JavaScript)
```js
const estado = {
  tableros: [
    [[], [], []],   // jugador 0: 3 columnas, cada una con hasta 3 dados
    [[], [], []]    // jugador 1
  ],
  turno: 0,          // 0 o 1
  dadoActual: null,  // 1..6, o null si todavía no se tiró
  terminado: false
};
```

### Funciones clave
```js
const tirarDado = () => Math.floor(Math.random() * 6) + 1;

function puntajeColumna(col) {
  const conteo = {};
  col.forEach(v => conteo[v] = (conteo[v] || 0) + 1);
  return Object.entries(conteo)
    .reduce((total, [v, n]) => total + Number(v) * n * n, 0);
}

const puntajeTotal = tablero =>
  tablero.reduce((s, col) => s + puntajeColumna(col), 0);

const columnaLibre = col => col.length < 3;

const tableroLleno = tablero => tablero.every(col => col.length === 3);

function colocarDado(estado, c) {
  const yo = estado.turno, rival = 1 - yo;
  const v = estado.dadoActual;
  if (!columnaLibre(estado.tableros[yo][c])) return false; // jugada inválida

  estado.tableros[yo][c].push(v);
  // Destrucción: se borran los dados de valor v en la columna de enfrente
  estado.tableros[rival][c] = estado.tableros[rival][c].filter(d => d !== v);

  if (tableroLleno(estado.tableros[yo])) {
    estado.terminado = true;
  } else {
    estado.turno = rival;
    estado.dadoActual = null;
  }
  return true;
}
```

Con solo verificar el tablero del que acaba de jugar alcanza, porque la destrucción nunca llena el tablero del rival: solo puede vaciarlo.

### Flujo de un turno
```
[Tirar dado] → [Resaltar columnas con lugar] → [Click en columna]
→ [Colocar + destruir] → [Recalcular puntajes] → [¿Fin?] → [Cambiar turno]
```

### Casos borde para testear (tu lado QA 😉)
| Caso | Qué debería pasar |
|---|---|
| Click en una columna llena | Se ignora o muestra un aviso |
| Destruir 2 o 3 dados de una vez | Se borran todos los del mismo valor |
| La columna del rival no tiene ese valor | No pasa nada |
| Se completa el tablero en esta jugada | Termina sin turno extra |
| Puntajes iguales al final | Se muestra empate |
| Volver a tirar el dado en el mismo turno | No debería permitirse |

### IA simple para el rival
Para cada columna libre, simulá la jugada y calculá un valor: `(mi puntaje nuevo − mi puntaje actual) + (puntaje que pierde el rival)`. Después elegís la columna con el mejor resultado y, si hay empate, una al azar.

### Extras opcionales para la UI
- Animación al tirar el dado y al romper dados.
- Puntaje visible arriba o abajo de cada columna.
- Colores para resaltar los pares y los tríos (en el juego original los pares se ven amarillos y los tríos azules).
- Botón de "nueva partida" y elección de quién empieza.
