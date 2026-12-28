import assert from 'node:assert/strict';
import test from 'node:test';
import { addDays } from './calendar';
import { presentEconomicText } from './concepts';
import { addNews, nationalNews, newsHeadline, newsLead } from './news';
import { applyIncident, type Incident } from './exchange/events';
import { proposePolicy } from './exchange/policy';
import { registerJudicialLead, discloseJudicialCase } from './justice/cases/model';
import { proposeBill } from './legislation';
import { deserializeCampaign, serializeCampaign } from '../utils/storage';
import { newsReferenceDestination } from './navigation';
import {
  buildNewsTickerSegment,
  articleContinuity,
  articleHasUnavailableContext,
  articleImpacts,
  articleReferences,
  composeNewsEdition,
  computeNewsTickerDurationSeconds,
  countNewsByScope,
  filterNewsByScope,
  formatEditionDate,
  formatNewsTickerDate,
  NEWS_TICKER_LIMIT,
  relatedArticleReferences,
  resolveNewsProtagonist,
  selectNewsTickerItems,
  semanticEffectTone,
} from './newsEditorial';
import type { GameState, SimulatedNewsEvent } from './types';
import { createInitialGameState } from './worldData';

const start = (seed = 42): GameState => createInitialGameState('playing', seed);

function makeEvent(
  state: GameState,
  overrides: Partial<SimulatedNewsEvent> & Pick<SimulatedNewsEvent, 'id' | 'headline'>,
): SimulatedNewsEvent {
  return {
    ...nationalNews(state, {
      id: overrides.id,
      category: overrides.category ?? 'politica',
      headline: overrides.headline,
      summary: overrides.summary ?? 'Resumen de comprobación del despacho.',
      references: overrides.references,
      priority: overrides.priority,
      certainty: overrides.certainty,
    }),
    ...overrides,
  };
}

test('economic presentation keeps the figures and periods of stored communications', () => {
  const summary = 'El PIB real descendió un 1,37 % en tres meses simulados.';
  const event = makeEvent(start(), { id: 'legacy-output', headline: 'Cae la producción', summary, category: 'economia' });
  assert.equal(newsLead(event), 'La producción descendió un 1,37 % en tres meses, descontando el efecto de los precios.');
  assert.equal(event.summary, summary);
  assert.equal(presentEconomicText('Variación del PIB real de los últimos tres meses −2,7 % anualizada.'),
    'El cambio de la producción en tres meses equivale a una tasa anual del −2,7 %, descontado el efecto de los precios.');
  assert.equal(presentEconomicText('Hasta el 0,7 % del PIB nominal al mes.'),
    'Hasta el 0,7 % del PIB anual de referencia cada mes.');
  assert.equal(presentEconomicText('El límite mensual queda en el 0.8 % del PIB nominal. Cada disposición depende de la oferta.'),
    'El límite mensual es del 0,8 % del PIB anual de referencia. El importe de cada préstamo depende del crédito disponible.');
});

test('editorial composition renders every visible event exactly once with no duplicates or loss', () => {
  const state = start();
  const events: SimulatedNewsEvent[] = [
    makeEvent(state, { id: 'ev-1', date: '2027-01-10', time: '12:00', headline: 'Despacho más reciente' }),
    makeEvent(state, { id: 'ev-2', date: '2027-01-10', time: '10:00', scope: 'mundial', nationId: '250', nationName: 'Francia', headline: 'Cumbre comercial europea' }),
    makeEvent(state, { id: 'ev-3', date: '2027-01-09', time: '18:30', priority: 'alta', headline: 'Noticia de prioridad alta' }),
    makeEvent(state, { id: 'ev-4', date: '2027-01-09', time: '15:00', headline: 'Despacho cuarta posición' }),
    makeEvent(state, { id: 'ev-5', date: '2027-01-08', time: '09:15', scope: 'mundial', nationId: '276', nationName: 'Alemania', headline: 'Teletipo internacional' }),
  ];

  const all = composeNewsEdition(events, 'todas');
  assert.equal(all.total, 5);
  assert.equal(all.lead?.id, 'ev-3', 'la primera noticia con priority === alta encabeza la edición');
  assert.deepEqual(
    all.secondary.map(item => item.id),
    ['ev-1', 'ev-2'],
    'las noticias secundarias conservan el orden cronológico real sin duplicar la destacada',
  );
  assert.deepEqual(
    all.dispatches.map(item => item.id),
    ['ev-4', 'ev-5'],
    'los teletipos muestran el resto de acontecimientos en orden cronológico',
  );

  const renderedIds = [
    ...(all.lead ? [all.lead.id] : []),
    ...all.secondary.map(item => item.id),
    ...all.dispatches.map(item => item.id),
  ];
  assert.equal(new Set(renderedIds).size, events.length);
  assert.equal(renderedIds.length, events.length);
});

