import assert from 'node:assert/strict';
import test from 'node:test';
import { constructionProposalMinistry } from './construction';
import { MINISTRIES } from './ministries';
import { ministryBudgetAreaName, ministryTabReference, SPECIALIZED_MINISTRY_TABS, specializedMinistry } from './ministryCapabilities';
import { newsReferenceDestination, referenceUnavailableReason } from './navigation';
import { createInitialGameState } from './worldData';
import { deserializeCampaign, serializeCampaign } from '../utils/storage';

test('el registro institucional conserva las diecisiete carteras y cada pantalla especializada registra sus pestañas reales', () => {
  const state = deserializeCampaign(serializeCampaign(createInitialGameState('playing', 42)));
  assert.equal(MINISTRIES.length, 17);
  for (const { id } of MINISTRIES) {
    assert.ok(state.civic.cabinet[id], id);
    const portfolio = specializedMinistry(state, id);
    if (portfolio) {
      for (const tab of SPECIALIZED_MINISTRY_TABS[portfolio]) {
        assert.deepEqual(newsReferenceDestination(state, { kind: 'ministry-tab', id: `${id}/${tab}` }), {
          window: { menu: 'ministerios', id },
          ministryFocus: { ministryId: id, tab },
        });
      }
    } else {
      assert.equal(ministryTabReference(state, `${id}/resumen`), undefined, id);
      assert.equal(ministryTabReference(state, `${id}/presupuestos`)?.tab, 'presupuestos', id);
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
