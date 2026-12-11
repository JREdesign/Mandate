import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Check,
  Handshake,
  Lock,
  Users,
  Vote,
} from 'lucide-react';
import type { GameState, PoliticalParty } from '../game/types';
import {
  canFormPact,
  computeSnapElectionDate,
  ELECTORAL_THRESHOLD_PCT,
  getGovernmentMajorityStatus,
  projectCurrentPolls,
  SPANISH_CONSTITUENCIES,
} from '../game/politics';
import {
  daysBetween,
  formatCalendarDateLong,
  formatCalendarDateShort,
} from '../game/calendar';
import { AffiliationLogo } from './AffiliationLogo';
import { CongressHemicycle } from './CongressHemicycle';
import { canCallSnapElection, canChangeGovernmentPacts } from '../game/governance';
import { alternativeLabel, type ArticleId } from '../game/constitution/catalog';
import { currentGovernment, eligibleElectionParties, institutionalRules, partyRecognized } from '../game/constitution/rules';
import { investitureUnavailable } from '../game/constitution/transitions';
import { PendingReformFile } from './ConstitutionReforms';

interface PoliticsWorkspaceProps {
  subFunctionId: 'gobierno' | 'parlamento' | 'partidos' | 'elecciones';
  focusPartyId?: string;
  state: GameState;
  onToggleCoalitionPartner: (partyId: string) => void;
  onCallSnapElections: () => void;
  onConfirmInvestiture: () => void;
  onContinueCaretaker: () => void;
  onOpenConstitution: (id?: ArticleId) => void;
  onAdvance: (id: string) => void;
  onWithdraw: (id: string) => void;
  onMeet: (contactId: string) => void;
}

function getIdeologyPositionPct(axis: number): number {
  return Math.max(4, Math.min(96, ((axis + 100) / 200) * 100));
}