test('editorial composition adapts cleanly to 0, 1, 2, and 3 events without inventing filler', () => {
  const state = start();
  const one = [makeEvent(state, { id: 'solo', headline: 'Única noticia' })];
  const two = [
    ...one,
    makeEvent(state, { id: 'segunda', headline: 'Segunda noticia' }),
  ];
  const three = [
    ...two,
    makeEvent(state, { id: 'tercera', headline: 'Tercera noticia' }),
  ];

  const empty = composeNewsEdition([], 'todas');
  assert.equal(empty.lead, undefined);
  assert.equal(empty.secondary.length, 0);
  assert.equal(empty.dispatches.length, 0);
  assert.equal(empty.total, 0);

  const ed1 = composeNewsEdition(one, 'todas');
  assert.equal(ed1.lead?.id, 'solo');
  assert.equal(ed1.secondary.length, 0);
  assert.equal(ed1.dispatches.length, 0);

  const ed2 = composeNewsEdition(two, 'todas');
  assert.equal(ed2.lead?.id, 'solo');
  assert.deepEqual(ed2.secondary.map(e => e.id), ['segunda']);
  assert.equal(ed2.dispatches.length, 0);

  const ed3 = composeNewsEdition(three, 'todas');
  assert.equal(ed3.lead?.id, 'solo');
  assert.deepEqual(ed3.secondary.map(e => e.id), ['segunda', 'tercera']);
  assert.equal(ed3.dispatches.length, 0);
});

test('scope filters (Todas, Nacional, Internacional) apply across all blocks and counts match', () => {
  const state = start();
  const events: SimulatedNewsEvent[] = [
    makeEvent(state, { id: 'nat-1', scope: 'nacional', headline: 'Nacional 1' }),
    makeEvent(state, { id: 'int-1', scope: 'mundial', nationId: '250', nationName: 'Francia', headline: 'Internacional 1', priority: 'alta' }),
    makeEvent(state, { id: 'nat-2', scope: 'nacional', headline: 'Nacional 2' }),
    makeEvent(state, { id: 'nat-3', scope: 'nacional', headline: 'Nacional 3' }),
    makeEvent(state, { id: 'nat-4', scope: 'nacional', headline: 'Nacional 4' }),
  ];

  assert.deepEqual(countNewsByScope(events), { todas: 5, nacional: 4, mundial: 1 });
  assert.equal(filterNewsByScope(events, 'nacional').length, 4);
  assert.equal(filterNewsByScope(events, 'mundial').length, 1);

  const national = composeNewsEdition(events, 'nacional');
  assert.equal(national.lead?.id, 'nat-1');
  assert.deepEqual(national.secondary.map(e => e.id), ['nat-2', 'nat-3']);
  assert.deepEqual(national.dispatches.map(e => e.id), ['nat-4']);

  const international = composeNewsEdition(events, 'mundial');
  assert.equal(international.lead?.id, 'int-1');
  assert.equal(international.secondary.length, 0);
  assert.equal(international.dispatches.length, 0);
});

