/** Hero life in half hearts (DESIGN.md §5.4). Pure state. */
export const MAX_LIFE = 6;
export const INVULNERABLE_MS = 1000;

export interface Life { halves: number; invUntil: number }

export function createLife(): Life {
  return { halves: MAX_LIFE, invUntil: 0 };
}

/** Lose half a heart unless still invulnerable from the last hit. */
export function damage(l: Life, now: number): Life {
  if (now < l.invUntil) return l;
  return { halves: Math.max(0, l.halves - 1), invUntil: now + INVULNERABLE_MS };
}

/** Recover one full heart, capped at the max. */
export function heal(l: Life): Life {
  return { ...l, halves: Math.min(MAX_LIFE, l.halves + 2) };
}
