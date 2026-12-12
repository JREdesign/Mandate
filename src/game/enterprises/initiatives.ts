import { canActPublicly, canExerciseExecutive } from '../constitution/rules';
import { ACTIVITY_BY_ID } from '../economy/activities';
import { contactRole } from '../characters';
import { isAvailablePerson } from '../appointments';
import { addMonths } from '../calendar';
import type { Initiative, InitiativeObservation, InitiativeObjective, InitiativeStatus } from '../initiativeTypes';
import { groupExplanation } from '../opinions';
import type { GameState, NewsReference } from '../types';
import { businessTerritory, companyDirector, companyFigures, featuredCompanies } from './queries';

type BusinessObjective = Extract<InitiativeObjective, { kind: 'company' | 'sector-business' }>;

function offer(objective: BusinessObjective, reference: NewsReference, data: Omit<InitiativeObservation, 'situationId' | 'objective' | 'references' | 'action'>): InitiativeObservation {
  return { ...data, objective, situationId: reference.id + '/' + objective.signal, references: [reference], action: { kind: 'reference', reference } };
}

export function businessInitiatives(state: GameState): InitiativeObservation[] {
  if (!state.enterprises || !canExerciseExecutive(state)) return [];
  const signals: InitiativeObservation[] = [];
  for(const company of Object.values(state.enterprises.companies)) {
    const p=company.establishment;
    if(!p||company.status==='cerrada'||(p.stage!=='interés' && p.delays<2)||p.budget<.15) continue;
    const entry=!p.opened;
    const signal=offer({kind:'company',id:company.id,signal:entry?'entry':'retention'},{kind:'company',id:company.id},{
      kind:'negociación',title:company.name+' solicita una reunión sobre '+(entry?'su implantación':'su continuidad'),priority:78,persistence:1,
      summary:entry?'La dirección solicita estudiar una ayuda para instalarse en '+company.headquarters.locality+'. La propuesta es privada y todavía no garantiza la apertura.':
        'Tras varios cierres difíciles, la dirección quiere revisar las condiciones de financiación y empleo antes de reconsiderar su presencia.',
      facts:[{label:'Proyecto',value:p.budget*1000,unit:'M USD'},{label:'Ejecutado',value:p.spent*1000,unit:'M USD'}]});
    signal.references.push({kind:'region',id:company.headquarters.regionId},{kind:'nation',id:company.originNationId!});
    signals.push(signal);
  }
  for (const company of featuredCompanies(state)) {
    const figures = companyFigures(state, company);
    const history = company.history.monthly;
    const before = history.at(-5);
    const growth = figures.valueAdded / Math.max(.001, before?.valueAdded ?? figures.valueAdded) - 1;
    const reference = { kind: 'company', id: company.id } as const;
    if (company.status === 'en dificultades' || (figures.profit < 0 && figures.cash < figures.annualSales * .05)) {
      signals.push(offer({ kind: 'company', id: company.id, signal: 'liquidity' }, reference, {
        kind: 'petición', title: company.name + ' solicita una reunión sobre financiación', priority: 64 + Math.min(7, company.badMonths), persistence: 2,
        summary: 'La dirección advierte de pérdidas y de una reserva de caja insuficiente para asumir nueva inversión. Solicita discutir alternativas de financiación.',
        facts: [{ label: 'Tesorería', value: figures.cash * 1000, unit: 'M USD' }, { label: 'Beneficio mensual', value: figures.profit * 1000, unit: 'M USD' }],
      }));
    } else if (before && growth > .024 && figures.investment > .002) {
      signals.push(offer({ kind: 'company', id: company.id, signal: 'growth' }, reference, {
        kind: 'oportunidad', title: company.name + ' plantea ampliar su actividad', priority: 56 + Math.min(9, growth * 95), persistence: 2,
        summary: 'El crecimiento sostenido y la inversión ejecutada permiten estudiar una ampliación. La dirección solicita revisar el acceso a personal, insumos y financiación.',
        facts: [{ label: 'Variación del VAB en cuatro meses', value: growth * 100, unit: '%' }, { label: 'Inversión del último cierre', value: figures.investment * 1000, unit: 'M USD' }],
      }));
    } else if (figures.employment >= 150 && figures.availableInputs < .65) {
      signals.push(offer({ kind: 'company', id: company.id, signal: 'supply' }, reference, {
        kind: 'advertencia', title: company.name + ' advierte de dificultades de abastecimiento', priority: 58 + (1 - figures.availableInputs) * 16, persistence: 3,
        summary: 'El acceso a insumos limita el rendimiento actual. La empresa solicita revisar el abastecimiento de su actividad.',
        facts: [{ label: 'Cobertura observada de insumos', value: figures.availableInputs * 100, unit: '%' }, { label: 'Empleo', value: figures.employment, unit: 'puestos' }],
      }));
    }
  }
  if (canActPublicly(state.constitution.provisions, 'sindicato')) {
    for (const union of Object.values(state.civic.sectorUnions ?? {})) {
      const approval = groupExplanation(state, union.id).value;
      const observed = businessTerritory(state, { activityId: union.activityId });
      const pressure = 100 - state.civic.satisfaction.empleo;
      if (approval >= 57 && pressure < 55 && observed.staffing >= .9) continue;
      signals.push(offer({ kind: 'sector-business', activityId: union.activityId, signal: 'employment' }, { kind: 'organization', id: union.id }, {
        kind: 'reivindicación', title: union.name + ' reclama garantías de empleo', priority: 49 + pressure * .17 + Math.max(0, 50 - approval) * .28, persistence: 2,
        summary: 'La representación sindical solicita discutir la continuidad del empleo y la cobertura de puestos de la actividad.',
        facts: [{ label: 'Plantilla del sector', value: observed.employment, unit: 'personas' }, { label: 'Cobertura de puestos', value: observed.staffing * 100, unit: '%' }],
      }));
    }
  }
  const regions = Object.entries(state.enterprises.cells);
  const strongest = regions.flatMap(([regionId, cells]) => Object.entries(cells).flatMap(([id, cell]) =>
    cell.growthMonths >= 5 && cell.balance.investment > .006 ? [{ regionId, id, investment: cell.balance.investment }] : []))
    .sort((a, b) => b.investment - a.investment).slice(0, 3);
  for (const candidate of strongest) {
    const activity = ACTIVITY_BY_ID[candidate.id];
    signals.push(offer({ kind: 'sector-business', activityId: candidate.id, regionId: candidate.regionId, signal: 'investment' },
      { kind: 'economic-activity', id: candidate.regionId + '/' + candidate.id }, { kind: 'recomendación', priority: 54, persistence: 3,
        title: 'Revisión de la capacidad de ' + activity.name,
        summary: 'La cartera competente señala una oportunidad tras varios cierres de crecimiento e inversión ejecutada. Propone evaluar la capacidad regional.',
        facts: [{ label: 'Inversión del último cierre', value: candidate.investment * 1000, unit: 'M USD' }],
      }));
  }
  return signals;
}

