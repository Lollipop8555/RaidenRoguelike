export interface Rng {
  next(): number;
  int(maxExclusive: number): number;
  pick<T>(arr: readonly T[]): T;
  weighted<T>(entries: readonly { item: T; weight: number }[]): T | null;
  chance(p: number): boolean;
  range(min: number, max: number): number;
}

export function makeRng(seed: number): Rng {
  let s = seed >>> 0;
  const next = (): number => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };

  const rng: Rng = {
    next,
    int: (maxExclusive) => Math.floor(next() * maxExclusive),
    pick: (arr) => arr[Math.floor(next() * arr.length)] as (typeof arr)[number],
    weighted: (entries) => {
      let total = 0;
      for (const e of entries) total += Math.max(0, e.weight);
      if (total <= 0) return null;
      let roll = next() * total;
      for (const e of entries) {
        roll -= Math.max(0, e.weight);
        if (roll <= 0) return e.item;
      }
      return entries.length > 0 ? entries[entries.length - 1].item : null;
    },
    chance: (p) => next() < p,
    range: (min, max) => min + next() * (max - min),
  };
  return rng;
}

export function randomSeed(): number {
  return (Date.now() ^ (Math.random() * 0xffffffff)) >>> 0;
}
