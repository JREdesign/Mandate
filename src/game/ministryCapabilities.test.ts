import assert from 'node:assert/strict';
import test from 'node:test';
import { addMonths } from './calendar';
import { advanceEconomyAndConstruction, constructionProposalMinistry } from './construction';
import { foreignRecommendations } from './diplomacy/advice';
import { economicBriefing, economicInitiatives } from './economy/economicAdvice';
import { treasuryOverview } from './finance/treasury';
import { interiorAdvice } from './interior/portfolio';
import { justiceConcerns } from './justice/observations';
import { MINISTRIES } from './ministries';
import { COMMON_MINISTRY_TABS, ministryBudgetAreaName, ministryTabReference, SPECIALIZED_MINISTRY_TABS, specializedMinistry } from './ministryCapabilities';
import { newsReferenceDestination, referenceUnavailableReason } from './navigation';
import { ministryManagement } from './policyExecution';
import { transportOverview } from './transport/portfolio';
import { createInitialGameState } from './worldData';
import { deserializeCampaign, serializeCampaign } from '../utils/storage';

test('el registro institucional conserva las diecisiete carteras y cada pantalla especializada registra sus pestañas reales', () => {
  const state = deserializeCampaign(serializeCampaign(createInitialGameState('playing', 42)));
  assert.equal(MINISTRIES.length, 17);
  for (const { id } of MINISTRIES) {
    assert.ok(state.civic.cabinet[id], id);
    const portfolio = specializedMinistry(state, id);
    for (const tab of portfolio ? SPECIALIZED_MINISTRY_TABS[portfolio] : COMMON_MINISTRY_TABS) {
      assert.deepEqual(newsReferenceDestination(state, { kind: 'ministry-tab', id: `${id}/${tab}` }), {
        window: { menu: 'ministerios', id },
        ministryFocus: { ministryId: id, tab },
      });
    }
  }
  assert.equal(ministryTabReference(state, 'hacienda/construccion'), undefined);
  assert.equal(specializedMinistry(state, 'economia'), 'economia');
  assert.equal(referenceUnavailableReason(state, { kind: 'ministry-tab', id: 'economia/construccion' }), undefined);
  assert.equal(ministryTabReference(state, 'justicia/financiacion'), undefined);
  assert.equal(ministryTabReference(state, 'industria/physical')?.label, 'Energía y extracción');
  const legacyView = { ...state, justice: undefined, interior: undefined };
  assert.deepEqual(ministryTabReference(legacyView, 'justicia/legislacion')?.tab, 'legislacion');
  assert.equal(ministryTabReference(legacyView, 'justicia/casos'), undefined);
  assert.equal(ministryBudgetAreaName(legacyView, 'interior/migratoria'), undefined);
});

test('idénticos balances ofrecen los mismos avisos, oportunidades y destinos con competencia 1 y 100', () => {
  const initial = createInitialGameState('playing', 42);
  const closed = advanceEconomyAndConstruction({ ...initial, dayCount: 31, currentDate: addMonths(initial.currentDate, 1) });
  const observed = {
    ...closed,
    finance: { ...closed.finance!, current: { ...closed.finance!.current, cash: 0 } },
    interior: { ...closed.interior!, monthly: closed.interior!.monthly.map(cut => ({ ...cut, security: { ...cut.security, officers: 150_000 } })) },
    justice: { ...closed.justice!, monthly: closed.justice!.monthly.map(cut => ({ ...cut, days: 250 })) },
  };
  const ministers = new Set(Object.values(observed.civic.cabinet));
  const withCompetence = (competence: number) => ({ ...observed, civic: { ...observed.civic,
    contacts: observed.civic.contacts.map(person => ministers.has(person.id) ? { ...person, competence } : person),
  } });
  const low = withCompetence(1), high = withCompetence(100);
  const diagnostics = {
    economia: () => [economicBriefing(low).advice, economicBriefing(high).advice],
    exteriores: () => [foreignRecommendations(low), foreignRecommendations(high)],
    hacienda: () => [treasuryOverview(low).advice, treasuryOverview(high).advice],
    interior: () => [interiorAdvice(low), interiorAdvice(high)],
    justicia: () => [justiceConcerns(low), justiceConcerns(high)],
    transporte: () => [transportOverview(low).advice, transportOverview(high).advice],
  } as const;
  for (const ministry of Object.keys(diagnostics) as (keyof typeof diagnostics)[]) {
    assert.ok(ministryManagement(low.civic, ministry).effectiveness < ministryManagement(high.civic, ministry).effectiveness, ministry);
    const [before, after] = diagnostics[ministry]();
    assert.ok(before.length, ministry);
    assert.deepEqual(before, after, ministry);
  }
  assert.ok(interiorAdvice(low).some(item => item.id === 'staff'));
  assert.ok(justiceConcerns(low).some(item => item.id === 'justicia-carga'));
  assert.deepEqual(economicInitiatives(low), economicInitiatives(high));
});

