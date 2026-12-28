import { addMonths } from '../../game/calendar';
import { PROPERTY_CATEGORIES, PROPERTY_CATEGORY_IDS } from '../../game/estate/catalog';
import { ECONOMIC_POSITIONS, economicPositionExampleUSD, openingIlliquidUSD } from '../../game/estate/economics';
import { buyProperty, offerCategory } from '../../game/estate/market';
import { marketQuarter } from '../../game/estate/offers';
import { estateTotals, startPersonalFinances } from '../../game/personalFinances';
import { advanceDebugCalendar, calendarBlock } from '../calendar';
import { done, option, select, unavailable, type DebugAction } from '../types';

const usd = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });

export const estateActions: DebugAction[] = [
  {
    id: 'patrimony.offer', category: 'Patrimonio', mode: 'Escenario', title: 'Consultar o comprar una oferta',
    description: 'Selecciona una oferta del mercado vigente por categoría y prueba la compra con las validaciones ordinarias.',
    fields: ({ state }, { category = 'inmuebles' }) => {
      const offers = state.personalFinances?.market.offers.filter(row => offerCategory(row) === category) ?? [];
      return [
        select('category', 'Categoría', PROPERTY_CATEGORY_IDS.map(id => option(id, PROPERTY_CATEGORIES[id].label)), 'inmuebles'),
        select('offer', 'Oferta vigente', offers.map(row => option(row.id, `${row.name} · ${row.location.name} · ${usd.format(row.priceUSD)} USD`))),
        select('operation', 'Operación', [option('consulta', 'Consultar'), option('compra', 'Comprar con liquidez personal')], 'consulta'),
      ];
    },
    run: ({ state }, { offer, operation }) => {
      const row = state.personalFinances?.market.offers.find(item => item.id === offer);
      if (!row) return unavailable('La oferta ya no está disponible.');
      if (operation === 'consulta') return done(state, `${row.name} · ${row.location.name} · ${usd.format(row.priceUSD)} USD.`);
      const purchase = buyProperty(state, state.constitution.playerPersonId, row.id);
      return purchase.ok ? done(purchase.state, `Adquisición registrada: ${row.name}.`)
        : unavailable('reason' in purchase ? purchase.reason : 'No se pudo completar la adquisición.');
    },
  },
  {
    id: 'patrimony.period', category: 'Patrimonio', mode: 'Escenario', title: 'Llegar a una revisión de patrimonio',
    description: 'Avanza por el calendario ordinario hasta la siguiente renovación del mercado o valoración anual.',
    unavailable: ({ state }) => calendarBlock(state),
    fields: () => [select('period', 'Revisión', [option('quarter', 'Próximo trimestre del mercado'), option('year', 'Próxima valoración anual')], 'quarter')],
    run: (context, { period }, controls) => {
      const date = context.state.currentDate;
      const target = period === 'year' ? addMonths(date.slice(0, 4) + '-01-01', 12) : addMonths(marketQuarter(date), 3);
      return advanceDebugCalendar(context, target, controls);
    },
  },
  {
    id: 'patrimony.position', category: 'Patrimonio', mode: 'Preparación', title: 'Preparar una posición económica',
    description: 'Prepara el saldo agregado de una personalidad para comprobar su nivel cualitativo en la ficha.',
    fields: ({ state }) => [
      select('person', 'Personalidad', state.civic.contacts.filter(person => !person.deceased && person.id !== state.constitution.playerPersonId)
        .map(person => option(person.id, person.name))),
      select('level', 'Posición económica', ECONOMIC_POSITIONS.map((label, index) => option(String(index), label)), '2'),
    ],
    run: ({ state }, { person, level }) => {
      const existing = state.civic.contacts.find(row => row.id === person);
      if (!existing) return unavailable('La personalidad no está disponible.');
      const next = startPersonalFinances(state);
      const { propertyUSD, obligationsUSD } = estateTotals(next, person);
      const target = economicPositionExampleUSD(existing.nationId ?? next.playerNationId, Number(level));
      const aggregate = target + obligationsUSD - propertyUSD;
      if (!Number.isSafeInteger(aggregate) || aggregate < 0) return unavailable('Los bienes y obligaciones actuales impiden alcanzar ese nivel con el saldo.');
      const finances = next.personalFinances!;
      return done({ ...next, personalFinances: { ...finances, balancesUSD: { ...finances.balancesUSD, [person]: aggregate },
        illiquidUSD: { ...finances.illiquidUSD, [person]: openingIlliquidUSD(existing, aggregate) } } },
        `${existing.name} · posición preparada: ${ECONOMIC_POSITIONS[Number(level)]}.`);
    },
  },
];
