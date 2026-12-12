import assert from 'node:assert/strict';
import test from 'node:test';
import { loadCampaign, saveCampaign } from '../../utils/storage';
import { addMonths } from '../calendar';
import { characterFactory } from '../characters';
import { enactBusinessIntervention } from '../enterprises/interventions';
import { ENTERPRISE_PROFILES } from '../enterprises/profile';
import { companyDirector } from '../enterprises/queries';
import { newsReferenceDestination } from '../navigation';
import { newsReferenceLabel } from '../news';
import { leaveOffice } from '../personnel';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { countryProfiles } from './data/countries';
import { monogram, nameKey } from './validation';

const start = () => createInitialGameState('playing', 42);
const identities = (state: GameState) => ({
  people: state.civic.contacts.map(p => [p.id, p.name, p.nameParts, p.nationId, p.postId, p.partyId, p.organizationIds, p.familyRole]),
  companies: Object.values(state.enterprises!.companies).map(c => [c.id, c.name, c.mark, c.legalName, c.originNationId]),
});

test('El atlas, la familia, las referencias reales y los cargos conservan sus identificadores', () => {
  const state = start();
  assert.deepEqual([...countryProfiles.keys()].sort(), Object.keys(state.nations).sort());
  const person = (id: string) => state.civic.contacts.find(contact => contact.id === id)!;
  const father = person('familia-padre').nameParts!;
  const mother = person('familia-madre').nameParts!;
  assert.ok(state.leader.name.endsWith(' ' + father.surnames[0]));
  assert.deepEqual(person('familia-hermana').nameParts!.surnames, [father.surnames[0], mother.surnames[0]]);
  assert.equal(person(state.constitution.playerPersonId).name, state.leader.name);
  assert.equal(person('dirigente-felipe-vi').name, 'Felipe VI');
  const foreign = person('dirigente-emmanuel-macron');
  assert.equal(foreign.name, 'Emmanuel Macron');
  assert.equal(foreign.nameParts, undefined);
  const initial = Object.values(state.enterprises!.companies);
  assert.equal(initial.length, 15);
  for (const reference of ENTERPRISE_PROFILES['724']!) {
    const company = state.enterprises!.companies[reference.id];
    assert.equal(company.name, reference.name);
    assert.equal(company.mark, reference.mark);
    assert.ok(companyDirector(state, company)?.nameParts);
  }
  const advisor = person('asesor-medico');
  const changed = leaveOffice(state.civic, state.politics, advisor.id);
  assert.equal(changed.contacts.find(item => item.id === advisor.id)?.name, advisor.name);
  const replacement = changed.contacts.find(item => item.postId === advisor.postId)!;
  assert.ok(replacement.nameParts && replacement.id !== advisor.id && replacement.name !== advisor.name);
});

test('Cambiar idioma o provocar una colisión no altera los sorteos personales', () => {
  const create = (names: string[], culture: 'hispano' | 'japones') =>
    characterFactory(42, new Set(names))('actor', 'social', 'trabajo', 'Portavoz', 20, 15, '#abc', 'm', { culture });
  const { name, nameParts, ...attributes } = create([], 'hispano');
  const { name: other, nameParts: changed, ...after } = create([], 'japones');
  const { name: retry, nameParts: retried, ...resolved } = create([name], 'hispano');
  assert.notEqual(name, other);
  assert.notEqual(retry, name);
  assert.equal(nameParts?.culture, retried?.culture);
  assert.notEqual(nameParts?.culture, changed?.culture);
  assert.deepEqual(attributes, after);
  assert.deepEqual(attributes, resolved);
});

test('Campaña ordinaria, avance mensual, recarga, prensa y dirección empresarial', t => {
  const values = new Map<string, string>();
  Object.defineProperty(globalThis, 'window', { configurable: true, value: { localStorage: {
    getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value),
  } } });
  t.after(() => Reflect.deleteProperty(globalThis, 'window'));
  const normal = advanceRealTimeMinutes(start(), 396 * 1440).nextState;
  assert.equal(normal.currentDate, '2028-02-01');
  let fast = start();
  for (let month = 1; month <= 13; month++) {
    const target = addMonths(fast.currentDate, 1);
    for (let day = 0; day < 31 && fast.currentDate !== target; day++) {
      fast = advanceFastForwardTick(fast, target, 'month').nextState;
    }
    assert.equal(fast.currentDate, target);
    if (month === 9) {
      saveCampaign(fast);
      fast = loadCampaign()!;
    }
  }
  assert.deepEqual(identities(fast), identities(normal));
  assert.ok(normal.civic.contacts.some(p => p.id.startsWith('relevo-') && p.nameParts));
  const companies = Object.values(normal.enterprises!.companies);
  assert.equal(new Set(companies.map(item => nameKey(item.name))).size, companies.length);
  // The news alert and the domestic legal form belong to promoted firms, not confidential entry studies.
  const created = companies.filter(item => item.origin === 'simulacion' && !item.establishment);
  assert.ok(created.length);
  for (const company of created) {
    const director = companyDirector(normal, company)!;
    assert.ok(director.nameParts && director.role.includes(company.name));
    assert.equal(company.mark, monogram(company.name));
    assert.ok(company.legalName?.startsWith(company.name) && !company.name.includes('·'));
    const reference = { kind: 'company', id: company.id } as const;
    assert.equal(newsReferenceLabel(normal, reference), company.name);
    assert.deepEqual(newsReferenceDestination(normal, reference), {
      window: { menu: 'sociedad', id: 'empresas' }, focusId: company.id,
    });
    assert.ok(normal.newsFeed.some(item => item.headline.includes(company.name) && item.priority === 'alta'
      && item.references?.some(ref => ref.id === company.id)));
    assert.ok(normal.civic.messages.some(item => item.title.includes(company.name)
      && item.references?.some(ref => ref.id === company.id)));
  }
  t.diagnostic(JSON.stringify(created.map(company => [company.id, company.legalName, company.mark, companyDirector(normal, company)!.name])));
  saveCampaign(normal);
  const restored = loadCampaign()!;
  assert.deepEqual(identities(restored), identities(normal));
  const chosen = created[0];
  const target = { companyId: chosen.id };
  const acquired = enactBusinessIntervention(restored, { target, instrument: 'nacionalizar' });
  assert.equal(acquired.enterprises!.companies[chosen.id].publicShare, 1);
  const sold = enactBusinessIntervention(acquired, { target, instrument: 'privatizar' });
  assert.equal(sold.enterprises!.companies[chosen.id].publicShare, 0);
  assert.deepEqual(identities(sold), identities(restored));

  // Simulate the unversioned optional fields of an existing phase 6 save.
  const legacy = restored.enterprises!.companies[chosen.id];
  legacy.name = 'Seguros · Madrid';
  legacy.mark = 'MAD';
  legacy.status = 'cerrada';
  delete legacy.legalName;
  delete legacy.originNationId;
  const archived = restored.civic.contacts.find(item => item.id === 'familia-padre')!;
  delete archived.nameParts;
  archived.name = 'Héctor Serrano';
  saveCampaign(restored);
  const loaded = loadCampaign()!;
  assert.deepEqual(identities(loaded), identities(restored));
  assert.deepEqual(loaded.enterprises!.companies[chosen.id].events, legacy.events);
});
