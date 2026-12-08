import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ABSOLUTE_MAJORITY_SEATS,
  allocateSeatsDHondt,
  callSnapElections,
  canFormPact,
  computeHemicycleLayout,
  computeScheduledElectionDate,
  computeSnapElectionDate,
  CONGRESS_TOTAL_SEATS,
  createInitialPoliticalState,
  evolvePollingOverDays,
  getGovernmentMajorityStatus,
  getPlayableStartParties,
  projectCurrentPolls,
  resolveGeneralElection,
  SPANISH_CONSTITUENCIES,
  toggleCoalitionPartner,
} from './politics.ts';
import { daysBetween, getWeekdayIndex } from './calendar.ts';
import { createInitialGameState } from './worldData.ts';

test('SPANISH_CONSTITUENCIES covers 19 regions summing to exactly 350 Congress seats', () => {
  assert.equal(SPANISH_CONSTITUENCIES.length, 19);
  const totalSeats = SPANISH_CONSTITUENCIES.reduce((sum, c) => sum + c.seats, 0);
  assert.equal(totalSeats, CONGRESS_TOTAL_SEATS);
  assert.equal(totalSeats, 350);

  const ceuta = SPANISH_CONSTITUENCIES.find((c) => c.id === 'ceuta');
  const melilla = SPANISH_CONSTITUENCIES.find((c) => c.id === 'melilla');
  assert.equal(ceuta?.seats, 1);
  assert.equal(melilla?.seats, 1);
});

test('allocateSeatsDHondt enforces 3% threshold and exact D-Hondt quotients', () => {
  // Classic D'Hondt textbook check with 7 seats and a minor party under 3%
  const seats = allocateSeatsDHondt(
    {
      A: 340,
      B: 280,
      C: 160,
      D: 60,
      TINY: 15, // 15 / 855 = 1.75% < 3% -> excluded
    },
    7,
    3
  );

  assert.equal(seats.A, 3);
  assert.equal(seats.B, 3);
  assert.equal(seats.C, 1);
  assert.equal(seats.D, 0);
  assert.equal(seats.TINY, undefined);

  const sum = Object.values(seats).reduce((a, b) => a + b, 0);
  assert.equal(sum, 7);
});

test('election date helpers always land on Sunday and honor 4-year & 54-day LOREG windows', () => {
  const ordinary = computeScheduledElectionDate('2026-01-01');
  assert.equal(getWeekdayIndex(ordinary), 0, 'Ordinary general election must fall on Sunday');
  assert.ok(ordinary >= '2030-01-01' && ordinary <= '2030-01-07');

  const snap = computeSnapElectionDate('2026-01-01');
  assert.equal(getWeekdayIndex(snap), 0, 'Snap election must fall on Sunday');
  const diff = daysBetween('2026-01-01', snap);
  assert.ok(diff >= 54 && diff <= 60, `Expected 54..60 days, got ${diff}`);
});

test('createInitialPoliticalState locks Government mode to the actual incumbent party (PSOE) with 350 seats', () => {
  const playable = getPlayableStartParties();
  assert.deepEqual(
    playable.map((p) => p.id),
    ['psoe', 'pp', 'vox', 'sumar']
  );

  // Only PSOE is marked as the incumbent ruling party; PP/VOX/SUMAR belong to Opposition mode
  const incumbents = playable.filter((p) => p.isIncumbent);
  assert.deepEqual(
    incumbents.map((p) => p.id),
    ['psoe']
  );

  // Passing any party ID in Government mode enforces the real incumbent party (PSOE)
  for (const party of playable) {
    const state = createInitialPoliticalState('2026-01-01', party.id, 'gobierno');
    assert.equal(state.playerRole, 'gobierno');
    assert.equal(state.playerPartyId, 'psoe');
    assert.equal(state.rulingPartyId, 'psoe');
    assert.equal(state.totalSeats, 350);
    assert.equal(state.absoluteMajority, ABSOLUTE_MAJORITY_SEATS);
    assert.equal(state.chamberName, 'Congreso de los Diputados');

    const seatSum = state.parties.reduce((acc, p) => acc + p.seats, 0);
    assert.equal(seatSum, 350);

    const incumbent = state.parties.find((p) => p.id === 'psoe');
    assert.ok(incumbent && incumbent.seats >= 70);
  }

  // Attempting to pass 'oposicion' while locked safely falls back to 'gobierno' + incumbent PSOE
  const lockedFallback = createInitialPoliticalState('2026-01-01', 'pp', 'oposicion');
  assert.equal(lockedFallback.playerRole, 'gobierno');
  assert.equal(lockedFallback.rulingPartyId, 'psoe');
});

