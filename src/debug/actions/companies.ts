import { ACTIVITY_BY_ID } from '../../game/economy/activities';
import { addDemandImpulse } from '../../game/economy/model';
import { enactBusinessIntervention, evaluateBusinessIntervention, INSTRUMENT_LABELS } from '../../game/enterprises/interventions';
import { businessInitiativeIssuers, businessInitiatives } from '../../game/enterprises/initiatives';
import { featuredCompanies } from '../../game/enterprises/queries';
import type { BusinessRequest } from '../../game/enterprises/types';
import { communicateObservedInitiative } from '../../game/initiatives';
import { done, number, option, select, unavailable, type DebugAction } from '../types';

const ownership = ['comprar', 'vender', 'nacionalizar', 'privatizar'] as const;

export const companyActions: DebugAction[] = [
  {
    id: 'companies.conditions', category: 'Empresas', mode: 'Preparación', title: 'Preparar dificultades o recuperación empresarial',
    description: 'Prepara la caja de la empresa y un impulso de demanda para su sector. Los beneficios, empleo y dificultades se revisan al cerrar.',
    fields: ({ state }, { company }) => {
      const companies = featuredCompanies(state);
      const selected = companies.find(row => row.id === company);
      return [select('company', 'Empresa', companies.map(row => option(row.id, row.name))),
        number('cash', 'Caja de la empresa (miles de millones USD)', 0, 100_000, selected?.balance.cash ?? 0),
        number('demand', 'Impulso de demanda sectorial (puntos)', -6, 6, -4, false, 'Afecta también al resto de empresas de su sector.')];
    },
    run: ({ state }, { company, cash, demand }) => {
      const enterprises = state.enterprises!;
      const old = enterprises.companies[company];
      const economy = state.territorialEconomy;
      const sector = ACTIVITY_BY_ID[old.activityId]?.sector;
      if (!economy || !sector) return unavailable('La empresa no tiene una actividad territorial simulada.');
      const updated = { ...old, balance: { ...old.balance, cash: Number(cash) } };
      return done({ ...state, territorialEconomy: addDemandImpulse(economy, Number(demand), sector),
        enterprises: { ...enterprises, companies: { ...enterprises.companies, [company]: updated } } },
      'Condiciones preparadas. El cierre empresarial revisará sus cuentas y las oportunidades de iniciativa.');
    },
  },
  {
    id: 'companies.ownership', category: 'Empresas', mode: 'Escenario', title: 'Tramitar un cambio de titularidad',
    description: 'Usa el evaluador de empresa y Hacienda para registrar operaciones de propiedad admitidas por el marco vigente.',
    fields: ({ state }, { instrument = 'comprar' }) => [
      select('company', 'Empresa', featuredCompanies(state).map(row => option(row.id, row.name))),
      select('instrument', 'Instrumento', ownership.map(id => option(id, INSTRUMENT_LABELS[id])), 'comprar'),
      ...(instrument === 'comprar' || instrument === 'vender' ? [number('amount', 'Participación (puntos porcentuales)', .01, 100, 5)] : []),
    ],
    run: ({ state }, { company, instrument, amount }) => {
      const request: BusinessRequest = { target: { companyId: company }, instrument: instrument as BusinessRequest['instrument'],
        amount: amount === undefined ? undefined : Number(amount) };
      const quote = evaluateBusinessIntervention(state, request);
      const next = enactBusinessIntervention(state, request);
      return next === state ? unavailable(quote.error || 'El evaluador empresarial no admite ese cambio.')
        : done(next, 'Cambio de titularidad registrado en la empresa y en el libro de Hacienda.');
    },
  },
  {
    id: 'companies.initiative', category: 'Empresas', mode: 'Acontecimiento', title: 'Comunicar una iniciativa empresarial',
    description: 'Una dirección comunica ahora una señal real de financiación, suministro, crecimiento o implantación.',
    fields: ({ state }) => [select('observation', 'Situación observada', businessInitiatives(state).filter(row =>
      row.objective.kind === 'company' && businessInitiativeIssuers(state, row).length > 0).map(row => option(row.situationId, row.title)))],
    run: ({ state }, { observation }) => {
      const observed = businessInitiatives(state).find(row => row.situationId === observation)!;
      const issuer = businessInitiativeIssuers(state, observed)[0];
      const next = communicateObservedInitiative(state, observed, issuer);
      return next === state ? unavailable('La dirección ya trató la situación o su canal está en recuperación.')
        : done(next, 'La solicitud consta en Mensajes privados y en el registro común de iniciativas.');
    },
  },
];