test('resolveNewsProtagonist identifies real personal protagonists, preserves historical identities, and avoids arbitrary portraits', () => {
  const state = start();
  const spokesperson = state.civic.contacts.find(c => c.kind === 'social')!;
  const retiredPerson = { ...spokesperson, retiredOn: addDays(state.currentDate, 5) };
  const stateWithRetired: GameState = {
    ...state,
    civic: {
      ...state.civic,
      contacts: state.civic.contacts.map(c => (c.id === spokesperson.id ? retiredPerson : c)),
    },
  };

  // Explicit person ref named in headline/summary -> resolved
  const personalStory = makeEvent(state, {
    id: 'person-story',
    headline: `${spokesperson.name} interviene en el debate público`,
    summary: `${spokesperson.name} reclama atención para el empleo.`,
    references: [{ kind: 'person', id: spokesperson.id }, { kind: 'issue', id: 'empleo' }],
  });
  assert.equal(resolveNewsProtagonist(state, personalStory)?.id, spokesperson.id);
  // Preserves historical identity even after retirement
  assert.equal(resolveNewsProtagonist(stateWithRetired, personalStory)?.id, spokesperson.id);

  // News with only nation/organization refs MUST NOT invent a protagonist portrait
  const institutionalStory = makeEvent(state, {
    id: 'inst-story',
    headline: 'El Gobierno presenta una propuesta fiscal',
    summary: 'La medida se debatirá la próxima semana en el Congreso.',
    references: [{ kind: 'organization', id: 'empresas' }, { kind: 'ministry', id: 'hacienda' }],
  });
  assert.equal(resolveNewsProtagonist(state, institutionalStory), undefined);

  // Person ref mentioned ONLY in boilerplate foreign-executive directory note is NOT protagonist
  const foreignLeader = state.civic.contacts.find(c => c.nationId && c.nationId !== state.playerNationId)!;
  const foreignNation = state.nations[foreignLeader.nationId!];
  const worldBoilerplate = makeEvent(state, {
    id: 'world-boilerplate',
    scope: 'mundial',
    category: 'diplomacia',
    nationId: foreignNation.id,
    nationName: foreignNation.name,
    headline: `${foreignNation.name} amplía su cooperación comercial`,
    summary: `Una delegación acuerda nuevos intercambios. La ficha de ${foreignNation.name} identifica a ${foreignLeader.name} como interlocutor ejecutivo.`,
    references: [{ kind: 'nation', id: foreignNation.id }, { kind: 'person', id: foreignLeader.id }],
  });
  assert.equal(resolveNewsProtagonist(state, worldBoilerplate), undefined);

  // If the foreign leader is genuinely named in the headline, they ARE resolved as protagonist
  const worldPersonal = makeEvent(state, {
    id: 'world-personal',
    scope: 'mundial',
    category: 'diplomacia',
    nationId: foreignNation.id,
    nationName: foreignNation.name,
    headline: `${foreignLeader.name} convoca una cumbre bilateral`,
    summary: `El mandatario de ${foreignNation.name} impulsa el diálogo regional.`,
    references: [{ kind: 'nation', id: foreignNation.id }, { kind: 'person', id: foreignLeader.id }],
  });
  assert.equal(resolveNewsProtagonist(state, worldPersonal)?.id, foreignLeader.id);
});

test('D-205 semanticEffectTone assigns opposite polarity to concern vs satisfaction and preserves sign for popularity and organizations', () => {
  // Concern up is unfavorable, concern down is favorable
  assert.equal(semanticEffectTone('attention', 1.4), 'unfavorable');
  assert.equal(semanticEffectTone('attention', -0.9), 'favorable');
  assert.equal(semanticEffectTone('attention', 0), 'neutral');

  // Satisfaction up is favorable, down is unfavorable
  assert.equal(semanticEffectTone('satisfaction', 0.8), 'favorable');
  assert.equal(semanticEffectTone('satisfaction', -1.2), 'unfavorable');
  assert.equal(semanticEffectTone('satisfaction', 0), 'neutral');

  // Popularity and organization reactions keep their real sign
  assert.equal(semanticEffectTone('popularity', 0.3), 'favorable');
  assert.equal(semanticEffectTone('popularity', -0.5), 'unfavorable');
  assert.equal(semanticEffectTone('popularity', 0), 'neutral');
  assert.equal(semanticEffectTone('organization', 2), 'favorable');
  assert.equal(semanticEffectTone('organization', -1.5), 'unfavorable');
});

