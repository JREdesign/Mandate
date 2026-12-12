import assert from 'node:assert/strict';
import test from 'node:test';
import { ACTIVITIES } from '../economy/activities';
import { blendMorphemes, generateCompanyName } from './companies';
import { familyByActivity } from './data/companies/families';
import { countryProfiles } from './data/countries';
import { legalForms } from './data/legalForms';
import { generatePersonName, leaderSurname } from './people';
import { cultures, type Culture } from './profiles';
import type { CompanyContext, PersonContext } from './types';
import { chooseName, MAX_ATTEMPTS, monogram, nameKey, nameRegistry, validName } from './validation';

const person: PersonContext = { id: 'muestra', seed: 42, gender: 'f', nationId: '724' };
const firm: CompanyContext = { id: 'empresa', seed: 42, originId: '724', activityId: 'semiconductores' };

test('Diccionarios, convenciones y perfiles nacionales', () => {
  const reachable = new Set([...countryProfiles.values()].flat().map(([culture, weight]) => {
    assert.ok(cultures[culture] && weight > 0);
    return culture;
  }));
  assert.equal(reachable.size, Object.keys(cultures).length);
  for (const culture of Object.keys(cultures) as Culture[]) {
    const data = cultures[culture];
    for (const pool of [data.m, data.f, data.n, data.surnames]) {
      assert.equal(new Set(pool).size, pool.length, culture);
      assert.ok(pool.every(entry => entry.trim() && entry === entry.trim() && !entry.includes('_')));
    }
    for (const gender of ['m', 'f', 'n'] as const) {
      const result = generatePersonName({ ...person, gender, culture });
      if (!data[gender].length) {
        assert.equal(result, undefined);
        continue;
      }
      assert.ok(result && validName(result.name), culture);
      assert.equal(result.culture, culture);
      assert.ok(result.name.includes(result.given));
      if (data.order !== 'personal') assert.ok(data[gender].includes(result.given));
      if (['double', 'portuguese'].includes(data.order)) {
        assert.equal(result.surnames.length, 2);
        assert.notEqual(result.surnames[0], result.surnames[1]);
      }
      if (data.order === 'familyFirst') assert.equal(result.name, result.surnames[0] + ' ' + result.given);
      if (data.order === 'single') assert.equal(result.surnames.length, 1);
      if (data.order.startsWith('patronymic') || data.order === 'lineage') {
        assert.equal(result.surnames.length, 0);
        assert.ok(result.patronymic);
      }
    }
  }
});

test('El país orienta la selección sin cambiar ni imponer el origen del nombre', () => {
  const sample = Array.from({ length: 500 }, (_, seed) => generatePersonName({ ...person, seed })!.culture);
  assert.ok(sample.filter(item => item === 'hispano').length > 400);
  assert.ok(new Set(sample).size >= 5);
  const korean = generatePersonName({ ...person, culture: 'coreano', residenceId: '250' })!;
  assert.equal(korean.culture, 'coreano');
  assert.equal(korean.name, korean.surnames[0] + ' ' + korean.given);
  const mixed = generatePersonName({ ...person, culture: 'arabe', familyCulture: 'hispano', inherited: ['de la Cruz', 'Pérez'] })!;
  assert.equal(mixed.familyCulture, 'hispano');
  assert.ok(mixed.name.endsWith(' de la Cruz Pérez') && cultures.arabe.f.includes(mixed.given));
  assert.equal(leaderSurname('María del Mar de la Cruz'), 'de la Cruz');
  assert.equal(leaderSurname('Juan Carlos Valdés'), 'Valdés');
  assert.equal(generatePersonName({ ...person, nationId: '392' })!.culture, 'japones');
  assert.equal(generatePersonName({ ...person, nationId: '408' })!.culture, 'coreano');
  assert.equal(generatePersonName({ ...person, nationId: '410' })!.culture, 'coreano');
});

test('Hermanos, variantes gramaticales, partículas y patronímicos', () => {
  const ru = generatePersonName({ ...person, culture: 'eslavo', patronymic: 'Mijáilovich', inherited: ['Volkov'] })!;
  assert.ok(ru.name.endsWith(' Mijáilovna Volkova'));
  assert.ok(generatePersonName({ ...person, culture: 'polaco', inherited: ['Kowalski'] })!.name.endsWith(' Kowalska'));
  assert.ok(generatePersonName({ ...person, culture: 'islandes', patronymic: 'Jónsson' })!.name.endsWith(' Jónsdóttir'));
  assert.ok(generatePersonName({ ...person, culture: 'malayo' })!.name.includes(' binti '));
  assert.ok(generatePersonName({ ...person, culture: 'hispano', inherited: ['Rey', 'Rey'] })!.name.endsWith(' Rey Rey'));
  const inherited = ['de la Torre', 'Sánchez'];
  const sibling = { ...person, culture: 'hispano' as const, inherited };
  const registry = nameRegistry(cultures.hispano.f.map(given => given + ' ' + inherited.join(' ')));
  const stats = { invalid: 0, collisions: 0, exhausted: 0 };
  const result = generatePersonName(sibling, registry, stats)!;
  assert.deepEqual(result.surnames, inherited);
  assert.equal(stats.collisions + stats.invalid, MAX_ATTEMPTS);
  assert.equal(stats.exhausted, 1);
});

