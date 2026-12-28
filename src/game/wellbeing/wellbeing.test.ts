import assert from 'node:assert/strict';
import test from 'node:test';
import { loadCampaign, serializeCampaign } from '../../utils/storage';
import { isMeetingSlotOpen } from '../appointments';
import { addDays, MINUTES_PER_DAY } from '../calendar';
import { playerCharacter } from '../characters';
import { endGovernmentTerm, startGovernmentTerm } from '../constitution/transitions';
import { buyProperty, offerCategory, sellProperty } from '../estate/market';
import { acknowledgeCriticalNotice, pendingCriticalNotice } from '../interruptions';
import { applyPersonalMovements, estateTotals, type PersonalMovement } from '../personalFinances';
import { expireTemporaryRecords } from '../retention';
import { advanceFastForwardTick, advanceRealTimeMinutes, simulateSingleDayStep } from '../simulation';
import type { GameState } from '../types';
import { createInitialGameState } from '../worldData';
import { activityBenefit, schedulePersonalActivity, stopPersonalActivity } from './activities';
import type { PersonalActivitySubject } from './activityTypes';
import { applyWellbeing, emergencyCareAvailable, personalDoctor, playerWellbeing, recordCorruptConduct,
  recordPoliticalPressure, reviewPersonalWellbeing } from './model';
import { advancePersonalWellbeing } from './pressure';
import { acquisitionBenefit } from './propertyBenefits';
import { evaluateUse, remainingSaturation, simulatedMinute } from './saturation';

const start = () => createInitialGameState('playing', 42);
const profile = (state: GameState) => playerWellbeing(state)!;
const withDate = (state: GameState, date: string) => ({ ...state, currentDate: date });
const move = (state: GameState, minutes: number) => advanceRealTimeMinutes(state, minutes).nextState;
const snapshot = (value: unknown) => JSON.parse(JSON.stringify(value));

function restore(state: GameState) {
  const raw = serializeCampaign(state);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'window');
  Object.defineProperty(globalThis, 'window', { configurable: true, value: {
    localStorage: { length: 1, getItem: (key: string) => key === 'mandate_campaign_v1' ? raw : null },
  } });
  try { const saved = loadCampaign(); assert.ok(saved); return saved; }
  finally {
    if (original) Object.defineProperty(globalThis, 'window', original);
    else Reflect.deleteProperty(globalThis, 'window');
  }
}

function buy(state: GameState, category: ReturnType<typeof offerCategory>) {
  const offer = state.personalFinances!.market.offers.filter(row => offerCategory(row) === category)
    .sort((a, b) => a.priceUSD - b.priceUSD)[0];
  const id = state.constitution.playerPersonId;
  const finances = state.personalFinances!;
  const prepared = { ...state, personalFinances: { ...finances, balancesUSD: { ...finances.balancesUSD,
    [id]: Math.max(finances.balancesUSD[id], offer.priceUSD) } } };
  const purchased = buyProperty(prepared, id, offer.id);
  assert.ok(purchased.ok);
  return { state: purchased.state, offer, subject: { kind: 'propiedad', propertyId: offer.id } as const };
}

function reserve(state: GameState, subject: PersonalActivitySubject, duration: number, date = state.currentDate, slot: 'manana' | 'tarde' = 'manana') {
  const booked = schedulePersonalActivity(state, subject, date, slot, duration);
  assert.ok(booked.event, booked.reason);
  return { state: booked.state, id: booked.event.id };
}

test('migra los niveles de Presidencia a la identidad y los conserva tras abandonar y recuperar el cargo', () => {
  const initial = start();
  const legacy = { ...initial, civic: { ...initial.civic, president: { ...initial.civic.president, health: 62.5, stress: 47.6 },
    contacts: initial.civic.contacts.map(row => ({ ...row, wellbeing: undefined })) } };
  const migrated = restore(legacy);
  assert.equal(profile(migrated).health, 62.5);
  assert.equal(profile(migrated).stress, 47.6);
  assert.ok(!Object.hasOwn(migrated.civic.president, 'health'));
  assert.ok(!Object.hasOwn(migrated.civic.president, 'stress'));
  const next = startGovernmentTerm(endGovernmentTerm(migrated), migrated.constitution.playerPersonId);
  assert.deepEqual(profile(next), profile(migrated));
  assert.equal(next.civic.contacts.filter(person => !!person.wellbeing).length, 1);
  assert.deepEqual(snapshot(profile(restore(next))), snapshot(profile(next)));
});

