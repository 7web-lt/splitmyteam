export type RandomFn = () => number;

/** Uniform float in [0, 1), using the Web Crypto API when available. */
export const defaultRandom: RandomFn = () => {
  const cryptoApi = globalThis.crypto;
  if (cryptoApi?.getRandomValues) {
    const buffer = new Uint32Array(1);
    cryptoApi.getRandomValues(buffer);
    return buffer[0] / 2 ** 32;
  }
  return Math.random();
};

/** Integer in [0, maxExclusive). */
export function randomInt(maxExclusive: number, random: RandomFn = defaultRandom): number {
  return Math.floor(random() * maxExclusive);
}

/** Fisher–Yates shuffle; returns a new array and leaves the input untouched. */
export function shuffle<T>(items: readonly T[], random: RandomFn = defaultRandom): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, random);
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}