export const PoliticsWorkspace: React.FC<PoliticsWorkspaceProps> = ({
  subFunctionId,
  focusPartyId,
  state,
  onToggleCoalitionPartner,
  onCallSnapElections,
  onConfirmInvestiture,
  onContinueCaretaker,
  onOpenConstitution,
  onAdvance,
  onWithdraw,
  onMeet,
}) => {
  const { politics, currentDate, leader, constitution } = state;
  const rules = institutionalRules(constitution.provisions);
  const pactsAvailable = canChangeGovernmentPacts(state);
  const investitureBlocked = investitureUnavailable(state);
  const [highlightedPartyId, setHighlightedPartyId] = useState<string | null>(null);
  const [partyFilter, setPartyFilter] = useState<'todos' | 'nacional' | 'autonomico'>('todos');
  const [selectedConstituencyId, setSelectedConstituencyId] = useState<string>('madrid');
  const [electionsView, setElectionsView] = useState<'sondeo' | 'circunscripciones' | 'ultimo'>('sondeo');
  const [confirmingSnapElection, setConfirmingSnapElection] = useState(false);
  const focusedParty = useRef<HTMLLIElement>(null);
  useEffect(() => { if (focusPartyId) focusedParty.current?.scrollIntoView?.({ block: 'center' }); }, [focusPartyId, subFunctionId]);

  const rulingParty = useMemo(
    () => politics.parties.find((p) => p.id === politics.rulingPartyId) ?? politics.parties[0],
    [politics.parties, politics.rulingPartyId]
  );

  const majority = useMemo(() => getGovernmentMajorityStatus(politics), [politics]);
  const coalitionSet = useMemo(() => new Set(politics.coalitionPartyIds), [politics.coalitionPartyIds]);

  const eligible = eligibleElectionParties(state);
  const pollProjection = useMemo(() => projectCurrentPolls(politics, currentDate, eligibleElectionParties(state)), [politics, constitution, currentDate]);

  const activeElectionDate = politics.calledElectionDate ?? politics.nextScheduledElectionDate;
  const canDissolve = canCallSnapElection(state);
  const daysToElection = activeElectionDate ? Math.max(0, daysBetween(currentDate, activeElectionDate)) : 0;
  const previewSnapDate = computeSnapElectionDate(currentDate);

  const sortedBySeats = useMemo(
    () =>
      [...politics.parties].sort(
        (a, b) => b.seats - a.seats || b.pollingShare - a.pollingShare
      ),
    [politics.parties]
  );

  const filteredParties = useMemo(() => {
    const base = [...politics.parties].sort(
      (a, b) => b.seats - a.seats || b.pollingShare - a.pollingShare
    );
    if (partyFilter === 'todos') return base;
    return base.filter((p) => p.scope === partyFilter);
  }, [politics.parties, partyFilter]);

  const selectedConstituencyResult = useMemo(() => {
    return (
      pollProjection.constituencyResults.find((c) => c.constituencyId === selectedConstituencyId) ??
      pollProjection.constituencyResults[0]
    );
  }, [pollProjection, selectedConstituencyId]);

  const renderPartyLabel = (party: PoliticalParty) => (
    <span className="flex min-w-0 items-center gap-2">
      <AffiliationLogo {...party} initials={party.acronym} focusable />
      <span className="font-semibold text-mandate-text">{party.acronym}</span>
    </span>
  );

  // =========================================================================
  // 1. GOBIERNO (Presidencia, Coalición de investidura, Disolución de Cortes)
  // =========================================================================
  if (subFunctionId === 'gobierno') {
    const compatiblePartners = sortedBySeats.filter(p => p.id !== rulingParty.id && p.seats > 0 && (coalitionSet.has(p.id) || partyRecognized(constitution, p.id)));
    const coalitionBarPct = Math.min(100, (majority.coalitionSeats / Math.max(1, politics.totalSeats)) * 100);
    const majorityLinePct = politics.absoluteMajority / Math.max(1, politics.totalSeats) * 100;

    return (
      <div className="space-y-4" data-testid="politics-gobierno-view">
        {politics.censure && <div role="status" className="coalition-status"><strong>Moción de censura en tramitación</strong><p>El Congreso votará el {formatCalendarDateShort(politics.censure.date)}. Si la moción alcanza {politics.absoluteMajority} votos, {eligible.length ? 'se convocarán elecciones' : 'se abrirá una investidura parlamentaria'}.</p></div>}
        {politics.brokenPactIds.length > 0 && majority.coalitionSeats < politics.absoluteMajority && <p className="coalition-status">Gobierno en minoría. La oposición bloqueará los proyectos hasta que reúnas {politics.absoluteMajority} apoyos.</p>}
        {/* Post-Election Investiture Banner */}
        {rules.investiture && (politics.pendingInvestiture || currentGovernment(state)?.interim) && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded border border-mandate-accent/75 bg-mandate-hover/90 px-3.5 py-2.5">
            <div className="min-w-0">
              <div className="text-xs font-semibold text-[#f3d48c]">
                Sesión de Investidura · {politics.legislatureNumber}ª Legislatura
              </div>
              <p className="mt-0.5 text-[11px] text-[#c7d6e6]">
                {investitureBlocked ?? `El bloque reúne ${majority.coalitionSeats} de los ${politics.absoluteMajority} apoyos exigidos.`}
              </p>
            </div>
            <button
              type="button"
              data-testid="confirm-investiture-btn"
              disabled={!!investitureBlocked}
              onClick={onConfirmInvestiture}
              className="flex items-center gap-1.5 rounded bg-mandate-accent px-3 py-1.5 text-xs font-semibold text-mandate-canvas hover:bg-[#dab060] transition-colors whitespace-nowrap shrink-0"
            >
              <Check className="h-3.5 w-3.5" />
              <span>Confirmar Gobierno</span>
            </button>
            {politics.pendingInvestiture && <button className="civic-link" type="button" onClick={onContinueCaretaker}>Continuar en funciones</button>}
          </div>
        )}

        {/* Executive Header Summary */}
        <div className="flex items-start justify-between gap-4 border-b border-mandate-hover/80 pb-3.5">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span
                className="h-3 w-3 rounded-[2px] shrink-0"
                style={{ backgroundColor: rulingParty.color }}
                aria-hidden="true"
              />
              <h3 className="text-sm font-semibold text-mandate-text truncate">
                {leader.name} · {rulingParty.acronym}
              </h3>
            </div>
            <p className="mt-1 text-xs text-[#9eb4c9] truncate">
              {rulingParty.name} · {politics.legislatureNumber}ª Legislatura (Congreso unicameral)
            </p>
          </div>
          <div className="shrink-0 text-right text-xs">
            <div className="font-mono-num font-semibold text-mandate-text">
              {majority.coalitionSeats} / {politics.totalSeats} escaños
            </div>
            <div
              className={`text-[11px] font-medium whitespace-nowrap ${
                majority.status === 'mayoria_absoluta'
                  ? 'text-[#74cc9d]'
                  : majority.status === 'mayoria_simple'
                  ? 'text-[#e3bc70]'
                  : 'text-[#e88b8b]'
              }`}
            >
              {majority.label}
            </div>
          </div>
        </div>

        {/* Parliamentary Majority Bar with 176 Marker */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] text-[#9eb4c9]">
            <span>Bloque de Gobierno ({majority.coalitionSeats})</span>
            <span className="font-mono-num text-mandate-accent">Mayoría absoluta · {politics.absoluteMajority}</span>
            <span>Oposición ({majority.oppositionSeats})</span>
          </div>
          <div className="relative h-3 w-full overflow-hidden rounded-xs bg-[#102133]">
            <div
              className="h-full transition-all"
              style={{
                width: `${coalitionBarPct}%`,
                backgroundColor: rulingParty.color,
              }}
            />
            <div
              className="absolute top-0 bottom-0 w-0.5 bg-[#f5dfa9]"
              style={{ left: `${majorityLinePct}%` }}
              aria-hidden="true"
            />
          </div>
        </div>

        {/* Coalition & Investiture Pact Builder */}
        {pactsAvailable ? <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-mandate-accent">
              Pactos de Gobierno e Investidura
            </h4>
            <span className="text-[11px] text-mandate-muted">
              {rulingParty.acronym}: {rulingParty.seats} escaños propios
            </span>
          </div>

          <ul className="divide-y divide-mandate-raised/80 border-t border-b border-mandate-raised/80">
            {compatiblePartners.map((party) => {
              const isPartner = coalitionSet.has(party.id);
              const compat = canFormPact(rulingParty, party);
              return (
                <li
                  key={party.id}
                  className="flex items-center justify-between gap-3 py-2 text-xs"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      {renderPartyLabel(party)}
                      <span className="font-mono-num text-[11px] text-[#9bb1c7]">
                        {party.seats} esc.
                      </span>
                      <span className="text-[11px] text-[#7c94ab] truncate">
                        · {party.ideology}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] text-[#839ab0]">
                      Afinidad {party.relationWithPlayer}/100 · {compat.reason}
                    </div>
                  </div>

                  {isPartner ? (
                    <button
                      type="button"
                      data-testid={`pact-toggle-${party.id}`}
                      onClick={() => onToggleCoalitionPartner(party.id)}
                      className="rounded border border-[#4a6f59] bg-[#13291f] px-2.5 py-1 text-[11px] font-medium text-[#8ad9ad] hover:border-[#78393e] hover:bg-[#261417] hover:text-[#f0a5a9] transition-colors whitespace-nowrap shrink-0"
                    >
                      Socio activo · Romper
                    </button>
                  ) : politics.brokenPactIds.includes(party.id) ? <span className="opinion-bad">Pacto roto</span> : compat.allowed ? (
                    <button
                      type="button"
                      data-testid={`pact-toggle-${party.id}`}
                      onClick={() => onToggleCoalitionPartner(party.id)}
                      className="rounded border border-mandate-border bg-[#0e2033] px-2.5 py-1 text-[11px] font-medium text-[#d7e4f0] hover:border-mandate-accent hover:text-white transition-colors whitespace-nowrap shrink-0"
                    >
                      {compat.supportType === 'coalicion' ? 'Pactar coalición' : 'Acuerdo investidura'}
                    </button>
                  ) : (
                    <span className="flex items-center gap-1 text-[11px] text-[#6d8398] whitespace-nowrap shrink-0">
                      <Lock className="h-3 w-3" aria-hidden="true" />
                      <span>Oposición</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </div> : <p className="civic-muted">{alternativeLabel('control-parlamentario', constitution.provisions['control-parlamentario'])}. Los pactos de investidura requieren designación parlamentaria y un Gobierno con autoridad.</p>}

        {/* Constitutional Snap Election Power (Art. 115 CE) */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-mandate-hover/80 pt-3">
          <div className="text-xs text-[#9cb2c7]">
            {politics.calledElectionDate ? (
              <span>
                Elecciones convocadas para el{' '}
                <strong className="font-mono-num text-[#f0d084]">
                  {formatCalendarDateLong(politics.calledElectionDate)}
                </strong>{' '}
                (en {daysToElection} días).
              </span>
            ) : politics.nextScheduledElectionDate ? (
              <span>
                Próximas elecciones ordinarias:{' '}
                <strong className="font-mono-num text-[#e8e2d5]">
                  {formatCalendarDateShort(politics.nextScheduledElectionDate)}
                </strong>{' '}
                (en {daysToElection} días).
              </span>
            ) : <span>Sin elecciones ordinarias programadas.</span>}
          </div>

          {canDissolve && !confirmingSnapElection && (
            <button
              type="button"
              data-testid="call-snap-elections-btn"
              onClick={() => setConfirmingSnapElection(true)}
              className="flex items-center gap-1.5 rounded border border-mandate-accent/70 bg-mandate-raised px-3 py-1.5 text-xs font-medium text-[#f2dfb3] hover:bg-mandate-hover transition-colors whitespace-nowrap shrink-0"
            >
              <Vote className="h-3.5 w-3.5 text-mandate-accent" />
              <span>Convocar elecciones anticipadas</span>
            </button>
          )}

          {canDissolve && confirmingSnapElection && (
            <div className="flex items-center gap-2">
              <span className="text-[11px] text-[#e7c580]">
                Domingo {formatCalendarDateShort(previewSnapDate)} (+54 días)
              </span>
              <button
                type="button"
                onClick={() => setConfirmingSnapElection(false)}
                className="rounded border border-[#2a4259] bg-[#0e1c2b] px-2.5 py-1 text-[11px] text-[#c7d6e6] hover:text-white"
              >
                Cancelar
              </button>
              <button
                type="button"
                data-testid="confirm-snap-elections-btn"
                onClick={() => {
                  setConfirmingSnapElection(false);
                  onCallSnapElections();
                }}
                className="rounded bg-mandate-accent px-2.5 py-1 text-[11px] font-semibold text-mandate-canvas hover:bg-[#dab060]"
              >
                Disolver Cortes
              </button>
            </div>
          )}
        </div>
      </div>
    );
  }

  // =========================================================================
  // 2. PARLAMENTO (Congreso de los Diputados · 350 escaños · Unicameral)
  // =========================================================================
  if (subFunctionId === 'parlamento') {
    return (
      <div className="space-y-4" data-testid="politics-parlamento-view">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-mandate-text">
              {politics.chamberName} ({politics.totalSeats} escaños)
            </h3>
            <p className="mt-0.5 text-[11px] text-[#95acc2]">
              {politics.legislatureNumber}ª Legislatura · {alternativeLabel('poder-legislativo', rules.ordinaryPower)}
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs">
            <span className="font-mono-num text-[#74cc9d]">
              Gobierno: {majority.coalitionSeats}
            </span>
            <span className="text-[#4a627a]" aria-hidden="true">
              ·
            </span>
            <span className="font-mono-num text-[#b2c4d6]">
              Oposición: {majority.oppositionSeats}
            </span>
          </div>
        </div>

        <CongressHemicycle
          parties={politics.parties}
          totalSeats={politics.totalSeats}
          chamberName={politics.chamberName}
          coalitionPartyIds={politics.coalitionPartyIds}
          highlightedPartyId={highlightedPartyId}
          onHighlightParty={setHighlightedPartyId}
        />

        {/* Parliamentary Groups Table */}
        <div className="border-t border-mandate-hover/80 pt-3">
          <div className="grid grid-cols-[1.2fr_0.55fr_0.55fr_0.9fr] gap-2 pb-1.5 text-[10px] font-semibold text-[#859db4]">
            <span>Grupo parlamentario</span>
            <span className="text-right">Escaños</span>
            <span className="text-right">% Cám.</span>
            <span className="text-right">Posición</span>
          </div>
          <ul className="divide-y divide-mandate-raised/75 border-t border-b border-mandate-raised/75">
            {sortedBySeats
              .filter((p) => p.seats > 0)
              .map((party) => {
                const isRuling = party.id === politics.rulingPartyId;
                const isPartner = !isRuling && coalitionSet.has(party.id);
                const isHighlighted = highlightedPartyId === party.id;
                const share = ((party.seats / Math.max(1, politics.totalSeats)) * 100).toFixed(1);
                return (
                  <li
                    key={party.id}
                    onMouseEnter={() => setHighlightedPartyId(party.id)}
                    onMouseLeave={() => setHighlightedPartyId(null)}
                    className={`grid grid-cols-[1.2fr_0.55fr_0.55fr_0.9fr] items-center gap-2 py-1.5 text-xs transition-colors ${
                      isHighlighted ? 'bg-[#14273a]/80 px-1.5 -mx-1.5 rounded' : ''
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <AffiliationLogo {...party} initials={party.acronym} focusable />
                      <span className="font-semibold text-mandate-text shrink-0">
                        {party.acronym}
                      </span>
                      <span className="truncate text-[11px] text-[#8da3b9]">{party.name}</span>
                    </div>
                    <span className="font-mono-num text-right font-semibold text-mandate-text">
                      {party.seats}
                    </span>
                    <span className="font-mono-num text-right text-[11px] text-[#9ab0c6]">
                      {share}%
                    </span>
                    <span
                      className={`text-right text-[11px] font-medium ${
                        isRuling
                          ? 'text-[#e3bc70]'
                          : isPartner
                          ? 'text-[#74cc9d]'
                          : 'text-mandate-muted'
                      }`}
                    >
                      {!partyRecognized(constitution, party.id) ? 'Mandato conservado' : isRuling ? 'Gobierno' : isPartner ? 'Socio pacto' : 'Oposición'}
                    </span>
                  </li>
                );
              })}
          </ul>
        </div>
        <section className="civic constitution-workspace">
          <div className="civic-line"><h3>Reformas constitucionales</h3><button className="civic-link" type="button" onClick={() => onOpenConstitution()}>Consultar Constitución</button></div>
          <p className="civic-muted">{alternativeLabel('reforma', rules.reformProcedure)}</p>
          {constitution.pending.map(reform => <PendingReformFile key={reform.id} state={state} reform={reform}
            onAdvance={onAdvance} onWithdraw={onWithdraw} onMeet={onMeet} onArticle={onOpenConstitution} />)}
        </section>
      </div>
    );
  }

  // =========================================================================
  // 3. PARTIDOS POLÍTICOS (12 partidos españoles, espectro, encuestas y pactos)
  // =========================================================================
  if (subFunctionId === 'partidos') {
    return (
      <div className="space-y-3.5" data-testid="politics-partidos-view">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-mandate-text">
              Sistema de Partidos de España ({politics.parties.length})
            </h3>
            <p className="mt-0.5 text-[11px] text-[#95acc2]">
              Intención de voto actual, espectro ideológico y negociación de apoyos parlamentarios.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filtrar partidos por ámbito"
            className="flex items-center gap-1 rounded border border-[#223952] bg-[#07121f]/80 p-0.5"
          >
            {(
              [
                ['todos', 'Todos'],
                ['nacional', 'Nacionales'],
                ['autonomico', 'Autonómicos'],
              ] as const
            ).map(([val, label]) => (
              <button
                key={val}
                type="button"
                onClick={() => setPartyFilter(val)}
                className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  partyFilter === val
                    ? 'bg-mandate-hover text-[#f5ead4]'
                    : 'text-[#8fa6bd] hover:text-white'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <ul className="divide-y divide-mandate-raised/80 border-t border-b border-mandate-raised/80">
          {filteredParties.map((party) => {
            const isRuling = party.id === politics.rulingPartyId;
            const isPartner = !isRuling && coalitionSet.has(party.id);
            const compat = canFormPact(rulingParty, party);
            const posPct = getIdeologyPositionPct(party.axis);
            const recognized = partyRecognized(constitution, party.id);
            return (
              <li
                key={party.id}
                ref={party.id === focusPartyId ? focusedParty : undefined}
                className={`flex items-center justify-between gap-2 py-2.5 ${party.id === focusPartyId ? 'bg-mandate-raised px-2' : ''}`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    {renderPartyLabel(party)}
                    <span className="truncate text-xs text-[#d2dfec]">{party.name}</span>
                    <span className="text-[11px] text-[#7c94ab]">
                      · {party.scope === 'nacional' ? 'Estatal' : 'Autonómico'}
                    </span>
                    <span className={recognized ? 'text-mandate-muted' : 'opinion-bad'}>
                      {recognized ? eligible.includes(party.id) ? 'Reconocido · elegible' : 'Reconocido · sin elegibilidad actual' : 'Sin reconocimiento legal'}
                    </span>
                  </div>

                  <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-mandate-muted">
                    <span>Líder: {party.leaderName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{party.ideology}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1.5">
                      <span>Izq</span>
                      <span className="relative inline-block h-1.5 w-16 rounded-xs bg-[#14273a]">
                        <span
                          className="absolute top-1/2 h-2.5 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-[1px]"
                          style={{ left: `${posPct}%`, backgroundColor: party.color }}
                        />
                      </span>
                      <span>Der</span>
                    </span>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-3">
                  <div className="text-right">
                    <div className="font-mono-num text-xs font-semibold text-mandate-text">
                      {party.seats} esc. · {party.pollingShare.toFixed(1)}%
                    </div>
                    <div className="text-[10px] text-[#8aa2ba]">
                      {!recognized ? 'Afiliaciones e historial conservados' : isRuling
                        ? 'En el Gobierno'
                        : isPartner
                        ? 'Socio de investidura'
                        : `Afinidad ${party.relationWithPlayer}/100`}
                    </div>
                  </div>

                  {!isRuling && (
                    <div className="flex items-center gap-1.5">
                      {party.seats > 0 && <button type="button" onClick={() => {
                        const person = state.civic.contacts.find(contact => contact.postId === `parlamentario-${party.id}`);
                        if (person) onMeet(person.id);
                      }}
                        className="rounded border border-mandate-border px-2 py-1 text-[11px] text-[#d7e4f0] hover:border-mandate-accent">
                        Audiencia
                      </button>}
                      {pactsAvailable && (politics.brokenPactIds.includes(party.id) ? <span className="opinion-bad">Pacto roto</span> : isPartner || (recognized && compat.allowed) ? (
                        <button
                          type="button"
                          onClick={() => onToggleCoalitionPartner(party.id)}
                          className={`flex items-center gap-1 rounded border px-2 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                            isPartner
                              ? 'border-[#4a6f59] bg-[#13291f] text-[#8ad9ad] hover:border-[#78393e] hover:bg-[#261417] hover:text-[#f0a5a9]'
                              : 'border-mandate-border bg-[#0e2033] text-[#d7e4f0] hover:border-mandate-accent hover:text-white'
                          }`}
                        >
                          <Handshake className="h-3 w-3" />
                          <span>{isPartner ? 'Romper' : 'Pactar'}</span>
                        </button>
                      ) : null)}


                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    );
  }

  // =========================================================================
  // 4. ELECCIONES (Ley D'Hondt, 19 circunscripciones, sondeos y adelanto)
  // =========================================================================
  const lastElection = politics.lastElection;
  const lastWinner = politics.parties.find((p) => p.id === lastElection.winningPartyId);
  const electoralView = eligible.length ? electionsView : 'ultimo';

  return (
    <div className="space-y-4" data-testid="politics-elecciones-view">
      {/* Top Electoral Cycle Summary + Snap Election Call */}
      <div className="flex items-center justify-between gap-3 border-b border-mandate-hover/80 pb-3">
        <div className="min-w-0 flex-1">
          <h3 className="text-sm font-semibold text-mandate-text">
            Sistema Electoral · Ley D’Hondt ({ELECTORAL_THRESHOLD_PCT}% barrera)
          </h3>
          <p className="mt-0.5 text-[11px] text-[#95acc2] truncate">
            {politics.calledElectionDate ? (
              <>
                Campaña activa · Jornada electoral:{' '}
                <strong className="font-mono-num text-[#f0d084]">
                  {formatCalendarDateLong(politics.calledElectionDate)}
                </strong>{' '}
                (en {daysToElection} días)
              </>
            ) : politics.nextScheduledElectionDate ? (
              <>
                Próximas generales ({politics.mandateYears} años):{' '}
                <strong className="font-mono-num text-[#e8e2d5]">
                  {formatCalendarDateShort(politics.nextScheduledElectionDate)}
                </strong>{' '}
                · {SPANISH_CONSTITUENCIES.length} circunscripciones · {politics.totalSeats} escaños
              </>
            ) : <>{rules.popularElections ? eligible.length ? 'Sin renovación ordinaria programada.' : 'El prototipo carece de candidaturas habilitadas bajo el marco vigente.' : 'La Constitución vigente carece de procesos electorales populares.'}</>}
          </p>
        </div>

        {canDissolve && !confirmingSnapElection && (
          <button
            type="button"
            data-testid="elections-call-snap-btn"
            onClick={() => setConfirmingSnapElection(true)}
            className="flex items-center gap-1.5 rounded bg-mandate-accent px-3 py-1.5 text-xs font-semibold text-mandate-canvas hover:bg-[#dab060] transition-colors whitespace-nowrap shrink-0"
          >
            <Vote className="h-3.5 w-3.5" />
            <span>Adelantar elecciones</span>
          </button>
        )}

        {canDissolve && confirmingSnapElection && (
          <div className="flex items-center gap-1.5">
            <span className="font-mono-num text-[11px] text-[#f0d084]">
              Dom {formatCalendarDateShort(previewSnapDate)}
            </span>
            <button
              type="button"
              onClick={() => setConfirmingSnapElection(false)}
              className="rounded border border-[#2a4259] bg-[#0e1c2b] px-2 py-1 text-[11px] text-[#c7d6e6]"
            >
              No
            </button>
            <button
              type="button"
              data-testid="elections-confirm-snap-btn"
              onClick={() => {
                setConfirmingSnapElection(false);
                onCallSnapElections();
              }}
              className="rounded bg-mandate-accent px-2.5 py-1 text-[11px] font-semibold text-mandate-canvas hover:bg-[#dab060]"
            >
              Convocar
            </button>
          </div>
        )}
      </div>

      {/* Sub-view Switcher */}
      <div
        role="group"
        aria-label="Vista electoral"
        className="flex w-fit items-center gap-1 rounded border border-[#223952] bg-[#07121f]/80 p-0.5"
      >
        {(
          [
            ['sondeo', 'Sondeo y Proyección'],
            ['circunscripciones', `${SPANISH_CONSTITUENCIES.length} Circunscripciones`],
            ['ultimo', `Últimas Elecciones (${politics.electionHistory.length})`],
          ] as const
        ).filter(([id]) => eligible.length > 0 || id === 'ultimo').map(([id, label]) => (
          <button
            key={id}
            type="button"
            data-testid={`elections-tab-${id}`}
            aria-pressed={electoralView === id}
            onClick={() => setElectionsView(id)}
            className={`rounded px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
              electoralView === id
                ? 'bg-mandate-hover text-[#f5ead4]'
                : 'text-[#8fa6bd] hover:text-white'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {/* View A: Live Poll & D'Hondt Seat Projection */}
      {electoralView === 'sondeo' && (
        <div className="space-y-2">
          <div className="grid grid-cols-[1.2fr_0.55fr_0.6fr_0.6fr_0.55fr] gap-2 text-[10px] font-semibold text-[#859db4]">
            <span>Partido</span>
            <span className="text-right">Voto est.</span>
            <span className="text-right">Actuales</span>
            <span className="text-right">Proyección</span>
            <span className="text-right">Dif.</span>
          </div>
          <ul className="divide-y divide-mandate-raised/75 border-t border-b border-mandate-raised/75">
            {[...politics.parties]
              .sort(
                (a, b) =>
                  (pollProjection.seatsByParty[b.id] ?? 0) -
                    (pollProjection.seatsByParty[a.id] ?? 0) ||
                  b.pollingShare - a.pollingShare
              )
              .map((party) => {
                const projSeats = pollProjection.seatsByParty[party.id] ?? 0;
                const delta = projSeats - party.seats;
                const estVote = pollProjection.voteShareByParty[party.id] ?? party.pollingShare;
                return (
                  <li
                    key={party.id}
                    className="grid grid-cols-[1.2fr_0.55fr_0.6fr_0.6fr_0.55fr] items-center gap-2 py-1.5 text-xs"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                        style={{ backgroundColor: party.color }}
                        aria-hidden="true"
                      />
                      <span className="font-semibold text-mandate-text">{party.acronym}</span>
                    </div>
                    <span className="font-mono-num text-right text-[#b5c7d9]">
                      {estVote.toFixed(1)}%
                    </span>
                    <span className="font-mono-num text-right text-mandate-muted">{party.seats}</span>
                    <span className="font-mono-num text-right font-semibold text-mandate-text">
                      {projSeats}
                    </span>
                    <span
                      className={`font-mono-num text-right text-[11px] font-semibold ${
                        delta > 0
                          ? 'text-[#74cc9d]'
                          : delta < 0
                          ? 'text-[#e88b8b]'
                          : 'text-[#7d95ad]'
                      }`}
                    >
                      {delta > 0 ? `+${delta}` : delta}
                    </span>
                  </li>
                );
              })}
          </ul>
        </div>
      )}

      {/* View B: 19 Constituencies D'Hondt Explorer */}
      {electoralView === 'circunscripciones' && selectedConstituencyResult && (
        <div className="space-y-3" data-testid="constituency-explorer">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label htmlFor="constituency-select" className="text-xs text-[#a5bbd0]">
              Circunscripción autonómica (D’Hondt · umbral 3%):
            </label>
            <select
              id="constituency-select"
              data-testid="constituency-select"
              value={selectedConstituencyId}
              onChange={(e) => setSelectedConstituencyId(e.target.value)}
              className="rounded border border-mandate-border bg-[#081523] px-2.5 py-1.5 text-xs text-mandate-text focus:border-mandate-accent focus:outline-none"
            >
              {SPANISH_CONSTITUENCIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.seats} {c.seats === 1 ? 'escaño' : 'escaños'})
                </option>
              ))}
            </select>
          </div>

          <div className="rounded border border-[#1d3349] bg-[#07121e]/60 p-3">
            <div className="flex items-baseline justify-between gap-2 border-b border-mandate-raised pb-2">
              <span className="text-xs font-semibold text-mandate-text">
                {selectedConstituencyResult.constituencyName}
              </span>
              <span className="font-mono-num text-xs text-mandate-accent">
                {selectedConstituencyResult.totalSeats}{' '}
                {selectedConstituencyResult.totalSeats === 1 ? 'diputado' : 'diputados'}
              </span>
            </div>

            <ul className="mt-2 divide-y divide-mandate-raised">
              {Object.entries(selectedConstituencyResult.voteShareByParty)
                .sort((a, b) => b[1] - a[1])
                .map(([partyId, votePct]) => {
                  const party = politics.parties.find((p) => p.id === partyId);
                  if (!party) return null;
                  const wonSeats = selectedConstituencyResult.seatsByParty[partyId] ?? 0;
                  const underThreshold = votePct < ELECTORAL_THRESHOLD_PCT;
                  return (
                    <li
                      key={partyId}
                      className="flex items-center justify-between gap-3 py-1.5 text-xs"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        <span
                          className="h-2.5 w-2.5 shrink-0 rounded-[2px]"
                          style={{ backgroundColor: party.color }}
                          aria-hidden="true"
                        />
                        <span className="font-semibold text-mandate-text">{party.acronym}</span>
                        {underThreshold && (
                          <span className="text-[10px] text-[#7c94ab]">(&lt; 3% barrera)</span>
                        )}
                      </div>
                      <div className="flex items-center gap-4 shrink-0">
                        <span className="font-mono-num text-[#9eb4c9]">
                          {votePct.toFixed(1)}%
                        </span>
                        <span
                          className={`font-mono-num w-14 text-right font-semibold ${
                            wonSeats > 0 ? 'text-mandate-text' : 'text-[#688096]'
                          }`}
                        >
                          {wonSeats} esc.
                        </span>
                      </div>
                    </li>
                  );
                })}
            </ul>
          </div>
        </div>
      )}

      {/* View C: Last Election Results & History */}
      {electoralView === 'ultimo' && (
        <div className="space-y-3" data-testid="election-history-view">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded border border-mandate-border bg-[#07121e]/65 px-3.5 py-2.5 text-xs">
            <div>
              <div className="font-semibold text-mandate-text">
                {lastElection.legislatureNumber}ª Legislatura ·{' '}
                {formatCalendarDateShort(lastElection.date)}
                {lastElection.calledEarly ? ' (Anticipadas)' : ' (Ordinarias)'}
              </div>
              <div className="mt-0.5 text-[11px] text-[#95acc2]">
                Lista más votada: {lastWinner?.acronym ?? '—'} · Participación:{' '}
                <span className="font-mono-num text-[#e8e2d5]">
                  {lastElection.turnoutPct.toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 text-[11px] text-mandate-muted">
              <Users className="h-3.5 w-3.5 text-mandate-accent" />
              <span>350 diputados electos</span>
            </div>
          </div>

          <ul className="divide-y divide-mandate-raised/75 border-t border-b border-mandate-raised/75">
            {politics.parties
              .filter((p) => (lastElection.seatsByParty[p.id] ?? 0) > 0)
              .sort(
                (a, b) =>
                  (lastElection.seatsByParty[b.id] ?? 0) -
                  (lastElection.seatsByParty[a.id] ?? 0)
              )
              .map((party) => {
                const seats = lastElection.seatsByParty[party.id] ?? 0;
                const pct = lastElection.voteShareByParty[party.id] ?? 0;
                const delta = lastElection.seatDeltaByParty[party.id] ?? 0;
                return (
                  <li
                    key={party.id}
                    className="flex items-center justify-between gap-3 py-1.5 text-xs"
                  >
                    {renderPartyLabel(party)}
                    <div className="flex items-center gap-4 font-mono-num">
                      <span className="text-[#9eb4c9]">{pct.toFixed(1)}%</span>
                      <span className="w-16 text-right font-semibold text-mandate-text">
                        {seats} esc.
                      </span>
                      {politics.electionHistory.length > 1 && (
                        <span
                          className={`w-10 text-right text-[11px] ${
                            delta > 0
                              ? 'text-[#74cc9d]'
                              : delta < 0
                              ? 'text-[#e88b8b]'
                              : 'text-[#7c94ab]'
                          }`}
                        >
                          {delta > 0 ? `+${delta}` : delta}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
          </ul>
        </div>
      )}
    </div>
  );
};
