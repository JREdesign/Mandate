import assert from 'node:assert/strict';
import test from 'node:test';
import { axisLabel } from './civicData';
import { CIVIC_ISSUES } from './issues';
import { GAME_MENUS, newsReferenceDestination, SOCIETY_SECTIONS } from './navigation';
import {
  concernDrivers,
  concernExplanation,
  issueOrganizationUnrest,
  organizationOpinions,
  satisfactionExplanation,
} from './opinions';
import { round1 } from './policies';
import {
  buildIdeologyAxes,
  concernTrendInfo,
  describeEconomicMean,
  describeSocialMean,
  formatModifierValue,
  interestDegreeLabel,
  isReferenceModifier,
  RELATED_ORGANIZATION_MIN_INTEREST,
  relatedOrganizationsForIssue,
  semanticModifierTone,
  sortAndFilterIssues,
  topConcernIssues,
} from './publicOpinion';
import { simulateSingleDayStep } from './simulation';
import { createInitialGameState } from './worldData';

test('el significado visual semántico prevalece sobre el signo matemático y conserva el signo real', () => {
  // Preocupación (lower-is-better): + es desfavorable (rojo), − es favorable (verde)
  assert.equal(semanticModifierTone(1.5, 'lower-is-better'), 'unfavorable');
  assert.equal(formatModifierValue(1.5), '+1,5');

  assert.equal(semanticModifierTone(-0.5, 'lower-is-better'), 'favorable');
  assert.equal(formatModifierValue(-0.5), '−0,5');

  // Satisfacción (higher-is-better): + es favorable (verde), − es desfavorable (rojo)
  assert.equal(semanticModifierTone(3.2, 'higher-is-better'), 'favorable');
  assert.equal(formatModifierValue(3.2), '+3,2');

  assert.equal(semanticModifierTone(-6.5, 'higher-is-better'), 'unfavorable');
  assert.equal(formatModifierValue(-6.5), '−6,5');

  // Valores de referencia estructurales (p. ej. 50) y 0 son siempre neutros
  assert.equal(isReferenceModifier({ id: 'partida' }), true);
  assert.equal(isReferenceModifier({ id: 'base' }), true);
  assert.equal(isReferenceModifier({ id: 'custom', baseline: true }), true);
  assert.equal(isReferenceModifier({ id: 'situacion' }), false);

  assert.equal(semanticModifierTone(50, 'higher-is-better', true), 'neutral');
  assert.equal(formatModifierValue(50, true), '50');

  assert.equal(semanticModifierTone(0, 'lower-is-better'), 'neutral');
  assert.equal(semanticModifierTone(0, 'higher-is-better'), 'neutral');
  assert.equal(formatModifierValue(0), '0');

  assert.equal(semanticModifierTone(Number.NaN, 'higher-is-better'), 'neutral');
  assert.equal(semanticModifierTone(4.2, 'neutral'), 'neutral');

  // Tendencia de preocupación: subir es desfavorable, bajar es favorable
  assert.equal(concernTrendInfo(0.8).tone, 'unfavorable');
  assert.equal(concernTrendInfo(0.8).symbol, '↑');
  assert.equal(concernTrendInfo(-0.7).tone, 'favorable');
  assert.equal(concernTrendInfo(-0.7).symbol, '↓');
  assert.equal(concernTrendInfo(0.1).tone, 'neutral');
  assert.equal(concernTrendInfo(0.1).symbol, '—');
});

test('Sociedad incluye Opinión pública en primera posición y las referencias de asuntos abren la ventana independiente', () => {
  assert.deepEqual(
    SOCIETY_SECTIONS.map(s => s.id),
    ['opinion-publica', 'personalidades', 'empresas', 'asociaciones', 'sindicatos', 'religiones', 'sectas'],
  );
  assert.equal(SOCIETY_SECTIONS[0].label, 'Opinión pública');

  const sociedadMenu = GAME_MENUS.find(m => m.id === 'sociedad');
  assert.ok(sociedadMenu);
  assert.equal(sociedadMenu.sections[0].target.id, 'opinion-publica');
  assert.equal(sociedadMenu.sections[0].label, 'Opinión pública');

  const state = createInitialGameState('playing', 42);
  assert.deepEqual(
    newsReferenceDestination(state, { kind: 'issue', id: 'vivienda' }),
    { window: { menu: 'sociedad', id: 'opinion-publica' }, focusId: 'vivienda' },
  );
  assert.deepEqual(
    newsReferenceDestination(state, { kind: 'issue', id: 'empleo' }),
    { window: { menu: 'sociedad', id: 'opinion-publica' }, focusId: 'empleo' },
  );
});

