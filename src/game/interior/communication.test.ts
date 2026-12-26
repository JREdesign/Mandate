import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { addMonths } from '../calendar';
import {
  ASYLUM_ADMIN_WEIGHTS,
  ASYLUM_ADMIN_WEIGHTS_NOTE,
  CRIME_CLEARANCE_WEIGHTS,
  EMERGENCY_FACILITY_WEIGHTS,
  EMERGENCY_SERVICE_WEIGHTS,
  INTERIOR_CONCEPTS,
  INTERIOR_FACTOR_BREAKDOWNS,
  formatSpanishDateLong,
  formatSpanishInteger,
} from '../concepts';
import { advanceEconomyAndConstruction } from '../construction';
import { advanceInitiatives, visibleInitiatives } from '../initiatives';
import { classifyInitiativeFacts } from '../initiativeEditorial';
import type { Initiative } from '../initiativeTypes';
import {
  newsReferenceDestination,
  referenceActionKind,
  referenceActionLabel,
  referenceUnavailableReason,
} from '../navigation';
import { newsReferenceLabel } from '../news';
import { clamp } from '../policies';
import { advanceFastForwardTick, advanceRealTimeMinutes } from '../simulation';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { declareEmergency, endEmergency, extendEmergency, registerInteriorIncident } from './emergency';
import { asylumAdminCapacity as initiativesAsylumCapacity, interiorInitiatives } from './initiatives';
import { asylumAdminCapacity } from './migration';
import { interiorCut } from './model';
import { setInteriorBudget } from './portfolio';
import {
  ASYLUM_ADMIN_WEIGHTS as ENGINE_ASYLUM_WEIGHTS,
  CRIME_CLEARANCE_WEIGHTS as ENGINE_CRIME_WEIGHTS,
  EMERGENCY_FACILITY_WEIGHTS as ENGINE_FACILITY_WEIGHTS,
  EMERGENCY_SERVICE_WEIGHTS as ENGINE_EMERGENCY_WEIGHTS,
} from './coefficients';

const initial = (seed = 42) => createInitialGameState('playing', seed);
const month = (s: GameState) => advanceEconomyAndConstruction({ ...s, currentDate: addMonths(s.currentDate, 1) });

test('paridad de simulación y fuente única de verdad: reloj normal/acelerado, capacidad de asilo y pesos del motor', () => {
  const start = { ...initial(42), currentDate: '2027-01-30', dayCount: 30, minutesOfDay: 480 };
  let fast = start;
  for (let i = 0; i < 8 && fast.currentDate < '2027-02-02'; i++) {
    fast = advanceFastForwardTick(fast, '2027-02-02', 'week').nextState;
  }
  const slow = advanceRealTimeMinutes(start, 3 * 1440).nextState;
  assert.deepEqual(fast.interior, slow.interior);
  assert.deepEqual(fast.finance?.monthly, slow.finance?.monthly);

  const interior = slow.interior!;
  const expectedAdmin = clamp(
    0.65 * (interior.delivered.migratoria ?? 1)
    + 0.21 * (interior.delivered.fronteras ?? 1)
    + 0.14 * (interior.delivered.proteccion ?? 1),
    0,
    1.5,
  );
  assert.equal(asylumAdminCapacity(interior), expectedAdmin);
  assert.equal(initiativesAsylumCapacity, asylumAdminCapacity);

  // Engine weights are the single source of truth for UI breakdowns
  assert.equal(ASYLUM_ADMIN_WEIGHTS.reduce((acc, row) => acc + row.share, 0), 100);
  assert.deepEqual(
    ASYLUM_ADMIN_WEIGHTS.map(row => [row.area, row.share]),
    ENGINE_ASYLUM_WEIGHTS.map(row => [row.area, Number((row.weight * 100).toFixed(2))]),
  );
  assert.deepEqual(
    CRIME_CLEARANCE_WEIGHTS.map(row => row.share),
    ENGINE_CRIME_WEIGHTS.map(row => Number((row.weight * 100).toFixed(2))),
  );
  assert.deepEqual(
    EMERGENCY_SERVICE_WEIGHTS.map(row => [row.area, row.share]),
    ENGINE_EMERGENCY_WEIGHTS.map(row => [row.area, Number((row.weight * 100).toFixed(2))]),
  );
  assert.deepEqual(
    EMERGENCY_FACILITY_WEIGHTS.map(row => row.share),
    ENGINE_FACILITY_WEIGHTS.map(row => Number((row.weight * 100).toFixed(2))),
  );

  // Spanish 4-digit grouping & full narrative date helpers
  assert.equal(formatSpanishInteger(6221), '6.221');
  assert.equal(formatSpanishInteger(2768), '2.768');
  assert.equal(formatSpanishInteger(91240), '91.240');
  assert.equal(formatSpanishDateLong('2027-04-19'), '19 de abril de 2027');
});