test('una partida anterior a la Constitución conserva los niveles personales y la liquidez heredada', () => {
  const base = start();
  const previous = { ...base, constitution: undefined, personalFinances: undefined,
    civic: { ...base.civic, version: 1, president: { ...base.civic.president, health: 69, stress: 53, wealth: .32 } } };
  const migrated = restore(previous as unknown as GameState);
  assert.equal(profile(migrated).health, 69);
  assert.equal(profile(migrated).stress, 53);
  assert.equal(estateTotals(migrated, migrated.constitution.playerPersonId).cashUSD, 320_000);
});

test('las derrotas y éxitos comparten el límite diario y la ambición modula sus dos direcciones', () => {
  const base = start();
  const modified = (ambition: number): GameState => ({ ...base, civic: { ...base.civic, contacts: base.civic.contacts.map(row =>
    row.id === base.constitution.playerPersonId ? { ...row, ambition } : row) } });
  assert.ok(profile(recordPoliticalPressure(modified(95), 3)).stress > profile(recordPoliticalPressure(modified(5), 3)).stress);
  assert.ok(profile(recordPoliticalPressure(modified(95), -3)).stress < profile(recordPoliticalPressure(modified(5), -3)).stress);
  let next = base;
  for (let i = 0; i < 10; i++) next = recordPoliticalPressure(next, 7);
  assert.ok(profile(next).stress <= profile(base).stress + 10.001);
  assert.equal(next.leader, base.leader);
  assert.equal(next.civic.satisfaction, base.civic.satisfaction);
  assert.equal(next.civic.corruption, base.civic.corruption);
});

test('el hecho ejecutado reduce la integridad y el tiempo íntegro restaura gradualmente el nivel de origen', () => {
  const base = start();
  const person = playerCharacter(base)!;
  const next = recordCorruptConduct(base, 1);
  assert.equal(playerCharacter(next)!.integrity, person.integrity - 1.8);
  assert.ok(profile(next).stress > profile(base).stress);
  assert.equal(advancePersonalWellbeing(withDate(next, '2027-06-01')).civic.contacts.find(row => row.id === person.id)!.integrity, person.integrity - 1.8);
  const recovered = advancePersonalWellbeing(withDate(next, '2027-08-01'));
  assert.equal(playerCharacter(recovered)!.integrity, person.integrity - 1.45);
  assert.equal(recovered.civic.contacts.find(row => row.id === 'parlamentario-pp'), base.civic.contacts.find(row => row.id === 'parlamentario-pp'));
  assert.equal(recovered.civic.corruption, base.civic.corruption);
});

test('salud cero causa fallecimiento, noticia y final irreversible en ambos relojes y tras recargar', () => {
  const s = start();
  const dead = applyWellbeing(s, -15, 110);
  assert.equal(profile(dead).health, 0);
  assert.equal(profile(dead).stress, 100);
  assert.equal(playerCharacter(dead)?.deceased, true);
  assert.deepEqual(dead.campaignEnd, { date: s.currentDate, cause: 'agotamiento-fisico', personId: s.constitution.playerPersonId });
  assert.equal(dead.newsFeed.filter(row => row.id.startsWith('fallecimiento/')).length, 1);
  assert.equal(advanceRealTimeMinutes(dead, MINUTES_PER_DAY).nextState, dead);
  assert.equal(advanceFastForwardTick(dead, addDays(s.currentDate, 5), 'week').nextState, dead);
  assert.equal(applyWellbeing(dead, 100, 0), dead);
  assert.ok(!buyProperty(dead, s.constitution.playerPersonId, s.personalFinances!.market.offers[0].id).ok);
  const saved = restore(dead);
  assert.deepEqual(saved.campaignEnd, dead.campaignEnd);
  assert.equal(reviewPersonalWellbeing(saved), saved);
});