test('el listado completo de inquietudes soporta búsqueda sin tildes, ordenación dual y concilia con los resúmenes', () => {
  const state = createInitialGameState('playing', 42);

  const byConcern = sortAndFilterIssues(state, '', 'concern');
  assert.equal(byConcern.length, CIVIC_ISSUES.length);
  for (let i = 1; i < byConcern.length; i++) {
    assert.ok(byConcern[i - 1].concern >= byConcern[i].concern);
  }

  const bySatisfaction = sortAndFilterIssues(state, '', 'satisfaction');
  assert.equal(bySatisfaction.length, CIVIC_ISSUES.length);
  for (let i = 1; i < bySatisfaction.length; i++) {
    assert.ok(bySatisfaction[i - 1].satisfaction <= bySatisfaction[i].satisfaction);
  }

  // Accent- and case-insensitive search
  const eduMatches = sortAndFilterIssues(state, 'educacion', 'concern');
  assert.ok(eduMatches.some(row => row.id === 'educacion'));
  const youthMatches = sortAndFilterIssues(state, 'JOVENES', 'concern');
  assert.ok(youthMatches.some(row => row.id === 'jovenes'));

  // Compact top-3 summary uses exact same ranking as standalone window
  const top3 = topConcernIssues(state, 3);
  assert.deepEqual(top3.map(r => r.id), byConcern.slice(0, 3).map(r => r.id));

  // Satisfaction always marks its structural reference row ('partida') cleanly
  const satExp = satisfactionExplanation(state, top3[0].id);
  const partida = satExp.modifiers.find(m => m.id === 'partida');
  assert.ok(partida);
  assert.equal(isReferenceModifier(partida), true);
  assert.equal(semanticModifierTone(partida.value, 'higher-is-better', isReferenceModifier(partida)), 'neutral');
});

test('los colectivos relacionados derivan de la función compartida del motor y concilian exactamente con el malestar agregado', () => {
  let state = createInitialGameState('playing', 42);
  for (let day = 0; day < 5; day++) {
    state = simulateSingleDayStep(state).nextState;
  }

  const opinions = organizationOpinions(state);
  for (const issue of CIVIC_ISSUES) {
    const engineBreakdown = issueOrganizationUnrest(state, issue, opinions);
    const malestarDriver = concernDrivers(state, issue, opinions).find(m => m.id === 'malestar');
    const related = relatedOrganizationsForIssue(state, issue);

    assert.ok(malestarDriver, `Debe existir el modificador malestar en ${issue}`);
    assert.equal(malestarDriver.value, engineBreakdown.total);
    assert.equal(related.totalUnrestContribution, malestarDriver.value);
    assert.ok(
      Math.abs((related.displayedRawUnrestContribution + related.otherRawUnrestContribution) - related.rawTotalUnrestContribution) < 1e-12,
      `Suma exacta sin redondear desajustada en ${issue}`,
    );
    assert.equal(
      round1(related.displayedRawUnrestContribution + related.otherRawUnrestContribution),
      malestarDriver.value,
      `Suma real redondeada desajustada en ${issue}`,
    );
    assert.equal(
      round1(related.displayedUnrestSum + related.otherUnrestContribution + related.roundingAdjustment),
      malestarDriver.value,
      `Desglose mostrado + subtotal oculto + ajuste por redondeo debe conciliar exactamente en ${issue}`,
    );

    for (const item of related.items) {
      assert.ok(item.interestWeight > RELATED_ORGANIZATION_MIN_INTEREST);
      assert.ok(item.reach >= 0 && item.reach <= 100);
      assert.ok(item.opinion.value >= 0 && item.opinion.value <= 100);
    }
  }

  // Verify concernExplanation exposes the exact same 'malestar' value when non-zero
  const concern = concernExplanation(state, 'vivienda', opinions);
  const malestarMod = concern.modifiers.find(m => m.id === 'malestar');
  const viviendaRelated = relatedOrganizationsForIssue(state, 'vivienda');
  if (malestarMod) {
    assert.equal(malestarMod.value, viviendaRelated.totalUnrestContribution);
  }
});