test('recorrido completo de Solicitudes de asilo pendientes: voz ministerial natural, desglose visual en interfaz y efecto real al reforzar Policía migratoria', () => {
  const state = initial(42);
  let pressured = setInteriorBudget(setInteriorBudget(setInteriorBudget(state, 'migratoria', 1), 'fronteras', 1), 'proteccion', 1);
  for (let i = 0; i < 24; i++) {
    pressured = advanceInitiatives(month(pressured));
    const currentCut = interiorCut(pressured)!;
    if (currentCut.migration.asylumPending > currentCut.migration.asylumApplications * 12) break;
  }
  const cut = interiorCut(pressured)!;
  assert.ok(cut.migration.asylumPending > cut.migration.asylumApplications * 12, 'asylum backlog should exceed trigger threshold');

  const draft = interiorInitiatives(pressured).find(item => item.situationId === 'interior/tramitacion');
  assert.ok(draft, 'interior/tramitacion initiative should be detected');
  assert.equal(draft.title, INTERIOR_CONCEPTS.asylumPending.label);
  assert.equal(draft.persistence, 2);
  assert.ok(draft.facts && draft.facts.length >= 4);
  assert.equal(draft.facts[0].label, INTERIOR_CONCEPTS.asylumPending.label);
  assert.equal(draft.facts[0].value, cut.migration.asylumPending);

  // World vs UI separation: minister speaks naturally without engine formulas, weights, or jargon
  assert.ok(draft.summary.includes(formatSpanishInteger(cut.migration.asylumPending)));
  assert.ok(draft.summary.includes('Policía migratoria'));
  assert.ok(!draft.summary.includes(ASYLUM_ADMIN_WEIGHTS_NOTE), 'minister prose must not dump calculation weight disclaimers');
  assert.ok(!draft.summary.includes('65 %'), 'minister prose must not recite formula weights');
  assert.ok(!/bolsa equivalente|referencia ordinaria|volumen acumulado|resoluciones favorables/i.test(draft.summary));
  assert.deepEqual(draft.action, { kind: 'reference', reference: { kind: 'ministry-budget', id: 'interior/migratoria' } });
  assert.ok(draft.references.some(ref => ref.kind === 'law' && ref.id === 'asilo'));
  assert.ok(draft.references.some(ref => ref.kind === 'nation-subject' && ref.id === 'poblacion:inmigracion'));

  // Technical factor breakdown lives in the UI layer with engine-derived shares, disclaimer, and whereToAct links
  const breakdown = INTERIOR_FACTOR_BREAKDOWNS.tramitacion;
  assert.ok(breakdown.segments && breakdown.segments.length === 3);
  assert.deepEqual(breakdown.segments.map(s => s.share), [65, 21, 14]);
  assert.ok(breakdown.disclaimer && breakdown.disclaimer.includes('pesos del cálculo'));
  assert.ok(breakdown.referenceNote && breakdown.referenceNote.includes('100 %'));
  assert.ok(breakdown.whereToAct.some(item => item.reference.kind === 'ministry-budget' && item.reference.id === 'interior/migratoria'));
  assert.ok(breakdown.whereToAct.some(item => item.reference.kind === 'law' && item.reference.id === 'asilo'));

  let withPublished = pressured;
  for (let i = 0; i < 6 && !visibleInitiatives(withPublished).some(item => item.situationId === 'interior/tramitacion'); i++) {
    withPublished = advanceInitiatives(month(withPublished));
  }
  const published = visibleInitiatives(withPublished).find(item => item.situationId === 'interior/tramitacion');
  assert.ok(published, 'asylum initiative should become visible after consecutive monthly observations');

  const msg = withPublished.civic.messages.find(m => m.id === published.messageId);
  assert.ok(msg);
  assert.ok(!msg.body.includes('Le propongo que estudiemos esta opción'));

  const classified = classifyInitiativeFacts(published.facts, published.objective);
  assert.ok(classified);
  assert.equal(classified.diagnosisTitle, 'TRAMITACIÓN DE ASILO');
  assert.equal(classified.protagonist?.label, INTERIOR_CONCEPTS.asylumPending.label);
  assert.equal(classified.protagonist?.emphasis, 'warning');
  assert.ok(classified.extraFacts.some(f => f.label === INTERIOR_CONCEPTS.asylumAdminCapacity.label));

  assert.equal(published.action.kind, 'reference');
  const actionRef = published.action.reference;
  assert.equal(referenceActionLabel(withPublished, actionRef), 'Revisar financiación de Policía migratoria');
  assert.equal(referenceActionKind(actionRef), 'actionable');
  const dest = newsReferenceDestination(withPublished, actionRef);
  assert.deepEqual(dest, {
    window: { menu: 'ministerios', id: 'interior' },
    ministryFocus: { ministryId: 'interior', tab: 'presupuestos', budgetArea: 'migratoria' },
  });
  assert.equal(referenceUnavailableReason(withPublished, actionRef), undefined);

  let unchanged = pressured;
  let reinforced = setInteriorBudget(pressured, 'migratoria', 45);
  for (let i = 0; i < 6; i++) {
    unchanged = month(unchanged);
    reinforced = month(reinforced);
  }
  assert.ok(
    interiorCut(reinforced)!.migration.asylumPending < interiorCut(unchanged)!.migration.asylumPending,
    'raising Policía migratoria funding must reduce asylumPending over subsequent months',
  );
});