export function businessInitiativeIssuers(state: GameState, observation: InitiativeObservation) {
  const objective = observation.objective;
  if (objective.kind !== 'company' && objective.kind !== 'sector-business') return [];
  const represented = observation.references[0];
  const company = objective.kind === 'company' ? state.enterprises?.companies[objective.id] : undefined;
  const ministryId = objective.kind === 'sector-business' && objective.signal === 'investment' ? ACTIVITY_BY_ID[objective.activityId].ministry : undefined;
  const person = company ? companyDirector(state, company) : ministryId
    ? state.civic.contacts.find(contact => contact.id === state.civic.cabinet[ministryId])
    : state.civic.contacts.find(contact => contact.kind === 'social' && contact.affiliationId === represented.id);
  return isAvailablePerson(person) ? [{ person, scopeId: ministryId ?? represented.id, actor: { personId: person.id, name: person.name,
    post: contactRole(state.civic, person), ministryId, represented } }] : [];
}

export function reviewBusinessInitiative(state: GameState, entry: Initiative, goal: BusinessObjective): { status: InitiativeStatus; reason?: string } {
  if (goal.kind === 'company') {
    const company = state.enterprises?.companies[goal.id];
    if (!company || company.status === 'cerrada') return { status: 'retirada', reason: 'Ha cesado la actividad de la empresa.' };
    const figures = companyFigures(state, company);
    if(goal.signal==='entry' && company.establishment?.opened) return {status:'resuelta',reason:'La empresa ha iniciado su actividad.'};
    if(goal.signal==='retention' && !company.establishment?.delays) return {status:'resuelta',reason:'La empresa ha recuperado su viabilidad.'};
    if(goal.signal==='entry' && company.establishment?.spent && state.currentDate<addMonths(entry.date,24)) return {status:'en ejecución',reason:'Inversión en curso.'};
    if (goal.signal === 'liquidity' && figures.cash > figures.annualSales * .075 && figures.profit > 0) return { status: 'resuelta', reason: 'El cierre acredita liquidez y beneficio suficientes.' };
    if (goal.signal === 'supply' && figures.availableInputs >= .85) return { status: 'resuelta', reason: 'La disponibilidad de insumos se ha recuperado.' };
    if (goal.signal === 'growth' && state.enterprises?.measures.some(measure => !measure.cancelled && 'companyId' in measure.target
      && measure.target.companyId === company.id && measure.date >= entry.date && (measure.delivered ?? 0) > 0))
      return { status: 'en ejecución', reason: 'La intervención empresarial registra desembolsos ejecutados.' };
  } else {
    if (goal.signal === 'employment' && !canActPublicly(state.constitution.provisions, 'sindicato')) return { status: 'retirada', reason: 'La representación sindical ha perdido la capacidad de actuar públicamente.' };
    if (goal.signal === 'employment' && state.civic.satisfaction.empleo >= 62 && businessTerritory(state, goal).staffing >= .93)
      return { status: 'resuelta', reason: 'Los datos de empleo y satisfacción acreditan una mejora.' };
    if (goal.regionId && state.enterprises?.measures.some(measure => !measure.cancelled && 'regionId' in measure.target
      && measure.target.regionId === goal.regionId && measure.target.activityId === goal.activityId && measure.date >= entry.date && (measure.delivered ?? 0) > 0))
      return { status: 'en ejecución', reason: 'La inversión regional registra trabajo ejecutado.' };
  }
  return state.currentDate >= addMonths(entry.date, 12) ? { status: 'caducada', reason: 'Se agotó el plazo de seguimiento.' } : { status: entry.status };
}
