import { useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, HandCoins, LifeBuoy, RefreshCw, ShieldCheck } from 'lucide-react';
import { creditors, representedCreditor, type Creditor } from '../game/finance/credit';
import type { Request } from '../game/finance/debt';
import { financeMeetingActions, negotiableDebts, negotiationQuote, type FinanceConfirmation, type FinanceMeetingAction,
  type NegotiatedQuote } from '../game/finance/negotiation';
import type { GameState, PoliticalContact } from '../game/types';
import { meetingActionCost, meetingUnavailable } from '../game/meetings';
import { PersonalityPortraitButton } from './ContactPortrait';
import { annualRate, debtDate, DebtMoney, debtTitle, DebtValue, signedNumber } from './DebtFacts';
import { quantity, usd } from './IndicatorCharts';
import { TreasuryDialog } from './TreasuryDialog';
import { exactUsd } from './treasuryFigures';
import './treasuryDebt.css';

export const negotiationIcons = {
  'solicitar-préstamo': ArrowDownToLine, 'devolver-parte': ArrowUpFromLine, 'liquidar-préstamo': ShieldCheck,
  'refinanciar-préstamo': RefreshCw, 'negociar-asistencia': LifeBuoy,
};

function RateFactors({ quote }: { quote: NegotiatedQuote }) {
  const { base, confidencePremium, spread, personal, relationship, floor } = quote.terms.rateFactors;
  return <>
    <span className="treasury-tooltip-row">Tipo de partida <b>{quantity(base, 2)} %</b></span>
    <span className="treasury-tooltip-row">Confianza ({quantity(quote.terms.confidence, 2)} / 100) <b>{signedNumber(confidencePremium)} pp</b></span>
    <span className="treasury-tooltip-row">Diferencial de la entidad <b>{signedNumber(spread)} pp</b></span>
    {relationship !== undefined && <span className="treasury-tooltip-row">Relación con la entidad ({quantity(relationship)} / 100) <b>{signedNumber(personal)} pp</b></span>}
    <span className="tooltip-copy">El interés ofrecido no puede bajar del {quantity(floor, 2)} % anual.</span>
  </>;
}

function offerLimitReason(quote: NegotiatedQuote, request: Request) {
  const { terms } = quote;
  if (request.grant) return `El Fondo cubre hasta los atrasos reconocidos, con un tope del ${quantity(quote.grantCap * 100 / terms.gdp, 2)} % del PIB (${exactUsd(quote.grantCap)}).`;
  if (request.kind === 'asistencia' && terms.assistanceShare !== undefined) {
    return `Esta entidad puede prestar, como máximo, una cantidad equivalente al ${quantity(terms.assistanceShare * 100, 2)} % del PIB anual de referencia.`;
  }
  if (request.kind === 'amortización') return 'La caja disponible y el principal pendiente determinan cuánto puedes devolver.';
  return <>
    <span className="tooltip-copy">El importe que puede ofrecer la entidad depende de los ingresos del Estado, de su deuda, de la confianza y de los préstamos ya recibidos este mes.</span>
    <span className="treasury-tooltip-row">Ingresos anualizados <b>{exactUsd(terms.receipts)}</b></span>
    <span className="treasury-tooltip-row">Principal pendiente <b>{exactUsd(terms.outstanding)}</b></span>
    <span className="treasury-tooltip-row">Emitido este mes <b>{exactUsd(terms.issued)}</b></span>
    <span className="treasury-tooltip-row">Margen por ingresos y deuda <b>{exactUsd(terms.headroom)}</b></span>
    <span className="treasury-tooltip-row">Margen mensual de crédito <b>{exactUsd(terms.liquidity)}</b></span>
    <span className="tooltip-copy">{terms.sampleMonths ? `Estimación anual a partir de las cuentas de ${terms.sampleMonths} ${terms.sampleMonths === 1 ? 'mes reciente contabilizado' : 'meses recientes contabilizados'}.` : 'Ingresos aproximados según la proporción respecto al PIB prevista al comienzo de la campaña.'}
      {request.kind === 'refinanciación' && ' El nuevo préstamo sustituye el principal que se devuelve.'}</span>
  </>;
}