test('navegación contextual tipada, clasificación informativa vs. actuable y razones fuera del Gobierno', () => {
  const s = initial(7);
  assert.equal(newsReferenceLabel(s, { kind: 'ministry-budget', id: 'interior/migratoria' }), 'Policía migratoria (Interior)');
  assert.equal(newsReferenceLabel(s, { kind: 'ministry-tab', id: 'interior/legislacion' }), 'Legislación de Interior');
  assert.equal(newsReferenceLabel(s, { kind: 'nation-subject', id: 'poblacion:inmigracion' }), 'Inmigración · Estado de la nación');
  assert.equal(newsReferenceLabel(s, { kind: 'nation-subject', id: 'seguridad' }), 'Seguridad y justicia · Estado de la nación');

  // Informative vs actionable distinction
  assert.equal(referenceActionKind({ kind: 'ministry-tab', id: 'interior/resumen' }), 'informative');
  assert.equal(referenceActionKind({ kind: 'nation-subject', id: 'poblacion:inmigracion' }), 'informative');
  assert.equal(referenceActionKind({ kind: 'ministry-tab', id: 'interior/presupuestos' }), 'actionable');
  assert.equal(referenceActionKind({ kind: 'ministry-tab', id: 'interior/legislacion' }), 'actionable');
  assert.equal(referenceActionKind({ kind: 'ministry-tab', id: 'interior/construccion' }), 'actionable');
  assert.equal(referenceActionKind({ kind: 'ministry-budget', id: 'interior/migratoria' }), 'actionable');

  assert.deepEqual(newsReferenceDestination(s, { kind: 'ministry-tab', id: 'interior/legislacion' }), {
    window: { menu: 'ministerios', id: 'interior' },
    ministryFocus: { ministryId: 'interior', tab: 'legislacion' },
  });
  assert.deepEqual(newsReferenceDestination(s, { kind: 'law', id: 'asilo' }), {
    window: { menu: 'ministerios', id: 'interior' },
    focusId: 'asilo',
    ministryFocus: { ministryId: 'interior', tab: 'legislacion', lawId: 'asilo' },
  });
  assert.deepEqual(newsReferenceDestination(s, { kind: 'nation-subject', id: 'poblacion:inmigracion' }), {
    window: { menu: 'indicadores', id: 'estado-nacion' },
    focusId: 'poblacion:inmigracion',
  });
  assert.deepEqual(newsReferenceDestination(s, { kind: 'nation-subject', id: 'seguridad' }), {
    window: { menu: 'indicadores', id: 'estado-nacion' },
    focusId: 'seguridad',
  });

  // Out of government: executive actions explain why adjustment is unavailable while informative views remain open
  const opposition: GameState = {
    ...s,
    politics: { ...s.politics, playerRole: 'oposicion' },
  };
  const budgetReason = referenceUnavailableReason(opposition, { kind: 'ministry-budget', id: 'interior/migratoria' });
  const tabReason = referenceUnavailableReason(opposition, { kind: 'ministry-tab', id: 'interior/presupuestos' });
  const resumenReason = referenceUnavailableReason(opposition, { kind: 'ministry-tab', id: 'interior/resumen' });
  assert.ok(budgetReason && budgetReason.includes('Gobierno'));
  assert.ok(tabReason && tabReason.includes('Gobierno'));
  assert.equal(resumenReason, undefined);
});

