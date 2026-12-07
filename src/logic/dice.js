export function rollDie(sides = 6, random = Math.random) {
  return Math.floor(random() * sides) + 1;
}