function OfferedTerms({ quote, refinancing }: { quote: NegotiatedQuote; refinancing: boolean }) {
  const old = refinancing ? quote.before : undefined;
  const duration = `${quote.term} meses`;
  const durationCause = quote.terms.assistanceShare !== undefined ? 'Plazo establecido para el préstamo de asistencia.'
    : `El plazo que ofrece la entidad depende de la confianza actual en el país (${quantity(quote.terms.confidence, 2)} sobre 100).`;
  const rate = <DebtValue label="Tipo de interés" detail={<RateFactors quote={quote} />}>{annualRate(quote.rate)}</DebtValue>;
  return <>
    {old ? <div className="negotiation-compare">
      <section><h3>Préstamo actual</h3><dl>
        <DebtValue label="Tipo de interés" detail="Interés anual fijo del préstamo que se quiere sustituir.">{annualRate(old.rate)}</DebtValue>
        <DebtValue label="Último vencimiento" detail="Fecha de devolución final del contrato vigente.">{debtDate(old.due)}</DebtValue>
      </dl></section>
      <section><h3>Nueva oferta</h3><dl>
        {rate}<DebtValue label="Plazo de devolución" detail={durationCause}>{duration}</DebtValue>
        {quote.maturity && <DebtValue label="Último vencimiento" detail="Fecha en que termina el plazo para devolver el importe del nuevo préstamo.">{debtDate(quote.maturity)}</DebtValue>}
      </dl></section>
    </div> : <dl className="negotiation-terms">{rate}<DebtValue label="Plazo de devolución" detail={durationCause}>{duration}</DebtValue>
      {quote.maturity && <DebtValue label="Vencimiento" detail="Fecha en que se devolverá el principal si se mantiene el contrato hasta el final.">{debtDate(quote.maturity)}</DebtValue>}
    </dl>}
    {old && old.unpaid > 0 && <p className="treasury-quiet">Quedarán {usd(old.unpaid)} en intereses atrasados del préstamo anterior.</p>}
  </>;
}

