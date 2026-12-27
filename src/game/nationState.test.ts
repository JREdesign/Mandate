import assert from 'node:assert/strict';
import test from 'node:test';
import { latestEconomy } from './economy/accounts';
import { inheritedFinanceYear } from './finance/history';
import {
  availableNationSubjects,
  buildAgeGroups,
  buildDemographicFlows,
  buildLaborComposition,
  buildMinistrySpendingSlices,
  buildQualificationComparison,
  buildSectorSlices,
  comparableEconomyMonths,
  fiscalCoveragePer100,
  formatPeopleAbbrev,
  formatUsdAbbrev,
  legacyIndicatorTarget,
  NATION_STATE_SUBJECTS,
  parseNationStateFocus,
  PLANNED_NATION_SUBJECTS,
  PLANNED_SOCIAL_INDICATORS,
} from './nationState';
import { GAME_MENUS, newsReferenceDestination } from './navigation';
import { simulateSingleDayStep } from './simulation';
import { createInitialGameState } from './worldData';

test('GAME_MENUS sustituye las catorce entradas de Indicadores por Estado de la nación y traslada Obras públicas a Territorio', () => {
  const indicadores = GAME_MENUS.find(menu => menu.id === 'indicadores');
  assert.ok(indicadores);
  assert.equal(indicadores.label, 'Estado de la nación');
  assert.deepEqual(
    indicadores.sections.map(s => s.target),
    [{ menu: 'indicadores', id: 'estado-nacion' }],
  );

  const territorio = GAME_MENUS.find(menu => menu.id === 'territorio');
  assert.ok(territorio);
  assert.ok(
    territorio.sections.some(s => s.target.menu === 'territorio' && s.target.id === 'obras-publicas'),
    'Obras públicas debe figurar en el menú Territorio',
  );
});

test('el registro ampliable de materias expone las 7 materias activas sin pestañas vacías para ámbitos futuros', () => {
  const state = createInitialGameState('playing', 42);
  const subjects = availableNationSubjects(state);
  assert.deepEqual(
    subjects.map(s => s.id),
    ['general', 'economia', 'finanzas', 'empleo', 'poblacion', 'sociedad', 'seguridad'],
  );

  // Future planned subjects remain documented in metadata without polluting active tabs
  const activeIds = new Set<string>(NATION_STATE_SUBJECTS.map(s => s.id));
  for (const planned of PLANNED_NATION_SUBJECTS) {
    assert.ok(!activeIds.has(planned.id), `No debe renderizarse la materia futura ${planned.id}`);
  }
  assert.ok(PLANNED_SOCIAL_INDICATORS.length >= 5);

  // Graceful fallback when optional subsystems are absent
  const minimal = { ...state, finance: undefined, interior: undefined, justice: undefined, territorialEconomy: undefined };
  assert.deepEqual(
    availableNationSubjects(minimal).map(s => s.id),
    ['general', 'economia', 'sociedad'],
  );
});

test('los destinos heredados y las referencias de noticias preservan la navegación y el enfoque de asuntos', () => {
  const state = createInitialGameState('playing', 42);

  assert.deepEqual(
    newsReferenceDestination(state, { kind: 'issue', id: 'vivienda' }),
    { window: { menu: 'sociedad', id: 'opinion-publica' }, focusId: 'vivienda' },
  );

  assert.deepEqual(parseNationStateFocus('sociedad:opinion:vivienda'), {
    subject: 'sociedad',
    subView: 'opinion',
    itemId: 'vivienda',
  });
  assert.deepEqual(parseNationStateFocus('economia:comercio'), {
    subject: 'economia',
    subView: 'comercio',
    itemId: undefined,
  });
  assert.deepEqual(parseNationStateFocus(undefined), { subject: 'general' });

  // Legacy 14 indicator IDs map cleanly
  assert.deepEqual(legacyIndicatorTarget('obras-publicas'), {
    menu: 'territorio',
    id: 'obras-publicas',
    focusId: undefined,
  });
  assert.deepEqual(legacyIndicatorTarget('comercio'), {
    menu: 'indicadores',
    id: 'estado-nacion',
    focusId: 'economia:comercio',
  });
  assert.deepEqual(legacyIndicatorTarget('inmigracion'), {
    menu: 'indicadores',
    id: 'estado-nacion',
    focusId: 'poblacion:inmigracion',
  });
  assert.deepEqual(legacyIndicatorTarget('opinion-publica', 'empleo'), {
    menu: 'sociedad',
    id: 'opinion-publica',
    focusId: 'empleo',
  });
  assert.deepEqual(legacyIndicatorTarget('justicia'), {
    menu: 'indicadores',
    id: 'estado-nacion',
    focusId: 'seguridad:justicia',
  });
});

