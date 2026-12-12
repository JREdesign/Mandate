import { randomDraw } from '../random';
import type { NamingContext } from './types';

export function nameDraw({ seed, id }: NamingContext, context: string, attempt = 0) {
  const key = `naming/${context}/${id}/${attempt}/`;
  return {
    pick<T>(values: readonly T[], part: string): T {
      return values[randomDraw(seed, key + part, values.length)];
    },
    chance(percent: number, part: string) {
      return randomDraw(seed, key + part) < percent;
    },
    weighted<T>(pool: readonly [T, number][], part: string): T {
      let n = randomDraw(seed, key + part, pool.reduce((sum, [, weight]) => sum + weight, 0));
      for (const [value, weight] of pool) {
        n -= weight;
        if (n < 0) return value;
      }
      throw new Error('Perfil de nombres sin opciones');
    },
  };
}

export type NameDraw = ReturnType<typeof nameDraw>;
