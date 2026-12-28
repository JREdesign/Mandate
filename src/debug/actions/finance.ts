import { forPlayerNation } from './shared';
import { configureCredit, executeDebt, quoteDebt, type Request } from '../../game/finance/debt';
import { creditorIds, creditors, isAid, type Creditor } from '../../game/finance/credit';
import { post } from '../../game/finance/ledger';
import { illiquidPersonalAssetsUSD, personalBalanceUSD, startPersonalFinances } from '../../game/personalFinances';
import { advanceDebugCalendar, calendarBlock, nextClosure } from '../calendar';
import { done, number, option, select, unavailable, type DebugAction, type DebugContext } from '../types';

const usd = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const scenarioBalanceLimitUSD = Math.floor(Number.MAX_SAFE_INTEGER / 2);
const hasFinance = ({ state }: DebugContext) =>
  state.finance ? undefined : 'Esta campaña no tiene un libro de Hacienda.';

export const financeActions: DebugAction[] = [
  {
    id: 'patrimony.balance', category: 'Patrimonio', mode: 'Preparación', title: 'Cambiar saldo personal',
    description: 'Prepara la liquidez de una persona real de la campaña. Una multa y el sueldo se liquidan después en el cierre de Hacienda.',
    fields: ({ state }) => [
      select('person', 'Titular', state.civic.contacts.filter(person => !person.deceased).map(person =>
        option(person.id, person.id === state.constitution.playerPersonId ? `${person.name} · jugador` : person.name)),
        state.constitution.playerPersonId),
      select('operation', 'Operación', [option('fijar', 'Fijar saldo'), option('sumar', 'Añadir dinero'), option('retirar', 'Retirar dinero')], 'sumar'),
      number('amount', 'Importe (USD completos)', 0, scenarioBalanceLimitUSD, 10_000, true,
        'Este ajuste solo prepara el saldo privado. No es un cobro ni un pago público.'),
    ],
    run: ({ state }, { person, amount, operation }) => {
      const prepared = startPersonalFinances(state);
      const finance = prepared.personalFinances!;
      const old = personalBalanceUSD(prepared, person) ?? 0;
      const value = Number(amount);
      const balance = operation === 'fijar' ? value : operation === 'sumar' ? old + value : old - value;
      if (!Number.isSafeInteger(balance) || balance < 0 || balance > scenarioBalanceLimitUSD)
        return unavailable('El saldo debe ser positivo o cero y dejar margen para las liquidaciones posteriores.');
      const fixed = illiquidPersonalAssetsUSD(prepared, person);
      const aggregate = balance + fixed;
      if (!Number.isSafeInteger(aggregate)) return unavailable('El importe excede la precisión de la cuenta personal.');
      return done({ ...prepared, personalFinances: { ...finance, balancesUSD: { ...finance.balancesUSD, [person]: aggregate },
        ...(person !== prepared.constitution.playerPersonId && { illiquidUSD: { ...finance.illiquidUSD, [person]: fixed } }) } },
        `Saldo preparado: ${usd.format(balance)} USD.`);
    },
  },
  {
    id: 'finance.cash', category: 'Hacienda', mode: 'Preparación', title: 'Ajustar la caja del Tesoro',
    description: 'Prepara una tesorería con holgura o escasez. El ajuste queda identificado y cuadra con las entradas y salidas del libro ordinario.',
    unavailable: hasFinance,
    fields: ({ state }) => [number('cash', 'Caja final (miles de millones USD)', 0, Math.max(state.finance?.current.cash ?? 0, 100_000), 0,
      false, 'Saldo de caja tras el ajuste. Los ingresos tributarios y los préstamos conservan sus propios registros.')],
    run: ({ state }, { cash }) => {
      const delta = Number(cash) - forPlayerNation(state).treasury;
      if (!delta) return unavailable('La caja ya tiene ese saldo.');
      const next = post(state, [{ kind: delta > 0 ? 'ingreso' : 'gasto', item: 'Ajuste de caja de prueba',
        amount: Math.abs(delta), entity: 'Contrapartida de escenario' }]);
      return done(next, `Caja conciliada en ${usd.format(next.finance!.current.cash)} miles de millones USD.`);
    },
  },
  {
    id: 'finance.credit', category: 'Hacienda', mode: 'Preparación', title: 'Preparar restricciones de financiación',
    description: 'Configura la financiación automática y la confianza inicial que consulta cada acreedor. Los atrasos se reconocen al cerrar.',
    unavailable: hasFinance,
    fields: ({ state }) => [
      select('automatic', 'Financiación automática', [option('si', 'Activada'), option('no', 'Desactivada')], state.finance?.automatic ? 'si' : 'no'),
      number('limit', 'Límite mensual (% del PIB)', 0, 5, state.finance?.limit ?? 0),
      number('confidence', 'Confianza de los acreedores (0–100)', 0, 100, state.finance?.confidence ?? 78,
        false, 'Base de la oferta ordinaria y de la rehabilitación posterior tras cada cierre.'),
    ],
    run: ({ state }, { automatic, limit, confidence }) => {
      const next = configureCredit(state, automatic === 'si', Number(limit));
      if (next === state && ((automatic === 'si') !== state.finance!.automatic || Number(limit) !== state.finance!.limit))
        return unavailable('El Gobierno no tiene autoridad para alterar la financiación automática.');
      return done({ ...next, finance: { ...next.finance!, confidence: Number(confidence), creditAssessment:
        Number(confidence) === next.finance!.confidence ? next.finance!.creditAssessment : undefined } },
      'Condiciones preparadas. Las cotizaciones y el próximo cierre usarán la caja y la oferta vigentes.');
    },
  },
  {
    id: 'finance.debt', category: 'Hacienda', mode: 'Escenario', title: 'Realizar una operación de deuda',
    description: 'Usa la cotización y los pagos reales del Tesoro para emitir, amortizar o liquidar obligaciones.',
    unavailable: hasFinance,
    fields: ({ state }, { operation = 'emisión', debt }) => {
      const loans = state.finance?.debts.filter(row => row.principal > 0 || operation === 'liquidación' && row.unpaid > 0) ?? [];
      const repay = operation === 'liquidación' || operation === 'amortización';
      return [
        select('operation', 'Operación', ['emisión', 'amortización', 'liquidación', 'refinanciación', 'asistencia'].map(id => option(id)), 'emisión'),
        ...(operation !== 'emisión' && operation !== 'asistencia' ? [select('debt', 'Préstamo', loans.map(row =>
          option(row.id, `${creditors[row.creditor as Creditor]?.name ?? row.creditor} · ${usd.format(row.principal)} mil M USD · ${row.id}`)))] : []),
        ...(!repay ? [select('creditor', 'Acreedor', creditorIds.filter(id => isAid(id) === (operation === 'asistencia'))
          .map(id => option(id, creditors[id].name)), operation === 'asistencia' ? 'fondo' : 'nacional')] : []),
        ...(operation !== 'liquidación' ? [number('amount', 'Importe (miles de millones USD)', .000001, 100_000,
          Math.max(.000001, operation === 'refinanciación' ? loans.find(row => row.id === debt)?.principal ?? 1 : 1))] : []),
      ];
    },
    run: ({ state }, { operation, creditor, amount, debt }) => {
      const loan = state.finance!.debts.find(row => row.id === debt);
      const kind = operation as Request['kind'];
      const request: Request = { kind, debtId: debt, creditor: (creditor ?? loan?.creditor) as Creditor,
        amount: kind === 'liquidación' ? loan!.principal : Number(amount) };
      const quote = quoteDebt(state, request);
      if (quote.error) return unavailable(quote.error);
      return done(executeDebt(state, request), `El Tesoro ha registrado la operación de ${kind}.`);
    },
  },
  {
    id: 'finance.close', category: 'Hacienda', mode: 'Escenario', title: 'Llegar al próximo cierre financiero',
    description: 'Procesa el calendario hasta el próximo día de cierre. Comprueba en Hacienda los cobros, gastos, atrasos, sueldo y multas.',
    unavailable: context => hasFinance(context) ?? calendarBlock(context.state),
    run: (context, _, controls) => advanceDebugCalendar(context, nextClosure(context.state.currentDate), controls),
  },
];