test('formatos abreviados españoles y cálculo de cobertura fiscal son coherentes y veraces', () => {
  assert.equal(formatUsdAbbrev(1750, { currency: true }), '1,75 billones USD');
  assert.equal(formatUsdAbbrev(759.5), '759.500 M');
  assert.equal(formatUsdAbbrev(-45.5, { signed: true }), '−45.500 M');
  assert.equal(formatPeopleAbbrev(49_100_000), '49,1 millones');
  assert.equal(formatPeopleAbbrev(13_000, { signed: true }), '+13.000');

  assert.equal(fiscalCoveragePer100(759.5, 805), 94);
  assert.equal(fiscalCoveragePer100(0, 0), undefined);
  assert.equal(fiscalCoveragePer100(100, 100), 100);
});

test('proyecciones de sectores, finanzas, empleo, población y flujos concilian en apertura y tras avanzar dos meses', () => {
  let state = createInitialGameState('playing', 42);
  const economy = state.territorialEconomy!;
  const openingSnap = latestEconomy(economy);

  // Sectors sum to 100% and sort descending by real VAB
  const sectors = buildSectorSlices(openingSnap.national);
  const vabSum = sectors.reduce((sum, s) => sum + s.vabShare, 0);
  assert.ok(Math.abs(vabSum - 100) < 0.01, `La suma sectorial debe ser 100 %, obtenido ${vabSum}`);
  for (let i = 1; i < sectors.length; i++) {
    assert.ok(sectors[i - 1].realValueAdded >= sectors[i].realValueAdded);
  }

  // Labor composition keeps exact active & working-age denominators
  const labor = buildLaborComposition(openingSnap.national);
  assert.equal(labor.employed + labor.unemployed, labor.active);
  assert.equal(labor.employed + labor.unemployed + labor.inactive, labor.workingAge);
  assert.ok(Math.abs(labor.employmentOverActive + labor.unemploymentRate - 100) < 0.01);
  assert.ok(
    Math.abs(labor.employedOverWorkingAge + labor.unemployedOverWorkingAge + labor.inactiveOverWorkingAge - 100) < 0.01,
  );

  // Qualifications have real common scale
  const quals = buildQualificationComparison(economy, openingSnap);
  assert.equal(quals.rows.length, 3);
  assert.ok(quals.scaleMax > 0);

  // Age groups sum to 100%
  const ages = buildAgeGroups(economy);
  assert.deepEqual(ages.groups.map(group => group.label), ['Menores de 16 años', 'De 16 a 64 años', '65 años o más']);
  assert.ok(Math.abs(ages.groups.reduce((s, g) => s + g.share, 0) - 100) < 0.01);

  // Inherited finance distribution sums to 100%
  const inherited = inheritedFinanceYear(state.finance!);
  assert.ok(inherited);
  const minSlices = buildMinistrySpendingSlices(inherited.ministries);
  assert.ok(minSlices.length > 0);
  assert.ok(Math.abs(minSlices.reduce((s, m) => s + m.share, 0) - 100) < 0.01);

  // Opening demographic flows detect absence of first monthly closing
  const openingFlows = buildDemographicFlows(economy);
  assert.equal(openingFlows.hasClosing, false);
  assert.equal(comparableEconomyMonths(economy.history), undefined);

  // Advance 65 days (2 monthly closings) and verify real dynamic updates
  for (let day = 0; day < 65; day++) {
    state = simulateSingleDayStep(state).nextState;
  }
  const advancedFlows = buildDemographicFlows(state.territorialEconomy!);
  const history = state.territorialEconomy!.history;
  const [previous, latest] = history.monthly.slice(-2);
  assert.deepEqual(comparableEconomyMonths(history), { latest, previous });
  assert.equal(comparableEconomyMonths({ ...history, monthly: [latest] }), undefined);
  assert.equal(comparableEconomyMonths({ ...history, monthly: [{ ...previous, date: history.initial.date }, latest] }), undefined);
  assert.equal(advancedFlows.hasClosing, true);
  assert.ok(advancedFlows.months >= 2);
  assert.equal(
    advancedFlows.netChange,
    (advancedFlows.births - advancedFlows.deaths) + (advancedFlows.immigration - advancedFlows.emigration),
  );
});