test('estrés cien se resuelve una vez por episodio, se guarda y puede reactivarse tras recuperarse', () => {
  const s = start();
  const strained = applyWellbeing(s, 92, 100);
  assert.ok(!strained.campaignEnd);
  assert.equal(profile(strained).crisis?.number, 1);
  assert.ok(profile(strained).health < 92);
  const alert = pendingCriticalNotice(strained)!;
  assert.match(alert.title, /Crisis grave de estrés/);
  assert.equal(move(strained, 300), strained);
  const loaded = restore(strained);
  assert.deepEqual(snapshot(profile(loaded)), snapshot(profile(strained)));
  assert.equal(pendingCriticalNotice(loaded)?.id, alert.id);
  const waiting = acknowledgeCriticalNotice(loaded, alert.id);
  assert.equal(reviewPersonalWellbeing(waiting), waiting);
  assert.equal(profile(applyWellbeing(waiting, 92, 98)).crisis?.recovered, undefined);
  const recovered = applyWellbeing(waiting, 87, 65);
  assert.equal(profile(recovered).crisis?.recovered, true);
  assert.equal(profile(applyWellbeing(recovered, 87, 100)).crisis?.number, 2);
  const fatal = applyWellbeing(s, 9, 100);
  assert.equal(fatal.campaignEnd?.cause, 'crisis-de-estres');
  assert.equal(profile(fatal).crisis?.outcome, 'fatal');
});

test('los avisos respetan la recuperación entre episodios y cualquier operador vería los datos vigentes', () => {
  const s = start();
  const moderate = applyWellbeing(s, 30, 86);
  assert.equal(moderate.civic.messages.filter(row => row.priority === 'importante').length, 2);
  const still = applyWellbeing(moderate, 31, 90);
  assert.equal(still.civic.messages.length, moderate.civic.messages.length);
  const recovered = applyWellbeing(still, 46, 72);
  const relapse = applyWellbeing(withDate(recovered, addDays(s.currentDate, 1)), 33, 85);
  assert.equal(relapse.civic.messages.length, moderate.civic.messages.length + 2);
});

test('las adquisiciones tienen un beneficio único, con personalidad y rendimiento decreciente al alternar bienes', () => {
  const s = start();
  const first = buy(s, 'inmuebles');
  const gross = estateTotals(s, s.constitution.playerPersonId).grossUSD;
  const quoted = acquisitionBenefit(s, first.offer, gross)!;
  assert.equal(quoted.available, 1);
  assert.equal(profile(s).health, 86);
  assert.ok(Math.abs(profile(first.state).health - profile(s).health - quoted.health) < .001);
  assert.ok(Math.abs(profile(first.state).stress - profile(s).stress + quoted.stress) < .001);
  assert.ok(!buyProperty(first.state, s.constitution.playerPersonId, first.offer.id).ok);
  const next = buy(first.state, 'automoviles');
  const repeated = acquisitionBenefit(first.state, next.offer, gross)!;
  assert.ok(Math.abs(repeated.available - .45) < .00001);
  assert.ok(profile(next.state).homeComfort - profile(first.state).homeComfort < profile(first.state).homeComfort);
  const sold = sellProperty(next.state, s.constitution.playerPersonId, next.offer.id);
  assert.ok(sold.ok);
  assert.equal(profile(sold.state).health, profile(next.state).health);
  assert.equal(profile(sold.state).stress, profile(next.state).stress);
  assert.deepEqual(profile(sold.state).saturations, profile(next.state).saturations);
  const greedy = applyWellbeing(s, 86, 24, { greed: 95 });
  assert.ok(acquisitionBenefit(greedy, first.offer, gross)!.health > quoted.health);
  const other = s.civic.contacts.find(row => row.id !== s.constitution.playerPersonId)!;
  assert.ok(!buyProperty(next.state, other.id, next.state.personalFinances!.market.offers[0].id).ok);
  assert.deepEqual(snapshot(profile(restore(sold.state))), snapshot(profile(sold.state)));
});