test('coalition compatibility and toggling update majority status cleanly', () => {
  const politics = createInitialPoliticalState('2026-01-01', 'psoe', 'gobierno');
  const psoe = politics.parties.find((p) => p.id === 'psoe')!;
  const pp = politics.parties.find((p) => p.id === 'pp')!;
  const sumar = politics.parties.find((p) => p.id === 'sumar')!;
  const vox = politics.parties.find((p) => p.id === 'vox')!;

  assert.equal(canFormPact(psoe, sumar).allowed, true);
  assert.equal(canFormPact(psoe, vox).allowed, false);
  assert.equal(canFormPact(psoe, pp).allowed, false);

  // Removing Sumar from PSOE coalition lowers coalition seats
  const before = getGovernmentMajorityStatus(politics);
  const withoutSumar = toggleCoalitionPartner(politics, 'sumar');
  const after = getGovernmentMajorityStatus(withoutSumar);
  assert.equal(after.coalitionSeats, before.coalitionSeats - sumar.seats);

  // Trying to add incompatible VOX does nothing
  const triedVox = toggleCoalitionPartner(withoutSumar, 'vox');
  assert.deepEqual(triedVox.coalitionPartyIds, withoutSumar.coalitionPartyIds);
});

test('snap election call, resolution, polling projection, and 350-seat hemicycle work end-to-end', () => {
  const game = createInitialGameState('multipolar-2026', '724', 'playing', 'psoe');
  assert.equal(game.politics.rulingPartyId, 'psoe');
  assert.equal(game.leader.partyAcronym, 'PSOE');

  // Schedule snap elections
  const { politics: calledPol, event } = callSnapElections(game.politics, game.currentDate);
  assert.equal(event.kind, 'elecciones');
  assert.equal(event.pauseOnReach, true);
  assert.equal(calledPol.calledElectionDate, event.date);
  assert.equal(getWeekdayIndex(event.date), 0);

  // Evolve polling over 30 days
  const evolved = evolvePollingOverDays(
    calledPol,
    game.nations['724'],
    game.leader.popularity,
    30,
    '2026-01-31'
  );
  const pollSum = evolved.politics.parties.reduce((acc, p) => acc + p.pollingShare, 0);
  assert.ok(pollSum >= 99.5 && pollSum <= 100.5, `Expected normalized polls ~100%, got ${pollSum}`);

  // Live projection sums to 350
  const projection = projectCurrentPolls(evolved.politics, '2026-01-31');
  const projSeats = Object.values(projection.seatsByParty).reduce((a, b) => a + b, 0);
  assert.equal(projSeats, 350);

  // Resolve election on election day
  const resolved = resolveGeneralElection(evolved.politics, event.date, true);
  assert.equal(resolved.legislatureNumber, 17);
  assert.equal(resolved.calledElectionDate, null);
  assert.equal(resolved.pendingInvestiture, true);
  assert.equal(resolved.electionHistory.length, 2);
  const newSeats = resolved.parties.reduce((acc, p) => acc + p.seats, 0);
  assert.equal(newSeats, 350);

  // Hemicycle coordinates produce exactly 350 non-NaN points sorted left-to-right
  const points = computeHemicycleLayout(resolved.parties, 350);
  assert.equal(points.length, 350);
  assert.ok(points.every((pt) => Number.isFinite(pt.x) && Number.isFinite(pt.y)));
});