test('las demás iniciativas de Interior hablan con naturalidad, aportan cifras reales y destinos exactos', () => {
  const base = month(initial(15));
  const latest = base.interior!.monthly[0];
  const raisedCrimes = Object.fromEntries(
    Object.entries(latest.security.crimes).map(([k, v]) => [
      k,
      { estimated: Math.round(v.estimated * 1.15), recorded: v.recorded, solved: Math.round(v.recorded * 0.25) },
    ]),
  ) as typeof latest.security.crimes;
  const stressed: GameState = {
    ...base,
    interior: {
      ...base.interior!,
      monthly: [{
        ...latest,
        security: {
          ...latest.security,
          coverage: 48,
          trust: 44,
          emergency: 50,
          crimes: raisedCrimes,
        },
      }],
    },
  };
  const drafts = interiorInitiatives(stressed);
  const byId = Object.fromEntries(drafts.map(d => [d.situationId, d]));
  assert.ok(byId['interior/cobertura']);
  assert.ok(byId['interior/supervision']);
  assert.ok(byId['interior/investigacion']);
  assert.ok(byId['interior/emergencias']);
  assert.deepEqual(byId['interior/cobertura'].action, { kind: 'reference', reference: { kind: 'ministry-budget', id: 'interior/publica' } });
  assert.deepEqual(byId['interior/supervision'].action, { kind: 'reference', reference: { kind: 'ministry-budget', id: 'interior/asuntos-internos' } });
  assert.deepEqual(byId['interior/investigacion'].action, { kind: 'reference', reference: { kind: 'ministry-budget', id: 'interior/investigacion' } });
  assert.deepEqual(byId['interior/emergencias'].action, { kind: 'reference', reference: { kind: 'ministry-budget', id: 'interior/112' } });
  assert.ok(byId['interior/investigacion'].facts?.some(f => f.label === INTERIOR_CONCEPTS.crimeClearance.label));

  for (const draft of Object.values(byId)) {
    assert.ok(draft.facts && draft.facts.length >= 1);
    assert.ok(!/cierre|referencia ordinaria|bolsa equivalente|fricción con la población|potestad extraordinaria|esclarecimiento/i.test(draft.summary));
  }
});