test('la saturación es pura, independiente y recuperable, con el mismo total al fraccionar un intervalo', () => {
  const first = evaluateUse({}, 'ocio', 0, 360, 1);
  const partial = evaluateUse({}, 'ocio', 0, 180, .5);
  const adjacent = evaluateUse({ ocio: partial.next }, 'ocio', 180, 360, .5);
  assert.ok(Math.abs(first.benefit - partial.benefit - adjacent.benefit) < 1e-10);
  const saved = { ocio: first.next };
  assert.equal(evaluateUse(saved, 'atencion', 360, 480, 1).available, 1);
  assert.ok(Math.abs(remainingSaturation(saved, 'ocio', 360 + 3 * MINUTES_PER_DAY) - .28) < 1e-10);
  assert.equal(remainingSaturation(saved, 'ocio', 360 + 25 * MINUTES_PER_DAY), 0);
  assert.deepEqual(saved, { ocio: { minute: 360, load: .56 } });
});

test('reservar o cancelar no concede beneficios y el reloj liquida una sola vez el tiempo efectivo', () => {
  const owner = buy(start(), 'automoviles');
  const booked = reserve(owner.state, owner.subject, 120);
  assert.deepEqual(profile(booked.state), profile(owner.state));
  assert.ok(!isMeetingSlotOpen(booked.state, owner.state.currentDate, 'manana'));
  const overlapping = schedulePersonalActivity(booked.state, owner.subject, owner.state.currentDate, 'manana', 240);
  assert.match(overlapping.reason!, /solapa/);
  const cancelled = stopPersonalActivity(booked.state, booked.id);
  assert.deepEqual(profile(cancelled), profile(owner.state));
  const active = move(booked.state, 110);
  assert.equal(active.agenda.find(row => row.id === booked.id)?.status, 'active');
  const restored = restore(active);
  const stop = stopPersonalActivity(restored, booked.id);
  const result = stop.agenda.find(row => row.id === booked.id)!.personalActivity!.result!;
  assert.equal(result.minutes, 50);
  assert.ok(result.stress > 0);
  assert.ok(result.stress < activityBenefit(owner.state, owner.subject, 540, 120)!.stress);
  assert.equal(stopPersonalActivity(stop, booked.id), stop);
  const completed = move(restored, 70);
  assert.equal(completed.agenda.find(row => row.id === booked.id)?.personalActivity?.result?.minutes, 120);
  assert.ok(profile(move(completed, 40)).stress === profile(completed).stress);
});

test('una obligación interrumpe una estancia y una venta respeta el tiempo dedicado u opera sin beneficio', () => {
  const home = buy(start(), 'inmuebles');
  const reserved = reserve(home.state, home.subject, 2880);
  const blockedS: GameState = { ...reserved.state, agenda: [...reserved.state.agenda, { id: 'compromiso-comun', title: 'Compromiso urgente',
    kind: 'evento', date: addDays(home.state.currentDate, 1), status: 'pending', pauseOnReach: true }] };
  const stop = simulateSingleDayStep(blockedS, 480);
  assert.ok(stop.hitBlockingEvent);
  assert.ok(stop.nextState.dueEventsToday.some(row => row.id === 'compromiso-comun'));
  assert.equal(stop.nextState.agenda.find(row => row.id === reserved.id)?.personalActivity?.result?.minutes, 900);
  const active = move(reserved.state, 90);
  const sold = sellProperty(active, home.state.constitution.playerPersonId, home.offer.id);
  assert.ok(sold.ok);
  assert.equal(sold.state.agenda.find(row => row.id === reserved.id)?.personalActivity?.result?.minutes, 30);
  assert.equal(profile(sold.state).homeComfort, 0);
  assert.match(schedulePersonalActivity(sold.state, home.subject, addDays(home.state.currentDate, 1), 'manana', 360).reason!, /disponible/);
});