test('la consulta conserva el colectivo aunque haya perdido a su representante', () => {
  const state = createInitialGameState('playing', 42);
  const before = relatedOrganizationsForIssue(state, 'vivienda');
  const item = before.items.find(entry => entry.representative);
  assert.ok(item?.representative);
  const contacts = state.civic.contacts.map(person => person.affiliationId === item.group.id
    ? { ...person, retiredOn: state.currentDate } : person);
  const after = relatedOrganizationsForIssue({ ...state, civic: { ...state.civic, contacts } }, 'vivienda');
  const matching = after.items.find(entry => entry.group.id === item.group.id);
  assert.ok(matching);
  assert.equal(matching.representative, undefined);
  assert.equal(after.totalUnrestContribution, before.totalUnrestContribution);
});

test('el desglose separa el filtro de presentación (> 0,2) del cálculo real y concilia colectivos ocultos y redondeos', () => {
  const baseState = createInitialGameState('playing', 42);

  // 1) Colectivo con interés absoluto = 0,2 (agricultores en vivienda: -0,2) movilizado en huelga:
  //    el motor lo computa (0,2 * 3 = 0,6), pero la presentación filtra > 0,2 y lo refleja en subtotal no mostrado.
  const stateWithHiddenUnrest = {
    ...baseState,
    civic: {
      ...baseState.civic,
      organizations: {
        ...baseState.civic.organizations,
        agricultores: {
          ...(baseState.civic.organizations.agricultores ?? { modifiers: [] }),
          mobilization: 'huelga' as const,
        },
      },
    },
  };

  const opinions = organizationOpinions(stateWithHiddenUnrest);
  const malestarDriver = concernDrivers(stateWithHiddenUnrest, 'vivienda', opinions).find(m => m.id === 'malestar');
  const related = relatedOrganizationsForIssue(stateWithHiddenUnrest, 'vivienda');

  assert.ok(malestarDriver);
  assert.equal(related.items.some(item => item.group.id === 'agricultores'), false);
  assert.equal(related.otherOrganizationsCount, 1);
  assert.ok(related.otherUnrestContribution >= 0.6, `Esperado subtotal oculto >= 0,6, obtenido ${related.otherUnrestContribution}`);
  assert.equal(related.totalUnrestContribution, malestarDriver.value);
  assert.equal(
    round1(related.displayedUnrestSum + related.otherUnrestContribution + related.roundingAdjustment),
    malestarDriver.value,
  );

  // 2) Escenario de redondeo donde varias contribuciones fraccionarias suman diferente antes y después de redondear a 1 decimal
  //    (p. ej. vivienda: inquilinos=1, propietarios=1, estudiantes=0.8, consumidores=0.7, migrantes=0.7, confesiones=0.6, islamica=0.6 y agricultores=0.2)
  //    Ajustamos modificadores de relación reales para obtener decimales intermedios sin tocar fórmulas.
  const roundingOrgs = { ...baseState.civic.organizations };
  for (const id of ['inquilinos', 'propietarios', 'estudiantes', 'consumidores', 'migrantes', 'confesiones', 'islamica', 'agricultores']) {
    roundingOrgs[id] = {
      ...(roundingOrgs[id] ?? { mobilization: 'calma' as const, modifiers: [] }),
      mobilization: 'calma' as const,
      modifiers: [
        ...(roundingOrgs[id]?.modifiers ?? []),
        { id: `test-drop-${id}`, label: 'Prueba de redondeo', value: -13.4, relationship: true },
      ],
    };
  }
  const roundingState = {
    ...baseState,
    civic: { ...baseState.civic, organizations: roundingOrgs },
  };
  const roundingOpinions = organizationOpinions(roundingState);
  const roundingMalestar = concernDrivers(roundingState, 'vivienda', roundingOpinions).find(m => m.id === 'malestar');
  const roundingRelated = relatedOrganizationsForIssue(roundingState, 'vivienda');

  assert.ok(roundingMalestar);
  assert.ok(roundingRelated.otherUnrestContribution > 0, 'Debe existir subtotal de colectivos con interés ≤ 0,2');
  assert.notEqual(roundingRelated.roundingAdjustment, 0, 'Debe ejercitar un ajuste de redondeo no nulo');
  assert.equal(roundingRelated.totalUnrestContribution, roundingMalestar.value);
  assert.equal(
    round1(roundingRelated.displayedRawUnrestContribution + roundingRelated.otherRawUnrestContribution),
    roundingMalestar.value,
  );
  assert.equal(
    round1(roundingRelated.displayedUnrestSum + roundingRelated.otherUnrestContribution + roundingRelated.roundingAdjustment),
    roundingMalestar.value,
  );
});