test('contextual news reference destinations resolve exact targets and ignore invalid entities', () => {
  const state = start();
  const person = state.civic.contacts[0];
  const party = state.politics.parties[0];
  const regionId = Object.keys(state.territorialEconomy!.regions)[0];
  const companyId = Object.keys(state.enterprises!.companies)[0];

  assert.deepEqual(newsReferenceDestination(state, { kind: 'nation', id: '724' }), {
    window: { menu: 'internacional', id: 'paises' },
    focusId: '724',
  });
  assert.deepEqual(newsReferenceDestination(state, { kind: 'person', id: person.id }), {
    contactId: person.id,
  });
  assert.deepEqual(newsReferenceDestination(state, { kind: 'issue', id: 'empleo' }), {
    window: { menu: 'sociedad', id: 'opinion-publica' },
    focusId: 'empleo',
  });
  assert.deepEqual(newsReferenceDestination(state, { kind: 'party', id: party.id }), {
    window: { menu: 'estado', id: 'partidos' },
    focusId: party.id,
  });
  assert.deepEqual(newsReferenceDestination(state, { kind: 'organization', id: 'trabajo' }), {
    window: { menu: 'sociedad', id: 'sindicatos' },
    focusId: 'trabajo',
  });
  assert.deepEqual(newsReferenceDestination(state, { kind: 'region', id: regionId }), {
    window: { menu: 'territorio', id: 'regiones' },
    focusId: regionId,
  });
  assert.deepEqual(newsReferenceDestination(state, { kind: 'company', id: companyId }), {
    window: { menu: 'sociedad', id: 'empresas' },
    focusId: companyId,
  });
  assert.deepEqual(newsReferenceDestination(state, { kind: 'constitutional-article', id: 'mandato-gobernante' }), {
    window: { menu: 'estado', id: 'constitucion' },
    focusId: 'mandato-gobernante',
  });

  // Non-existent destinations must return undefined (rendered as plain text)
  assert.equal(newsReferenceDestination(state, { kind: 'person', id: 'no-existe' }), undefined);
  assert.equal(newsReferenceDestination(state, { kind: 'project', id: 'obra-inexistente' }), undefined);
  assert.equal(newsReferenceDestination(state, { kind: 'judicial-case', id: 'caso-inexistente' }), undefined);
});

test('relatedArticleReferences excludes already-embedded inline links, primary nation, and invalid refs', () => {
  const state = start();
  const party = state.politics.parties[0];
  const event = makeEvent(state, {
    id: 'refs-test',
    headline: `Debate abierto en torno a ${party.name}`,
    summary: 'Las medidas alcanzan al empleo.',
    references: [
      { kind: 'nation', id: '724' },
      { kind: 'party', id: party.id },
      { kind: 'organization', id: 'empresas' },
      { kind: 'person', id: 'inexistente' },
    ],
    issueChanges: [{ issue: 'empleo', attention: 1.2, satisfaction: -0.4 }],
  });

  const related = relatedArticleReferences(state, event);
  assert.deepEqual(related, [{ kind: 'organization', id: 'empresas' }]);
});

test('formatEditionDate formats ISO campaign dates cleanly in Spanish editorial format', () => {
  assert.equal(formatEditionDate('2027-01-15'), '15 de enero de 2027');
  assert.equal(formatEditionDate('2027-01-01'), '1 de enero de 2027');
});

test('formatNewsTickerDate formats ISO campaign dates as DD/mmm for the breaking-news ticker', () => {
  assert.equal(formatNewsTickerDate('2027-03-02'), '02/mar');
  assert.equal(formatNewsTickerDate('2027-01-15'), '15/ene');
  assert.equal(formatNewsTickerDate('2026-12-09'), '09/dic');
  assert.equal(formatNewsTickerDate('2027-08-31'), '31/ago');
  assert.equal(formatNewsTickerDate('sin-fecha'), 'sin-fecha');
});

test('selectNewsTickerItems preserves real chronological order, 5-item cap, and never invents filler', () => {
  const state = start();
  assert.deepEqual(selectNewsTickerItems([]), []);
  assert.equal(NEWS_TICKER_LIMIT, 5);

  const feed: SimulatedNewsEvent[] = Array.from({ length: 7 }, (_, i) =>
    makeEvent(state, {
      id: `feed-${i + 1}`,
      date: '2027-01-10',
      time: `${String(18 - i).padStart(2, '0')}:00`,
      headline: `Despacho real ${i + 1}`,
    }),
  );

  const selected = selectNewsTickerItems(feed);
  assert.deepEqual(
    selected.map(item => item.id),
    ['feed-1', 'feed-2', 'feed-3', 'feed-4', 'feed-5'],
  );

  const incoming = makeEvent(state, {
    id: 'feed-newest',
    date: '2027-01-10',
    time: '19:30',
    headline: 'Última noticia recién publicada',
    certainty: 'rumor',
  });
  const updated = selectNewsTickerItems([incoming, ...feed]);
  assert.equal(updated[0].id, 'feed-newest');
  assert.equal(updated[0].certainty, 'rumor');
  assert.equal(updated.length, 5);
});