test('noticias de Interior: estilo periodístico claro, fechas completas en prosa y referencias precisas', () => {
  const s = initial(21);
  // 1. Budget news preserves 'nueva asignación' and attaches ministry-budget reference
  const budgeted = setInteriorBudget(s, 'migratoria', 45);
  const budgetStory = budgeted.newsFeed.find(item => item.id.startsWith('hacienda-'));
  assert.ok(budgetStory);
  assert.ok(budgetStory.headline.includes('nueva asignación'));
  assert.ok(budgetStory.references?.some(ref => ref.kind === 'ministry-budget' && ref.id === 'interior/migratoria'));

  // 2. Incident and emergency news use full Spanish dates (no ISO, no "hasta el entorno del", no "potestades extraordinarias")
  const withIncident = registerInteriorIncident(s, 'ES-ANDALUCIA', 'incendio', 0.85);
  const incidentStory = withIncident.newsFeed.find(item => item.id.startsWith('interior/incidente/'));
  assert.ok(incidentStory);
  assert.ok(!/\d{4}-\d{2}-\d{2}/.test(incidentStory.summary), 'incident summary should not expose raw ISO dates');
  assert.ok(!incidentStory.summary.includes('hasta el entorno del'), 'incident summary should use natural Spanish date phrasing');
  assert.ok(/\d{1,2} de [a-záéíóú]+ de \d{4}/.test(incidentStory.summary), 'incident summary should use full Spanish date');
  assert.ok(!incidentStory.summary.includes('El cierre territorial'), 'incident summary should avoid internal jargon');
  assert.ok(incidentStory.references?.some(ref => ref.kind === 'ministry-budget' && ref.id === 'interior/bomberos'));

  const declared = declareEmergency(withIncident);
  const declStory = declared.newsFeed.find(item => item.id.startsWith('interior-declaracion-'));
  assert.ok(declStory);
  assert.ok(!/\d{4}-\d{2}-\d{2}/.test(declStory.summary), 'emergency declaration summary should format date in Spanish');
  assert.ok(/\d{1,2} de [a-záéíóú]+ de \d{4}/.test(declStory.summary), 'emergency declaration should use full Spanish date');
  assert.ok(!/potestades extraordinarias/i.test(declStory.headline + ' ' + declStory.summary));
  assert.ok(declStory.references?.some(ref => ref.kind === 'ministry-tab' && ref.id === 'interior/legislacion'));

  const extended = extendEmergency(declared);
  assert.ok(extended.newsFeed.some(item => item.id.startsWith('interior-prorroga-')));
  const ended = endEmergency(extended);
  assert.ok(ended.newsFeed.some(item => item.id.startsWith('interior-fin-')));

  // 3. Asylum trend news uses journalistic phrasing without implying a wait-time forecast
  let fourMonths = setInteriorBudget(s, 'migratoria', 1);
  for (let i = 0; i < 3; i++) fourMonths = month(fourMonths);
  const thirdCut = fourMonths.interior!.monthly.at(-1)!;
  const highBacklogState: GameState = {
    ...fourMonths,
    interior: {
      ...fourMonths.interior!,
      monthly: [
        ...fourMonths.interior!.monthly.slice(0, -1),
        {
          ...thirdCut,
          migration: { ...thirdCut.migration, asylumPending: Math.max(thirdCut.migration.asylumPending, thirdCut.migration.asylumApplications * 20) },
        },
      ],
    },
  };
  const afterBacklog = month(highBacklogState);
  const asylumNews = afterBacklog.newsFeed.find(item => item.id === 'interior-balance-' + afterBacklog.currentDate);
  assert.ok(asylumNews, 'asylum balance news should be generated when backlog exceeds 17 months');
  assert.ok(/solicitudes de asilo.*pendientes/i.test(asylumNews.headline));
  assert.ok(!/meses de espera|bolsa equivalente|cierres/i.test(asylumNews.summary), 'asylum news must not imply a wait-time forecast or use engine jargon');
  assert.ok(asylumNews.references?.some(ref => ref.kind === 'ministry-budget' && ref.id === 'interior/migratoria'));
  assert.ok(asylumNews.references?.some(ref => ref.kind === 'law' && ref.id === 'asilo'));
  assert.ok(asylumNews.references?.some(ref => ref.kind === 'nation-subject' && ref.id === 'poblacion:inmigracion'));
});

test('compatibilidad con partidas guardadas previas e iniciativas con referencias antiguas', () => {
  const s = initial(33);
  const legacyInitiative: Initiative = {
    id: 'legacy-asilo-1',
    situationId: 'interior/tramitacion',
    scopeId: 'interior',
    kind: 'recomendación',
    objective: { kind: 'interior', topicId: 'tramitacion' },
    actor: {
      personId: s.civic.cabinet.interior!,
      name: 'Ministro de prueba',
      post: 'Ministro del Interior',
      ministryId: 'interior',
      represented: { kind: 'ministry', id: 'interior' },
    },
    recipient: { kind: 'presidency', nationId: s.playerNationId },
    persistence: 2,
    title: 'Tramitación migratoria',
    summary: 'Texto guardado de una versión anterior.',
    date: s.currentDate,
    lastReviewed: s.currentDate,
    lastMessageOn: s.currentDate,
    priority: 72,
    communicatedPriority: 72,
    tone: 'técnico',
    status: 'pendiente',
    facts: [],
    references: [{ kind: 'ministry', id: 'interior' }],
    action: { kind: 'reference', reference: { kind: 'ministry', id: 'interior' } },
    messageId: 'msg-legacy-1',
    history: [{ date: s.currentDate, status: 'pendiente' }],
  };
  const withLegacy: GameState = {
    ...s,
    initiatives: {
      entries: [legacyInitiative],
      signals: {},
      recent: {},
      lastChannel: {},
    },
  };
  const restored = deserializeCampaign(serializeCampaign(withLegacy));
  const found = restored.initiatives?.entries.find(item => item.id === 'legacy-asilo-1');
  assert.ok(found);
  assert.equal(found.title, 'Tramitación migratoria');
  assert.equal(found.action.kind, 'reference');
  assert.equal(referenceActionLabel(restored, found.action.reference), 'Abrir Ministerio del Interior');
  assert.deepEqual(newsReferenceDestination(restored, found.action.reference), {
    window: { menu: 'ministerios', id: 'interior' },
  });
});
