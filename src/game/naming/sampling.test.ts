import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTIVITIES } from '../economy/activities';
import { generateCompanyName } from './companies';
import { generatePersonName } from './people';
import { cultures, type Culture } from './profiles';
import type { BrandStyle } from './types';
import { nameKey, validName, type NameStats } from './validation';

const seed = 61027;
const count = 10_000;
const profiles = Object.keys(cultures) as Culture[];
const origins = ['724', '276', '250', '380', '620', '826', '840', '392', '156', '410', '792', '076',
  '356', '643', '566', '124', '756', '704', '504', '528', '724', '724', '724'];
const styles: BrandStyle[] = ['clasico', 'tradicional', 'moderno', 'vanguardista'];

function sample(business: boolean, i: number, registry?: Set<string>, stats?: NameStats) {
  const id = 'sample-' + i;
  if (business) {
    const originId = origins[i % origins.length];
    const value = generateCompanyName({
      id, seed, originId, activityId: ACTIVITIES[(i * 31) % ACTIVITIES.length].id,
      style: styles[(i + Math.floor(i / ACTIVITIES.length)) % styles.length],
      locality: originId === '724' ? 'Zaragoza' : undefined,
      cooperative: i % 29 === 0, stateControlled: i % 13 === 0 && i % 29 !== 0,
    }, registry, stats);
    assert.ok(value, 'Empresa agotada ' + i);
    return value;
  }
  const culture = profiles[i % profiles.length];
  const value = generatePersonName({ id, seed, culture, gender: i % 2 ? 'f' : 'm' }, registry, stats);
  assert.ok(value, 'Perfil agotado ' + culture + ' ' + i);
  return { name: value.name, pattern: cultures[culture].order };
}

for (const business of [false, true]) {
  test('10 000 identidades fuera de campaña · ' + (business ? 'empresas' : 'personas'), t => {
    const raw = new Set<string>();
    const registered = new Set<string>();
    const final = new Set<string>();
    const stats: NameStats = { invalid: 0, collisions: 0, exhausted: 0 };
    const patterns: Record<string, number> = {};
    let min = Infinity;
    let max = 0;
    let length = 0;
    const examples: string[] = [];
    for (let i = 0; i < count; i++) raw.add(nameKey(sample(business, i).name));
    const start = performance.now();
    const results = Array.from({ length: count }, (_, i) => sample(business, i, registered, stats));
    const ms = Math.round(performance.now() - start);
    for (const { name, pattern } of results) {
      assert.ok(validName(name, business), name);
      final.add(nameKey(name));
      if (examples.length < 12) examples.push(name);
      patterns[pattern] = (patterns[pattern] ?? 0) + 1;
      min = Math.min(min, name.length);
      max = Math.max(max, name.length);
      length += name.length;
    }
    t.diagnostic(JSON.stringify({ seed, count, before: count - raw.size, after: count - final.size, ...stats,
      min, max, mean: length / count, patterns, ms, examples }));
    assert.equal(registered.size, final.size);
    assert.ok(raw.size > count * .55);
    assert.ok(Object.keys(patterns).length >= 7);
    assert.ok(final.size >= raw.size);
    if (business) assert.equal(final.size, count);
    assert.ok(stats.exhausted < 10);
  });
}