test('buildNewsTickerSegment and computeNewsTickerDurationSeconds repeat only real IDs and scale pace with content length', () => {
  const state = start();
  assert.deepEqual(buildNewsTickerSegment([]), []);

  const single = [makeEvent(state, { id: 'only-one', headline: 'Titular breve' })];
  const singleSegment = buildNewsTickerSegment(single);
  assert.ok(singleSegment.length >= 2, 'pocas noticias repiten visualmente para evitar huecos en 1920px');
  assert.ok(singleSegment.every(item => item.id === 'only-one'), 'toda repetición conserva el mismo identificador real');

  const shortFeed = Array.from({ length: 5 }, (_, i) =>
    makeEvent(state, { id: `short-${i}`, headline: `Nota ${i + 1}` }),
  );
  const longFeed = Array.from({ length: 5 }, (_, i) =>
    makeEvent(state, {
      id: `long-${i}`,
      headline: `Acontecimiento institucional de largo recorrido número ${i + 1} con consecuencias económicas y territoriales`,
      certainty: i === 0 ? 'rumor' : undefined,
    }),
  );

  const shortDuration = computeNewsTickerDurationSeconds(buildNewsTickerSegment(shortFeed));
  const longDuration = computeNewsTickerDurationSeconds(buildNewsTickerSegment(longFeed));
  assert.ok(shortDuration >= 20);
  assert.ok(longDuration > shortDuration, 'una secuencia más larga dura más segundos para mantener una velocidad cómoda');
});

test('la portada, el carrusel y la lectura conservan el registro original y sus cifras públicas al guardar', () => {
  const state = start();
  const legacy = makeEvent(state, { id: 'legacy', headline: 'Un despacho anterior', summary: 'Su texto histórico.', historical: true });
  const refreshed = makeEvent(state, { id: 'reading', headline: 'Clave original del despacho',
    impacts: ['Inflación +0,2 pp', 'Impulso sobre la actividad +0,1 pp', 'Prestigio +1,0'],
    editorial: { headline: 'Los pedidos suben en el principal mercado', lead: 'La demanda exterior se recupera.',
      facts: [{ label: 'Pedidos', value: '1.500', source: 'Recuento mensual del despacho.' }] },
  });
  const stored = deserializeCampaign(serializeCampaign(addNews(state, [legacy, refreshed])));
  assert.deepEqual(stored.newsFeed.find(item => item.id === legacy.id), JSON.parse(JSON.stringify(legacy)));
  const published = stored.newsFeed.find(item => item.id === refreshed.id)!;
  assert.equal(published.headline, refreshed.headline);
  assert.equal(newsHeadline(published), refreshed.editorial!.headline);
  assert.equal(newsLead(published), refreshed.editorial!.lead);
  assert.deepEqual(published.editorial?.facts, refreshed.editorial?.facts);
  assert.deepEqual(articleImpacts(published), ['Inflación +0,2 pp', 'Prestigio +1,0 puntos']);
  assert.deepEqual(articleImpacts({ ...published, certainty: 'rumor' }), []);
});

test('el texto del debate activa su expediente y avisa si el expediente histórico ya no se conserva', () => {
  const startState = start();
  const state = proposeBill({ ...startState, civic: { ...startState.civic, attention: { ...startState.civic.attention, fiscalidad: 70 } } }, 'sociedades', 23);
  const bill = state.civic.bills[0];
  const article = state.newsFeed.find(row => row.id === 'news-propuesta-' + bill.id)!;
  assert.ok(article);
  const reference = articleReferences(state, article).find(row => row.kind === 'legislative-file')!;
  assert.deepEqual(newsReferenceDestination(state, reference), { legislativeFile: {
    kind: 'bill', lawId: 'sociedades', billId: bill.id, archived: false,
  } });
  const old = { ...article, editorial: undefined };
  assert.ok(articleReferences(state, old).some(item => item.kind === 'legislative-file' && item.id === bill.id));
  const gone = { ...state, civic: { ...state.civic, history: [], bills: [] } };
  assert.ok(articleHasUnavailableContext(gone, old));
  assert.ok(!articleReferences(gone, old).some(item => item.kind === 'law'));
});

