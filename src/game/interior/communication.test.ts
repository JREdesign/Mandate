import assert from 'node:assert/strict';
import test from 'node:test';
import { deserializeCampaign, serializeCampaign } from '../../utils/storage';
import { addMonths } from '../calendar';
import { ASYLUM_ADMIN_WEIGHTS, ASYLUM_ADMIN_WEIGHTS_NOTE, INTERIOR_CONCEPTS } from '../concepts';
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
import { asylumAdminCapacity, interiorInitiatives } from './initiatives';
import { interiorCut } from './model';
import { setInteriorBudget } from './portfolio';

const initial = (seed = 42) => createInitialGameState('playing', seed);
const month = (s: GameState) => advanceEconomyAndConstruction({ ...s, currentDate: addMonths(s.currentDate, 1) });

test('paridad de simulación: reloj normal y acelerado producen el mismo estado de Interior y capacidad de asilo', () => {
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
  assert.equal(ASYLUM_ADMIN_WEIGHTS.reduce((acc, row) => acc + row.share, 0), 100);
});

test('recorrido completo de Solicitudes de asilo pendientes: iniciativa fundada, destino exacto y efecto real al reforzar Policía migratoria', () => {
  const state = initial(42);
  // Lower migration-processing areas and advance months so asylum backlog builds organically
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
  assert.equal(draft.facts[0].label, 'Solicitudes de asilo pendientes');
  assert.equal(draft.facts[0].value, cut.migration.asylumPending);
  assert.ok(draft.summary.includes(cut.migration.asylumPending.toLocaleString('es-ES')));
  assert.ok(draft.summary.includes('Policía migratoria'));
  assert.ok(draft.summary.includes(ASYLUM_ADMIN_WEIGHTS_NOTE));
  assert.deepEqual(draft.action, { kind: 'reference', reference: { kind: 'ministry-budget', id: 'interior/migratoria' } });
  assert.ok(draft.references.some(ref => ref.kind === 'law' && ref.id === 'asilo'));
  assert.ok(draft.references.some(ref => ref.kind === 'nation-subject' && ref.id === 'poblacion:inmigracion'));

  // Advance additional months if needed until persistence === 2 emits the visible initiative
  let withPublished = pressured;
  for (let i = 0; i < 6 && !visibleInitiatives(withPublished).some(item => item.situationId === 'interior/tramitacion'); i++) {
    withPublished = advanceInitiatives(month(withPublished));
  }
  const published = visibleInitiatives(withPublished).find(item => item.situationId === 'interior/tramitacion');
  assert.ok(published, 'asylum initiative should become visible after consecutive monthly observations');

  // Verify private message copy never uses generic filler
  const msg = withPublished.civic.messages.find(m => m.id === published.messageId);
  assert.ok(msg);
  assert.ok(!msg.body.includes('Le propongo que estudiemos esta opción'));

  // Verify editorial visual diagnosis classifies asylum facts properly
  const classified = classifyInitiativeFacts(published.facts, published.objective);
  assert.ok(classified);
  assert.equal(classified.diagnosisTitle, 'TRAMITACIÓN DE ASILO');
  assert.equal(classified.protagonist?.label, 'Solicitudes de asilo pendientes');
  assert.equal(classified.protagonist?.emphasis, 'warning');
  assert.ok(classified.extraFacts.some(f => f.label === 'Capacidad de tramitación'));

  // Explicit contextual CTA & typed destination (no auto-execution)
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

  // Executing budget increase in Policía migratoria reduces asylumPending compared to keeping low funding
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

test('navegación contextual tipada y razones de no disponibilidad fuera del Gobierno', () => {
  const s = initial(7);
  assert.equal(newsReferenceLabel(s, { kind: 'ministry-budget', id: 'interior/migratoria' }), 'Policía migratoria (Interior)');
  assert.equal(newsReferenceLabel(s, { kind: 'ministry-tab', id: 'interior/legislacion' }), 'Legislación de Interior');
  assert.equal(newsReferenceLabel(s, { kind: 'nation-subject', id: 'poblacion:inmigracion' }), 'Inmigración · Estado de la nación');
  assert.equal(newsReferenceLabel(s, { kind: 'nation-subject', id: 'seguridad' }), 'Seguridad y justicia · Estado de la nación');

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

  // Out of government: contextual action explains why executive adjustment is unavailable
  const opposition: GameState = {
    ...s,
    politics: { ...s.politics, playerRole: 'oposicion' },
  };
  const reason = referenceUnavailableReason(opposition, { kind: 'ministry-budget', id: 'interior/migratoria' });
  assert.ok(reason && reason.includes('Gobierno'));
});

test('las demás iniciativas de Interior aportan cifras reales y destinos exactos', () => {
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
  for (const draft of Object.values(byId)) {
    assert.ok(draft.facts && draft.facts.length >= 1);
    assert.ok(!draft.summary.includes('cierre'));
  }
});

test('noticias de Interior: lenguaje periodístico claro, fechas formateadas y referencias precisas', () => {
  const s = initial(21);
  // 1. Budget news preserves 'nueva asignación' and attaches ministry-budget reference
  const budgeted = setInteriorBudget(s, 'migratoria', 45);
  const budgetStory = budgeted.newsFeed.find(item => item.id.startsWith('hacienda-'));
  assert.ok(budgetStory);
  assert.ok(budgetStory.headline.includes('nueva asignación'));
  assert.ok(budgetStory.references?.some(ref => ref.kind === 'ministry-budget' && ref.id === 'interior/migratoria'));

  // 2. Incident and emergency news use Spanish dates (no raw ISO YYYY-MM-DD) and preserve IDs
  const withIncident = registerInteriorIncident(s, 'ES-ANDALUCIA', 'incendio', 0.85);
  const incidentStory = withIncident.newsFeed.find(item => item.id.startsWith('interior/incidente/'));
  assert.ok(incidentStory);
  assert.ok(!/\d{4}-\d{2}-\d{2}/.test(incidentStory.summary), 'incident summary should not expose raw ISO dates');
  assert.ok(!incidentStory.summary.includes('El cierre territorial'), 'incident summary should avoid internal jargon');
  assert.ok(incidentStory.references?.some(ref => ref.kind === 'ministry-budget' && ref.id === 'interior/bomberos'));

  const declared = declareEmergency(withIncident);
  const declStory = declared.newsFeed.find(item => item.id.startsWith('interior-declaracion-'));
  assert.ok(declStory);
  assert.ok(!/\d{4}-\d{2}-\d{2}/.test(declStory.summary), 'emergency declaration summary should format date in Spanish');
  assert.ok(declStory.references?.some(ref => ref.kind === 'ministry-tab' && ref.id === 'interior/legislacion'));

  const extended = extendEmergency(declared);
  assert.ok(extended.newsFeed.some(item => item.id.startsWith('interior-prorroga-')));
  const ended = endEmergency(extended);
  assert.ok(ended.newsFeed.some(item => item.id.startsWith('interior-fin-')));

  // 3. Asylum trend news uses harmonized terminology and links to Policía migratoria & Derecho de asilo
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
  assert.ok(asylumNews.headline.includes('solicitudes de asilo pendientes'));
  assert.ok(!asylumNews.summary.includes('cierres'), 'Interior trend news should not use internal "cierres" wording');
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
