// Seeded pseudo-random number generator (Mulberry32) and helpers

export function createRNG(seed = 1) {
  let s = Math.floor(seed) >>> 0;
  if (s === 0) s = 1;

  function next() {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function float(min = 0, max = 1) {
    return min + next() * (max - min);
  }

  function int(min, max) {
    return Math.floor(float(min, max + 1));
  }

  function choice(arr) {
    return arr[Math.floor(next() * arr.length)];
  }

  function shuffle(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(next() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  return {
    next,
    float,
    int,
    choice,
    shuffle,
  };
}
