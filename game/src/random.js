// A small seeded random number generator (mulberry32): the same seed gives the same game,
// which is what makes the screenshot scenes repeatable.
export function createRandom(seed) {
  let a = seed | 0;
  return function random() {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** A fresh array of `count` distinct integers drawn from 0..`max` (exclusive), shuffled. */
export function drawIndices(random, max, count) {
  const pool = [];
  for (let index = 0; index < max; index += 1) pool.push(index);
  for (let index = pool.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const held = pool[index];
    pool[index] = pool[other];
    pool[other] = held;
  }
  return pool.slice(0, count);
}

/** The same Fisher-Yates shuffle, in place, for a hand of cards. */
export function shuffle(random, items) {
  for (let index = items.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    const held = items[index];
    items[index] = items[other];
    items[other] = held;
  }
  return items;
}