test('los antecedentes son del mismo expediente o proyecto y quedan limitados a publicaciones ya disponibles', () => {
  const state = { ...start(), currentDate: '2027-04-04' };
  const project = (id: string) => [{ kind: 'project' as const, id }];
  const approved = makeEvent(state, { id: 'previous', date: '2027-04-01', headline: 'Aprobación', references: project('obra-1') });
  const unrelated = makeEvent(state, { id: 'unrelated', date: '2027-04-02', headline: 'Otra obra', references: project('obra-2') });
  const current = makeEvent(state, { id: 'present', date: '2027-04-03', headline: 'Primer avance', references: project('obra-1') });
  const reaction = makeEvent(state, { id: 'reaction', headline: 'Primera reacción', relatedNewsId: current.id });
  const future = makeEvent(state, { id: 'future', date: '2027-04-05', headline: 'Apertura', relatedNewsId: current.id });
  const published = { ...state, newsFeed: [future, reaction, current, unrelated, approved] };
  const continuity = articleContinuity(published, current);
  assert.deepEqual(continuity.antecedents.map(row => row.id), [approved.id]);
  assert.deepEqual(continuity.followUps.map(row => row.id), [reaction.id]);
});

test('una causa conocida por Presidencia no se convierte en referencia pública antes de su revelación', () => {
  const initial = start();
  const personId = initial.constitution.playerPersonId;
  const state = registerJudicialLead(initial, { id: 'cronica-reserva', personId, regionId: 'ES-ANDALUCIA',
    category: 'patrimonio', source: 'denuncia', occurred: false, trace: .9, severity: .48,
    reason: 'Una denuncia documenta una posible irregularidad.', reportedPeriod: { from: '2026-12', approximate: true },
  });
  const row = state.judicialCases?.[0];
  assert.ok(row);
  const reference = { kind: 'judicial-case' as const, id: row.id };
  assert.ok(newsReferenceDestination(state, reference), 'el propio interesado puede consultar su expediente');
  const historical = makeEvent(state, { id: 'historical-test', headline: 'Mención anterior a la revelación',
    references: [reference, { kind: 'person', id: personId }] });
  assert.ok(!articleReferences(state, historical).some(ref => ref.kind === 'judicial-case' || ref.kind === 'person'));
  const published = discloseJudicialCase({ ...state, currentDate: addDays(state.currentDate, 5) }, row, undefined);
  const news = published.newsFeed.find(event => event.id === `noticia-${row.id}-apertura`)!;
  assert.ok(news.revelation?.period?.approximate);
  assert.equal(news.revelation?.date, published.currentDate);
  assert.ok(articleReferences(published, news).some(item => item.kind === 'judicial-case'));
  assert.equal(resolveNewsProtagonist(published, news)?.id, personId);
  assert.equal(resolveNewsProtagonist(published, { ...news, certainty: 'rumor' }), undefined);
  assert.ok(!articleReferences(published, historical).some(ref => ref.kind === 'judicial-case'));
});

test('los sucesos exteriores y el expediente de comercio conservan sus hechos e identidades distintos', () => {
  const state = start(52);
  const external: Incident[] = ['comprador', 'expansion', 'congreso', 'interrupcion', 'crisis', 'avance',
    'energia', 'recursos', 'demanda', 'inversion', 'destino', 'restriccion'];
  for (const kind of external) {
    const result = applyIncident(state, kind, '250');
    assert.ok(result, kind);
    assert.equal(result.news.nationId, '250');
    assert.equal(result.news.scope, 'mundial');
    assert.equal(resolveNewsProtagonist(result.state, result.news), undefined);
    assert.match(newsHeadline(result.news), /Francia/u);
    assert.ok(!articleReferences(result.state, result.news).some(ref => ref.kind === 'region'), 'sin detalle territorial inventado');
  }
  const policy = proposePolicy(state, { kind: 'comercial', product: '*', partner: '840' });
  const agreement = policy.exchange!.agreements.find(deal => deal.kind === 'comercial' && deal.partner === '840')!;
  const story = policy.newsFeed.find(event => event.id === agreement.id)!;
  assert.ok(story);
  const ref = story.editorial?.context?.find(item => item.kind === 'trade-agreement')!;
  assert.deepEqual(newsReferenceDestination(policy, ref), {
    window: { menu: 'internacional', id: 'paises' }, focusId: `840/${agreement.id}`,
  });
  assert.equal(newsReferenceDestination(state, ref), undefined);
});

