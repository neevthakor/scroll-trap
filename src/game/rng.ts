/**
 * Deterministic Mulberry32 PRNG stored directly inside pure reducer state.
 * Calling nextRandom(state) never mutates input.
 */
export function nextRandom(rngState: number): { value: number; nextState: number } {
  const nextState = (rngState + 0x6d2b79f5) | 0;
  let t = Math.imul(nextState ^ (nextState >>> 15), 1 | nextState);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  const value = ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  return { value, nextState };
}

export function pickRandomIndex(rngState: number, length: number): { index: number; nextState: number } {
  const { value, nextState } = nextRandom(rngState);
  return { index: Math.floor(value * length) % length, nextState };
}