export function DebtNegotiation({ state, person, action, meetingId, confirm, onClose, onProfile, profileOpen }: {
  state: GameState; person: PoliticalContact; action: FinanceMeetingAction; meetingId: string;
  confirm: (confirmation: FinanceConfirmation) => string | undefined; onClose: () => void; onProfile: (id: string) => void; profileOpen?: boolean;
}) {
  const creditor = representedCreditor(state, person.id);
  const { title, kind } = financeMeetingActions[action];
  const [selectedId, setSelectedId] = useState<string>();
  const [grant, setGrant] = useState(false);
  const [enteredAmount, setAmount] = useState<string>();
  const [message, setMessage] = useState('');
  const debts = creditor ? negotiableDebts(state, creditor, action) : [];
  const debt = selectedId === undefined ? debts[0] : debts.find(item => item.id === selectedId);
  const full = kind === 'liquidación';
  const refinancing = kind === 'refinanciación';
  const hasNewTerms = kind !== 'amortización' && !full && !grant;
  const requiresDebt = full || refinancing || kind === 'amortización';
  const draft: Request | undefined = creditor && { kind, creditor, amount: full ? debt?.principal ?? 0 : 0, debtId: debt?.id, grant };
  const initialQuote = draft && enteredAmount === undefined ? negotiationQuote(state, person.id, action, draft) : undefined;
  const suggested = Math.min(1, initialQuote?.limit ?? 0, kind === 'amortización' ? (debt?.principal ?? 0) / 2 : Infinity);
  const amountText = enteredAmount ?? (suggested > 0 ? String(Math.floor(suggested * 1e6) / 1000) : '');
  const request = draft && { ...draft, amount: full ? draft.amount : Number(amountText) / 1000 };
  const quote = request && negotiationQuote(state, person.id, action, request);
  const available = !!quote && !quote.restriction && (quote.limit > 0 || full);
  const unavailable = meetingUnavailable(state, person, action);
  const preview = available && request && quote && !quote.error && !unavailable ? { action, meetingId, request, quote } : undefined;
  const transferLabel = grant ? 'Ayuda que entra en caja' : refinancing ? 'Principal que se sustituye'
    : full || kind === 'amortización' ? 'Principal que se devuelve' : 'Fondos que recibe el Tesoro';
  const transferDetail = grant ? 'Esta ayuda entra en las arcas públicas como ingreso y puede utilizarse para atender pagos atrasados.'
    : refinancing ? 'El nuevo préstamo cubrirá esta parte del importe que todavía se debe por el préstamo elegido.'
      : full || kind === 'amortización' ? 'La Tesorería paga esta parte del principal a la entidad acreedora.'
        : 'El dinero entra en las arcas y el Estado adquiere una deuda por ese mismo importe.';
  const error = message || unavailable || quote?.error || (!quote ? 'El representante ya no puede tramitar esta actuación.' : '');
  const reset = () => { setMessage(''); setAmount(undefined); };
  return <TreasuryDialog title={title} subtitle={creditor && creditors[creditor].name} icon={negotiationIcons[action]} closeLabel="Cerrar negociación" onClose={onClose}
    className="treasury-negotiation" suspended={profileOpen} footer={<>
      <button type="button" className="treasury-action" onClick={onClose}>Volver a la reunión</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!preview} onClick={() => {
        if (!preview) return;
        const failure = confirm(preview);
        if (failure) setMessage(failure);
        else onClose();
      }}><HandCoins size={17} aria-hidden="true" />Confirmar operación · {meetingActionCost(action)} puntos</button>
    </>}>
    <div className="negotiation-body">
      <div className="negotiation-person"><PersonalityPortraitButton className="creditor-portrait" person={person} state={state} onOpen={onProfile} />
        <strong>{person.name}</strong></div>
      {requiresDebt && <section aria-label="Obligación que se quiere negociar">
        <h3>Elige el préstamo</h3>
        {debts.length ? <div className="negotiation-obligations">{debts.map(item => <button key={item.id} type="button" className="negotiation-choice"
          aria-pressed={item.id === debt?.id} onClick={() => { setSelectedId(item.id); reset(); }}>
          <span><strong>{debtTitle(item)}</strong><small>{debtDate(item.start)}{refinancing ? ` · ${creditors[item.creditor as Creditor]?.name ?? 'Entidad acreedora'}` : ''}</small></span>
          <b>{usd(item.principal + (full ? item.unpaid : 0))}</b>
        </button>)}</div> : <p className="treasury-quiet">No hay préstamos pendientes para esta actuación.</p>}
      </section>}
      {kind === 'asistencia' && creditor === 'fondo' && <div className="treasury-periods" role="group" aria-label="Modalidad de asistencia">
        <button type="button" className="treasury-action" aria-pressed={!grant} onClick={() => { setGrant(false); reset(); }}>Préstamo de emergencia</button>
        <button type="button" className="treasury-action" aria-pressed={grant} onClick={() => { setGrant(true); reset(); }}>Ayuda sin devolución</button>
      </div>}
      {quote && request && <>
        {!full && !quote.restriction && <div className="negotiation-amount">
          <label className="debt-amount">{kind === 'amortización' ? 'Principal a devolver' : refinancing ? 'Importe a refinanciar' : 'Importe solicitado'}
            <input type="number" min={0} step="any" value={amountText} onChange={event => { setAmount(event.target.value); setMessage(''); }} /> M USD</label>
          <dl><DebtValue label="Límite disponible" detail={<>{exactUsd(quote.limit)}. {offerLimitReason(quote, request)}</>}>{usd(quote.limit)}</DebtValue></dl>
        </div>}
        {full && debt && <dl className="negotiation-terms">
          <DebtMoney label="Principal pendiente" amount={debt.principal} description="Importe que todavía falta por devolver del préstamo, sin contar intereses." />
          {quote.interest > 0 && <DebtMoney label="Intereses pendientes" amount={quote.interest} description="Intereses acumulados de meses anteriores que deben pagarse al mismo tiempo que se devuelve el préstamo." />}
          <DebtMoney label="Pago total" amount={request.amount + quote.interest} description="Suma del principal y los intereses pendientes." />
        </dl>}
        {hasNewTerms && available && <OfferedTerms quote={quote} refinancing={refinancing} />}
        {preview && <section className="negotiation-impact" aria-label="Consecuencias para las arcas públicas">
          <h3>Al confirmar</h3>
          <dl>
            {!full && <DebtMoney label={transferLabel} amount={request.amount} description={transferDetail} />}
            <DebtMoney label="Dinero en caja" amount={quote.cashAfter} description={`Las arcas disponen ahora de ${exactUsd(state.finance!.current.cash)}. Esta operación supondrá un cambio inmediato de ${exactUsd(quote.delta)} en los fondos disponibles.`} />
            <DebtMoney label="Deuda pendiente" amount={quote.debtAfter} description={`El Estado debe ahora ${exactUsd(state.finance!.current.debt)}, sin contar intereses. La operación cambiará esa deuda en ${exactUsd(quote.debtDelta)}.`} />
            {hasNewTerms && <DebtMoney label="Intereses hasta el vencimiento" amount={quote.cost} description="Estimación con el principal inicial y el plazo ofertado. Devolver antes una parte del préstamo cambia el coste." />}
          </dl>
          {refinancing && <p className="treasury-quiet">El préstamo nuevo cubre una devolución por el mismo importe.</p>}
          {grant && <p className="treasury-quiet">La ayuda se registra como ingreso y queda disponible en caja.</p>}
        </section>}
      </>}
      {error && <p className="negotiation-message" role="status">{error}</p>}
    </div>
  </TreasuryDialog>;
}