test('Nomenclátor · composición, firmas breves y monogramas', () => {
  assert.equal(blendMorphemes('Bio', 'ora'), 'Biora');
  assert.equal(blendMorphemes('Vel', 'ly'), 'Vely');
  assert.equal(blendMorphemes('Nuv', 'ora'), 'Nuvora');
  assert.equal(blendMorphemes('  Sol ', ''), 'Sol');
  assert.equal(blendMorphemes('Camp', 'nova'), 'Campinova');
  assert.equal(monogram('Ibernova Technologies'), 'IT');
  assert.equal(monogram('Grupo Altamira'), 'GA');
  assert.equal(monogram('Solventia'), 'S');
  assert.equal(monogram('Corporación Pública de Energía'), 'CPE');
  const registry = nameRegistry();
  for (let seed = 0; seed < 15; seed++) {
    const value = generateCompanyName({ ...firm, seed, length: 'corto', style: 'vanguardista' }, registry)!;
    assert.ok(value && !value.name.includes(' '));
    assert.equal(value.pattern, 'fusión');
  }
  assert.equal(registry.size, 15);
});

test('Validación, registro normalizado y agotamiento acotado', () => {
  for (const suffix of ['S.L.', 'S. A.', 'GmbH', 'S. Coop.', 'SAS', 'Inc.', 'PLC', 'LLC', 'Lda.']) {
    assert.equal(nameKey('  Árbol-Azul, ' + suffix), nameKey('ARBOL AZUL'));
  }
  assert.equal(nameKey('O’Connor'), nameKey("O'Connor"));
  assert.notEqual(nameKey('Prisma'), nameKey('Prisma Norte'));
  for (const bad of ['Grupo Grupo', 'Falso GmbH', 'Teléfonos · Lugo', 'Hostia Hotels', 'Banca Bancia', 'Terror Energy', 'Google', 'Pedro Sánchez', 'Google Group', '$ % +']) {
    assert.ok(!validName(bad, true), bad);
  }
  const registry = nameRegistry(['Grupo Norte, S.A.']);
  let attempts = 0;
  assert.equal(chooseName(() => {
    attempts++;
    return { name: attempts % 2 ? 'Grupo Norte' : 'ABC ABC' };
  }, registry, true), undefined);
  assert.equal(attempts, MAX_ATTEMPTS);
  assert.equal(registry.size, 1);
  const redo = (i: number) => ({ name: ['Google', 'Grupo Norte', 'Grupo Río'][i] });
  assert.equal(chooseName(redo, registry, true)?.name, 'Grupo Río');
  assert.equal(registry.size, 2);
});

test('Todas las actividades de Mandate tienen una familia, estilos y marca reproducible', () => {
  assert.deepEqual([...familyByActivity.keys()].sort(), ACTIVITIES.map(item => item.id).sort());
  assert.equal(generateCompanyName({ ...firm, activityId: 'ausente' }), undefined);
  const registry = nameRegistry();
  for (const { id, name } of ACTIVITIES) {
    for (const style of ['clasico', 'tradicional', 'moderno', 'vanguardista'] as const) {
      const input = { ...firm, id, activityId: id, style, locality: 'Madrid' };
      const replay = new Set(registry);
      const generated = generateCompanyName(input, registry)!;
      assert.ok(generated && !generated.name.includes('·') && generated.name !== name + ' Madrid', id);
      assert.equal(generated.style, style);
      assert.equal(generated.mark, monogram(generated.name));
      assert.match(generated.mark, /^\p{L}{1,3}$/u);
      assert.deepEqual(generateCompanyName(input, replay), generated);
      assert.doesNotMatch(generated.name, /\bde (Ibérica|Meridional|Pirenaica|Atlántica)\b/u);
    }
  }
  assert.equal(registry.size, ACTIVITIES.length * 4);
});

test('El origen rige el idioma y la forma jurídica, independientemente de la sede y el estilo', () => {
  for (const originId of countryProfiles.keys()) {
    const value = generateCompanyName({ ...firm, originId, locality: 'Madrid' })!;
    assert.ok(value && validName(value.name, true), originId);
    if (value.legalName) assert.ok(legalForms(originId).includes(value.legalForm!));
    else assert.equal(legalForms(originId).length, 0);
  }
  const german = generateCompanyName({ ...firm, originId: '276', locality: 'Madrid', legalForm: 'GmbH' })!;
  assert.ok(german.legalName?.endsWith(' GmbH'));
  assert.equal(german.language, 'de');
  assert.doesNotMatch(german.name, /Grupo|Madrid|Semiconductores/);
  assert.equal(generateCompanyName({ ...firm, legalForm: 'LLC' })!.legalName?.includes('LLC'), false);
  assert.equal(generateCompanyName({ ...firm, activityId: 'seguros' })!.legalForm, 'S.A.');
  assert.equal(generateCompanyName({ ...firm, cooperative: true })!.legalForm, 'S. Coop.');
  const publicNames = Array.from({ length: 20 }, (_, seed) =>
    generateCompanyName({ ...firm, seed, length: 'largo', stateControlled: true })!.pattern);
  assert.ok(publicNames.includes('pública') && publicNames.some(pattern => pattern !== 'pública'));
});

test('Generación sin reloj, red ni fuente de azar externa', t => {
  const unavailable = () => { throw new Error('Dependencia externa'); };
  t.mock.method(Math, 'random', unavailable);
  t.mock.method(Date, 'now', unavailable);
  t.mock.method(globalThis, 'fetch', unavailable);
  assert.deepEqual(generatePersonName(person), generatePersonName(person));
  assert.deepEqual(generateCompanyName(firm), generateCompanyName(firm));
  const first = generateCompanyName(firm)!;
  const next = generateCompanyName(firm, nameRegistry([first.name]))!;
  assert.notEqual(first.name, next.name);
  assert.notDeepEqual(generatePersonName(person), generatePersonName({ ...person, seed: 100 }));
});