test('el catálogo de Estado de la nación abre el sector consultado y valida su identificador', () => {
  const state = createInitialGameState('playing', 42);
  const id = 'economia:produccion-comercio:sector/tecnologia';
  assert.deepEqual(newsReferenceDestination(state, { kind: 'nation-subject', id }), {
    window: { menu: 'indicadores', id: 'estado-nacion' }, focusId: id,
  });
  assert.equal(newsReferenceDestination(state, { kind: 'nation-subject', id: 'economia:produccion-comercio:sector/desconocido' }), undefined);
  assert.equal(newsReferenceDestination(state, { kind: 'nation-subject', id: id + ':724' }), undefined);
});

test('las consultas de partidas resuelven catálogos distintos y conservan la lectura en la oposición', () => {
  const state = createInitialGameState('playing', 731);
  const opposition = { ...state, politics: { ...state.politics, playerRole: 'oposicion' as const } };
  const requests = [
    ['interior', 'migratoria', 'Policía migratoria'],
    ['justicia', 'tribunales', 'Tribunales y juzgados'],
    ['transporte', 'ferroviario', 'Transporte ferroviario'],
    ['economia', 'innovacion', 'Innovación y competitividad'],
  ] as const;
  for (const [ministryId, area, name] of requests) {
    const reference = { kind: 'ministry-budget', id: `${ministryId}/${area}` } as const;
    assert.deepEqual(ministryBudgetAreaName(state, reference.id), { ministryId, area, name });
    assert.deepEqual(newsReferenceDestination(opposition, reference), {
      window: { menu: 'ministerios', id: ministryId },
      ministryFocus: { ministryId, tab: 'presupuestos', budgetArea: area },
    });
    assert.match(referenceUnavailableReason(opposition, reference) ?? '', /Gobierno/);
  }
  assert.equal(newsReferenceDestination(state, { kind: 'ministry-budget', id: 'sanidad/asistencia' }), undefined);
  assert.equal(newsReferenceDestination(state, { kind: 'ministry-budget', id: 'justicia/migratoria' }), undefined);
  assert.match(referenceUnavailableReason(state, { kind: 'ministry-tab', id: 'sanidad/construccion' }) ?? '', /obras registradas/);
});

test('una evaluación de obra llega a la cartera propietaria del catálogo', () => {
  assert.equal(constructionProposalMinistry({ aggregate: 'juzgados', target: 2000 }), 'justicia');
  assert.equal(constructionProposalMinistry({ aggregate: 'comisarias', target: 1000 }), 'interior');
  assert.equal(constructionProposalMinistry({ aggregate: 'red-secundaria', target: 20000 }), 'transporte');
  assert.equal(constructionProposalMinistry({ aggregate: 'parques-tecnologicos', target: 3 }), 'economia');
  assert.equal(constructionProposalMinistry({ action: 'modernizar', targetId: 'instalacion' }), 'industria');
  assert.equal(constructionProposalMinistry({ action: 'modernizar', transportId: 'puerto-barcelona' }), 'transporte');
});
