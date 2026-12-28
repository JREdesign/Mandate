import { isAvailablePerson } from '../../appointments';
import { isForeignContact } from '../../affiliations';
import { addMonths } from '../../calendar';
import { isNegotiationOffence } from '../../confidentialFacts';
import { currentGovernment } from '../../constitution/rules';
import { companyIdFromPost } from '../../enterprises/queries';
import { interiorRegions } from '../../interior/security';
import { clamp } from '../../policies';
import { randomDraw } from '../../random';
import { partyPoliticalAlignment } from '../../relationships';
import { controlsServiceRegion } from '../../territory/orders';
import type { TransportGeography } from '../../transportGeography';
import type { GameState, PoliticalContact } from '../../types';
import { activeJudicialCase } from './queries';
import type { JudicialLead } from './types';

export const judicialDraw = (state: GameState, key: string) => randomDraw(state.civic.seed, `judicial/${key}`, 10_000) / 10_000;

export function judicialRegion(state: GameState, person: PoliticalContact, geography?: TransportGeography) {
  const regions = state.territorialEconomy?.regions;
  if (!regions) return;
  const companyId = companyIdFromPost(person.postId);
  const company = companyId ? state.enterprises?.companies[companyId] : undefined;
  const capital = state.playerNationId === '724' ? 'ES-COMUNIDAD_DE_MADRI' : undefined;
  const candidates = [person.residenceId, company?.headquarters.regionId, capital, ...Object.keys(regions)];
  return candidates.find(id => id && controlsServiceRegion(state, id, geography));
}

export function availableForJudicialLead(state: GameState, person: PoliticalContact, verifiedConduct = false) {
  return !person.deceased && !isForeignContact(state, person) && person.age >= 18
    && !state.judicialCases?.some(row => row.lead.personId === person.id && activeJudicialCase(row)
      && (!verifiedConduct || row.lead.occurred || row.verdict || row.detention));
}

export const judicialConductId = (conduct: NonNullable<JudicialLead['conduct']>) => conduct.kind === 'actuacion' ? conduct.eventId
  : conduct.kind === 'negociacion' ? conduct.factId : `${conduct.meetingId}/${conduct.action}/${conduct.matterId}`;

export function verifiedPlayerConduct(state: GameState, lead: JudicialLead) {
  const conduct = lead.conduct;
  if (!conduct || conduct.date > state.currentDate) return false;
  if (conduct.kind === 'negociacion') {
    const fact = state.confidentialFacts?.[conduct.factId];
    return !!fact && isNegotiationOffence(fact) && lead.category === 'integridad-publica' && lead.source === 'denuncia'
      && fact.subjectId === lead.personId && fact.date === conduct.date && fact.denunciation?.by === fact.witnessId;
  }
  if (lead.personId !== state.constitution.playerPersonId) return false;
  if (conduct.kind === 'actuacion') {
    const recorded = state.agenda.find(event => event.id === conduct.eventId && event.kind === 'evento'
      && event.status === 'completed' && event.date === conduct.date)?.recordedConduct;
    return recorded?.personId === lead.personId && recorded.category === lead.category && recorded.regionId === lead.regionId;
  }
  if (lead.category !== 'integridad-publica' || (conduct.action !== 'chantajear' && conduct.action !== 'sobornar')) return false;
  const meeting = state.agenda.find(event => event.id === conduct.meetingId);
  if (meeting?.meeting?.personId !== conduct.contactId || meeting.date !== conduct.date) return false;
  return state.civic.contacts.some(person => person.id === conduct.contactId && person.interactions.some(entry =>
    entry.meetingId === conduct.meetingId && entry.date === conduct.date && entry.action === conduct.action && entry.billId === conduct.matterId));
}