test('la cita usa al médico del cargo, el tiempo ocupado, una sola familia y eficacia de urgencia', () => {
  const s = start();
  const doctor = personalDoctor(s)!;
  const subject = { kind: 'tratamiento', doctorId: doctor.id } as const;
  const history = { atencion: { load: .99, minute: simulatedMinute(s.currentDate, s.minutesOfDay) } };
  const saturated = applyWellbeing(s, 64, 74, { saturations: history });
  const before = activityBenefit(saturated, subject, 540, 120)!;
  const urgent = applyWellbeing(saturated, 80, 100);
  assert.ok(emergencyCareAvailable(urgent));
  const quote = activityBenefit(urgent, subject, 540, 120)!;
  assert.ok(quote.emergency && quote.health > before.health * 4);
  const shown = acknowledgeCriticalNotice(urgent, pendingCriticalNotice(urgent)!.id);
  const booked = reserve(shown, subject, 120);
  const cancellation = stopPersonalActivity(booked.state, booked.id);
  assert.ok(emergencyCareAvailable(cancellation));
  const done = move(booked.state, 181);
  assert.equal(profile(done).crisis?.emergencyUsed, true);
  assert.ok(profile(done).health > profile(urgent).health);
  assert.deepEqual(Object.keys(profile(done).saturations), ['atencion']);
  const alternative = activityBenefit(done, { kind: 'consulta-estres', doctorId: doctor.id }, 960, 120)!;
  assert.ok(alternative.available < .1 && !alternative.emergency);
  assert.match(schedulePersonalActivity(done, { ...subject, doctorId: 'desconocido' }, s.currentDate, 'tarde', 120).reason!, /disponible/);
  const examination = reserve(done, { kind: 'reconocimiento', doctorId: doctor.id }, 60, done.currentDate, 'tarde');
  assert.ok(move(examination.state, 420).civic.messages.some(row => row.id === examination.id && row.title === 'Resultado del reconocimiento'));
});

test('ambos relojes y una recarga concuerdan al cerrar una actividad de dos días', () => {
  const owner = buy(start(), 'inmuebles');
  const booked = reserve(owner.state, owner.subject, 2880);
  const target = addDays(owner.state.currentDate, 3);
  const active = restore(move(booked.state, 65));
  const walk = (next: (s: GameState) => GameState) => {
    let s = active;
    while (s.currentDate < target) {
      const current = next(s);
      assert.ok(current.currentDate > s.currentDate);
      s = current;
    }
    return s;
  };
  const fast = walk(s => advanceFastForwardTick(s, target, 'week').nextState);
  const normal = walk(s => move(s, MINUTES_PER_DAY - s.minutesOfDay + 480));
  assert.deepEqual(profile(normal), profile(fast));
  assert.deepEqual(normal.agenda.find(row => row.id === booked.id), fast.agenda.find(row => row.id === booked.id));
  assert.equal(normal.agenda.find(row => row.id === booked.id)?.personalActivity?.result?.minutes, 2880);
});

test('se conservan 30 movimientos reales, ordenados y vigentes, con saldo y propiedad independientes', () => {
  const owned = buy(start(), 'inmuebles');
  const s = owned.state;
  const personId = s.constitution.playerPersonId;
  const before = estateTotals(s, personId);
  const entries: PersonalMovement[] = Array.from({ length: 36 }, (_, index) => ({
    id: 'simulado-' + index, ref: owned.offer.id, personId, kind: 'sueldo', date: s.currentDate, amountUSD: 1,
  }));
  const obsolete: PersonalMovement = { ...entries[0], id: 'caducado', date: '2024-12-01', amountUSD: 50 };
  const next = applyPersonalMovements(s, [obsolete, ...entries]);
  assert.equal(estateTotals(next, personId).cashUSD, before.cashUSD + 86);
  assert.deepEqual(next.personalFinances!.playerMovements, entries.slice(-30));
  const imported = { ...next, personalFinances: { ...next.personalFinances!, playerMovements: [...entries, obsolete] } };
  for (const restored of [restore(imported), expireTemporaryRecords(imported)]) {
    assert.deepEqual(restored.personalFinances!.playerMovements, entries.slice(-30));
    assert.deepEqual(estateTotals(restored, personId), estateTotals(next, personId));
    assert.deepEqual(snapshot(restored.personalFinances!.properties), snapshot(s.personalFinances!.properties));
  }
});
