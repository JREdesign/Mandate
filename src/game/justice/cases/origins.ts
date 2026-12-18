import { isAvailablePerson } from '../../appointments';
import { isForeignContact } from '../../affiliations';
import { addMonths } from '../../calendar';
import { currentGovernment } from '../../constitution/rules';
import { companyIdFromPost } from '../../enterprises/queries';
import { interiorRegions } from '../../interior/security';
import { clamp } from '../../policies';
import { randomDraw } from '../../random';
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

export function availableForJudicialLead(state: GameState, person: PoliticalContact) {
  return !person.deceased && !isForeignContact(state, person) && person.age >= 18
    && !state.judicialCases?.some(row => row.lead.personId === person.id && activeJudicialCase(row));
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
  const cabinet = new Set(Object.values(state.civic.cabinet));
  const suspects = state.civic.contacts.filter(person => isAvailablePerson(person) && availableForJudicialLead(state, person)
    && !person.familyRole && !person.publicProfile?.categories.includes('jefes-estado')
    && (person.id === office || person.id === state.constitution.playerPersonId || person.postId || person.formerMinister)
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
    trace: .26 + .73 * judicialDraw(state, id + '/rastro'), references: company && !policeReport ? [{ kind: 'company', id: company }] : undefined };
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
      occurred: judicialDraw(state, id + '/hecho') < .39, trace: .37,
      reason: 'La Fiscalía admite a examen una comunicación sobre posibles irregularidades de financiación. La información necesita verificación independiente.' }];
  });
}