test('los umbrales descriptivos de orientación ideológica e interés son coherentes con las categorías existentes', () => {
  const state = createInitialGameState('playing', 42);
  const [economic, social] = buildIdeologyAxes(state);

  assert.equal(economic.id, 'economic');
  assert.equal(social.id, 'social');
  assert.equal(economic.segments.length, 5);
  assert.equal(social.segments.length, 5);

  const ecoSum = economic.segments.reduce((acc, s) => acc + s.share, 0);
  const socSum = social.segments.reduce((acc, s) => acc + s.share, 0);
  assert.ok(Math.abs(ecoSum - 100) <= 1, `Suma económica ~100 %, obtenido ${ecoSum}`);
  assert.ok(Math.abs(socSum - 100) <= 1, `Suma social ~100 %, obtenido ${socSum}`);

  // Categorical palette must not reuse red/green semantic concern/satisfaction bar fills
  const semanticFills = new Set(['#b77565', '#729b85', '#d49a88', '#92b99a']);
  for (const seg of [...economic.segments, ...social.segments]) {
    assert.ok(!semanticFills.has(seg.color.toLowerCase()), `El color ideológico ${seg.color} no debe coincidir con la escala semántica`);
  }

  // Economic descriptive labels must reuse exact axisLabel boundaries (-50 / -15 / +15 / +50)
  for (const value of [-80, -50, -49.9, -40, -15.1, -15, 0, 15, 15.1, 40, 49.9, 50, 80]) {
    assert.equal(describeEconomicMean(value), axisLabel(value));
  }
  assert.equal(economic.positionLabel, axisLabel(economic.mean));

  // Social descriptive labels follow the same symmetric boundaries and match the 5 band labels
  assert.equal(describeSocialMean(-50), 'Progresista');
  assert.equal(describeSocialMean(-49.9), 'Moderadamente progresista');
  assert.equal(describeSocialMean(-15.1), 'Moderadamente progresista');
  assert.equal(describeSocialMean(-15), 'Centro');
  assert.equal(describeSocialMean(15), 'Centro');
  assert.equal(describeSocialMean(15.1), 'Moderadamente conservador');
  assert.equal(describeSocialMean(49.9), 'Moderadamente conservador');
  assert.equal(describeSocialMean(50), 'Conservador');

  // Organization interest labels are strictly monotonic and aligned with 0.8, 0.5 (personalPriority), and 0.2 (presentation cutoff)
  assert.equal(interestDegreeLabel(1.0), 'Prioritario');
  assert.equal(interestDegreeLabel(0.8), 'Prioritario');
  assert.equal(interestDegreeLabel(0.79), 'Alto');
  assert.equal(interestDegreeLabel(0.5), 'Alto');
  assert.equal(interestDegreeLabel(0.49), 'Moderado');
  assert.equal(interestDegreeLabel(0.21), 'Moderado');
  assert.equal(interestDegreeLabel(0.2), 'Bajo');
  assert.equal(interestDegreeLabel(0), 'Bajo');
});