export function ordinaryJudicialLead(state: GameState, geography?: TransportGeography): JudicialLead | undefined {
  if (!state.justice || state.dayCount < 75) return;
  const month = state.currentDate.slice(0, 7);
  if (Number(state.currentDate.slice(8)) !== 7 + randomDraw(state.civic.seed, `turno-judicial/${month}`, 17)) return;
  const nation = state.nations[state.playerNationId];
  const independence = state.constitution.provisions['independencia-judicial'];
  const likelihood = .25 + (independence === 'independiente' ? .045 : .015) + clamp((65 - nation.stability) / 380, 0, .13);
  if (judicialDraw(state, `${month}/denuncia`) >= likelihood) return;
  const recent = addMonths(state.currentDate, -18);
  const office = currentGovernment(state)?.personId;
  const playerId = state.constitution.playerPersonId;
  const cabinet = new Set(Object.values(state.civic.cabinet));
  const suspects = state.civic.contacts.filter(person => isAvailablePerson(person) && availableForJudicialLead(state, person)
    && !person.familyRole && (person.id === playerId || !person.publicProfile?.categories.includes('jefes-estado')
      && (person.id === office || person.postId || person.formerMinister))
    && !state.judicialCases?.some(row => row.lead.personId === person.id && row.openedOn >= recent));
  const chosen = suspects.map(person => ({ person, rank: -Math.log(Math.max(.0001, judicialDraw(state, `${month}/persona/${person.id}`)))
    / (.35 + person.influence / 100 + (person.id === office ? .9 : cabinet.has(person.id) ? .4 : 0)) }))
    .sort((a, b) => a.rank - b.rank || a.person.id.localeCompare(b.person.id))[0]?.person;
  if (!chosen) return;
  const regionId = judicialRegion(state, chosen, geography);
  if (!regionId) return;
  const id = `ordinario-${month}-${chosen.id}`;
  const severityDraw = judicialDraw(state, id + '/gravedad');
  const severity = .18 + .82 * severityDraw ** 1.65;
  const trace = .26 + .73 * judicialDraw(state, id + '/rastro');
  if (chosen.id === playerId) {
    const parliamentaryConflict = !!state.politics.censure || state.politics.parties.some(party => party.seats > 0
      && !state.politics.coalitionPartyIds.includes(party.id) && partyPoliticalAlignment(party, state.currentDate).value < 40);
    const politicalComplaint = parliamentaryConflict && judicialDraw(state, id + '/denuncia-politica') < .55;
    return { id, personId: chosen.id, regionId, category: 'integridad-publica', occurred: false, severity, trace,
      source: politicalComplaint ? 'denuncia' : 'auditoria',
      reason: politicalComplaint ? 'Una denuncia en medio de un conflicto parlamentario cuestiona su gestión. La Fiscalía debe contrastar las alegaciones.'
        : 'Una revisión de su gestión señala posibles irregularidades que todavía deben contrastarse.' };
  }
  const company = companyIdFromPost(chosen.postId);
  const executive = chosen.id === office || cabinet.has(chosen.id) || chosen.formerMinister;
  const violentCases = interiorRegions(state)[regionId]?.crimes.violentos.recorded ?? 0;
  const policeReport = violentCases > 0 && judicialDraw(state, id + '/atestado') < .14;
  const scope = policeReport ? { category: 'contra-personas', source: 'atestado', reason: 'Un atestado regional recoge una denuncia por hechos contra una persona.' } as const
    : executive ? { category: 'integridad-publica', source: 'auditoria', reason: 'Una revisión administrativa detecta indicios de un posible conflicto de intereses en el ejercicio de un cargo.' } as const
    : company ? { category: 'delito-economico', source: 'inspeccion', reason: 'Una inspección señala discrepancias en documentación de una actividad empresarial.' } as const
    : { category: 'patrimonio', source: 'denuncia', reason: 'Una denuncia documenta una posible disposición irregular de bienes bajo su responsabilidad.' } as const;
  const opportunity = executive || company ? .57 : .49;
  const conduct = policeReport ? .72 : opportunity + (50 - chosen.integrity) / 350 + (chosen.ambition - 50) / 800;
  return { id, personId: chosen.id, regionId, ...scope, severity, occurred: judicialDraw(state, id + '/hecho') < conduct,
    trace, references: company && !policeReport ? [{ kind: 'company', id: company }] : undefined };
}

export function dossierJudicialLeads(state: GameState, geography?: TransportGeography): JudicialLead[] {
  return Object.entries(state.civic.dossiers).flatMap(([personId, dossier]) => {
    if (dossier.status !== 'completo' || dossier.dueDate !== state.currentDate || dossier.leverage < 38) return [];
    const person = state.civic.contacts.find(item => item.id === personId);
    const regionId = person && judicialRegion(state, person, geography);
    if (!person || !regionId || !availableForJudicialLead(state, person)) return [];
    const id = `dossier-${personId}-${dossier.dueDate}`;
    if (judicialDraw(state, id + '/fiscalia') >= .44) return [];
    return [{ id, personId, regionId, category: 'delito-economico', source: 'dossier', severity: .38,
      occurred: personId !== state.constitution.playerPersonId && judicialDraw(state, id + '/hecho') < .39, trace: .37,
      reason: 'La Fiscalía admite a examen una comunicación sobre posibles irregularidades de financiación. La información necesita verificación independiente.' }];
  });
}
