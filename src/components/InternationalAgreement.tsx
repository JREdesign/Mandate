import { useEffect, useRef, useState } from 'react';
import { ArrowRight, CalendarDays, Handshake, Truck, UserRound } from 'lucide-react';
import { daysBetween, formatCalendarDateShort } from '../game/calendar';
import { formatSpanishMonthLong } from '../game/concepts';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { contractBenchmark, productUnit } from '../game/diplomacy/agreements';
import { internationalAgreementById } from '../game/diplomacy/scenario';
import { terminateInternational } from '../game/diplomacy/treaties';
import { openTradeAgreement } from '../game/exchange/agreementRecords';
import { agreementLabels, isSanction, productName, tradePolicyReason } from '../game/exchange/policy';
import type { Agreement, DeliveryReceipt, DeliveryTerms } from '../game/exchange/types';
import { foreignExecutive } from '../game/foreignLeaders';
import type { GameState, Nation, NewsReference } from '../game/types';
import { ContactPortrait, PersonalityPortraitButton } from './ContactPortrait';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { NationFlag } from './NationFlag';
import { NationReference } from './NationReference';
import type { FinanceUpdate } from './PublicFinance';
import { commodityAmount } from './ResourcePanels';
import { TradeFigure, tradePercent } from './TradeProduct';
import { TradeSanctionOutcome } from './TradeSanctionReadings';
import './internationalAgreement.css';

const receiptReasons: Record<NonNullable<DeliveryReceipt['reason']>, string> = {
  restriccion: 'Una restricción comercial impidió o redujo la entrega.',
  oferta: 'El proveedor tenía menos producto disponible para la venta.',
  demanda: 'El comprador necesitó o pudo absorber una cantidad menor.',
  acceso: 'La ruta no tenía capacidad suficiente para completar la entrega.',
};

const usd = (amount: number) => `${quantity(amount / 1e6, 2)} M USD`;
const amount = (quantityValue: number, unit?: string) => unit ? commodityAmount(quantityValue, unit)
  : `${quantity(quantityValue, 3)} M USD de referencia`;

export function agreementName(deal: Agreement) {
  const product = productName(deal.product)?.toLocaleLowerCase('es') ?? 'mercancías';
  if (deal.contract) return `${deal.contract.direction === 'importacion' ? 'Importación' : 'Exportación'} de ${product}`;
  return deal.inherited ? 'Tratado del Atlántico Norte' : agreementLabels[deal.kind];
}

function agreementStatus(state: GameState, deal: Agreement) {
  if (!deal.accepted) return 'Sin respaldo';
  if (deal.cancelled) return deal.termination === 'renovacion' ? 'Sustituido' : 'Terminado';
  if (deal.end <= state.currentDate) return 'Vencido';
  if (deal.effective > state.currentDate) return 'Pendiente de entrada en vigor';
  return 'Vigente';
}

function Signatures({ state, deal, onReference }: {
  state: GameState; deal: Agreement; onReference?: (reference: NewsReference) => void;
}) {
  if (!deal.signedBy) return null;
  const signers = [
    { id: deal.signedBy.domestic, country: state.nations[state.playerNationId]?.name },
    { id: deal.signedBy.foreign, country: state.nations[deal.partner]?.name },
  ];
  return <section className="agreement-signatures">
    <h4>Firmado el {formatCalendarDateShort(deal.announced)}</h4>
    <div>{signers.map(({ id, country }) => {
      const person = state.civic.contacts.find(contact => contact.id === id);
      return <div key={id} className="agreement-signer">
        {person && onReference ? <PersonalityPortraitButton className="agreement-portrait" person={person} state={state}
          onOpen={() => onReference({ kind: 'person', id })} /> : <span className="agreement-portrait">
          {person ? <ContactPortrait person={person} state={state} /> : <UserRound size={20} aria-hidden="true" />}
        </span>}
        <span><strong>{person?.name ?? 'Firmante sin ficha'}</strong><small>{country}</small></span>
      </div>;
    })}</div>
  </section>;
}

function ContractDeliveries({ deal, contract, unit, live }: { deal: Agreement; contract: DeliveryTerms; unit?: string; live: boolean }) {
  const receipt = deal.deliveries?.at(-1);
  const ratio = receipt ? receipt.quantity / contract.quantity : 0;
  return <section className="agreement-deliveries">
    <header>
      <Truck size={18} aria-hidden="true" /><h4>{receipt ? `Entregas de ${formatSpanishMonthLong(receipt.period)}` : 'Entregas mensuales'}</h4>
      {receipt?.reason && <Explain title="Entrega incompleta" content={receiptReasons[receipt.reason]}><strong className="foreign-incidence">Entrega incompleta</strong></Explain>}
    </header>
    {receipt ? <>
      <Explain title="Cumplimiento del último mes" content="El comercio registra la cantidad que se intercambió durante el mes indicado. La barra la compara con la cantidad mensual pactada.">
        <span className="agreement-delivery-reading"><strong>{amount(receipt.quantity, unit)}</strong>
          <span>de {amount(contract.quantity, unit)} · {tradePercent(ratio)} del volumen pactado</span>
          <meter min={0} max={1} value={Math.min(1, ratio)} data-incomplete={!!receipt.reason} aria-label="Proporción entregada" />
        </span>
      </Explain>
      <details className="agreement-receipts">
        <summary>Consultar entregas y liquidaciones</summary>
        {!!deal.partialMonths && <p className="foreign-incidence"><Explain title="Meses con entregas incompletas"
          content="Cuenta los meses de toda la vigencia en que la cantidad registrada fue inferior a la pactada. Aquí se muestran los últimos 24.">
          {deal.partialMonths === 1 ? 'Un mes con entregas incompletas' : `${deal.partialMonths} meses con entregas incompletas`}
        </Explain></p>}
        {receipt.referenceUSD !== undefined && <p className="civic-muted">Al precio de mercado, la última entrega habría valido {usd(receipt.referenceUSD)} antes de portes e impuestos.</p>}
        <div className="agreement-receipts-table">
          <table className="foreign-deliveries">
            <thead><tr><th>Mes</th><th>Cantidad entregada</th><th>Precio efectivo {unit ? `(USD/${unit})` : '(por dólar de referencia)'}</th><th>Valor</th></tr></thead>
            <tbody>{deal.deliveries!.slice().reverse().map(row => <tr key={row.period}>
              <th scope="row">{formatSpanishMonthLong(row.period)}</th>
              <td>{row.reason ? <Explain title="Motivo de la entrega incompleta" content={receiptReasons[row.reason]}>
                <span className="foreign-incidence">{amount(row.quantity, unit)}</span>
              </Explain> : amount(row.quantity, unit)}</td>
              <td>{row.quantity > 0 ? quantity(row.valueUSD / (row.quantity * (unit ? 1 : 1_000_000)), 3) : 'Sin entrega'}</td>
              <td>{usd(row.valueUSD)}</td>
            </tr>)}</tbody>
          </table>
        </div>
      </details>
    </> : <p className="civic-muted">{live ? 'Pendiente de la primera entrega.' : 'El contrato se cerró sin entregas registradas.'}</p>}
  </section>;
}

function AgreementTerm({ state, deal }: { state: GameState; deal: Agreement }) {
  const { effective, end, cancelled, contract } = deal;
  if (deal.inherited) return <p className="civic-muted">Vigencia indefinida desde {formatCalendarDateShort(effective)}.</p>;
  const elapsed = daysBetween(effective, cancelled ?? state.currentDate);
  const duration = daysBetween(effective, end);
  const price = contract?.price;
  const unit = productUnit(deal.product);
  return <section className="agreement-term">
    <div><h4>Vigencia</h4>{contract && <strong>{contract.months % 12 === 0
      ? `${contract.months / 12} ${contract.months === 12 ? 'año' : 'años'}` : `${contract.months} meses`}</strong>}</div>
    <Explain title="Tiempo transcurrido" content="Compara los días transcurridos desde la entrada en vigor con el plazo pactado. Si el acuerdo terminó antes, la barra se detiene el día en que terminó.">
      <meter min={0} max={1} value={Math.max(0, Math.min(1, elapsed / Math.max(1, duration)))} aria-label="Proporción de vigencia transcurrida" />
    </Explain>
    <div className="agreement-dates"><span>Desde el {formatCalendarDateShort(effective)}</span><span>Hasta el {formatCalendarDateShort(end)}</span></div>
    {cancelled && <p className="civic-muted">{deal.termination === 'renovacion' ? 'Sustituido' : 'Terminado'} el {formatCalendarDateShort(cancelled)}.</p>}
    {price && <div><span>Precio pactado</span><strong><Explain title="Precio pactado" content={price.mode === 'mercado'
      ? 'El precio se determina al cierre de cada mes para esa ruta comercial. El total se liquida sobre lo que se llegue a entregar.'
      : 'Se aplica este precio fijo a cada unidad entregada. El coste efectivo de importar puede incluir portes y aranceles.'}>
      {price.mode === 'mercado' ? 'Precio de mercado del mes' : `${quantity(price.usd, 3)} USD por ${unit ?? 'dólar de referencia'}`}
    </Explain></strong></div>}
  </section>;
}

export function InternationalAgreement({ state, deal, focused, expanded, onSchedule, onReference, update }: {
  state: GameState; deal: Agreement; focused?: boolean; expanded?: boolean; onSchedule?: (id: string) => void;
  update?: FinanceUpdate; onReference?: (reference: NewsReference) => void;
}) {
  const detail = useRef<HTMLDetailsElement>(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if ((!focused && !expanded) || !detail.current) return;
    const summary = detail.current.querySelector('summary');
    if (focused) detail.current.open = true;
    summary?.scrollIntoView({ block: 'nearest' });
    if (focused) summary?.focus({ preventScroll: true });
  }, [focused, expanded, deal.id]);

  const partner = state.nations[deal.partner];
  const home = state.nations[state.playerNationId];
  const status = agreementStatus(state, deal);
  const contract = deal.contract;
  const unit = productUnit(deal.product);
  const live = openTradeAgreement(deal, state.currentDate);
  const leader = onSchedule && live ? foreignExecutive(state.civic, deal.partner)?.person : undefined;
  const canTerminate = update && !deal.inherited && deal.signedBy && live && canTakeDirectExecutiveDecision(state);
  const previous = deal.replaces && onReference && internationalAgreementById(state, deal.replaces);
  const importing = contract?.direction === 'importacion';
  const party = (nation?: Nation) => nation && <NationReference nation={nation} onReference={onReference} />;
  const estimated = contract && contract.quantity * (unit ? 1 : 1_000_000) * contract.months *
    (contract.price.mode === 'fijo' ? contract.price.usd : contractBenchmark(state, deal.product, contract.direction));

  return <details ref={detail} className="foreign-agreement" open={expanded || undefined} data-trade-agreement={deal.id}>
    <summary className="foreign-agreement-heading">
      {partner ? <NationFlag nation={partner} size="lg" showInfo={false} /> : <Handshake size={22} aria-hidden="true" />}
      <span><strong>{agreementName(deal)}</strong><small>{home?.name} · {partner?.name ?? 'País asociado'}</small></span>
      <span className="agreement-status" data-phase={status === 'Vigente' ? 'active' : live ? 'pending' : 'closed'}>{status}</span>
      {status === 'Vigente' && deal.deliveries?.at(-1)?.reason && <span className="foreign-incidence">Entrega incompleta</span>}
    </summary>
    <article className="foreign-agreement-content" aria-label={agreementName(deal)}>
      {contract ? <>
        <dl className="agreement-values">
          <TradeFigure label={unit ? 'Cantidad mensual' : 'Volumen mensual de referencia'} value={amount(contract.quantity, unit)}
            help={unit ? 'Cantidad que el proveedor se compromete a entregar cada mes en la unidad física del producto.'
              : 'Volumen mensual pactado a precios constantes del escenario, expresado en millones de dólares.'} />
          <TradeFigure label="Valor estimado del contrato" value={usd(estimated!)}
            help="Multiplica el volumen mensual por los meses de vigencia y aplica el precio fijo o la referencia de mercado disponible. El importe final depende de las entregas y del precio aplicado cada mes." />
        </dl>
        <div className="agreement-route">
          {party(importing ? partner : home)}<span><small>{importing ? 'Importación' : 'Exportación'}</small><ArrowRight size={17} aria-hidden="true" /></span>
          {party(importing ? home : partner)}
        </div>
      </> : isSanction(deal.kind) ? <TradeSanctionOutcome state={state} agreement={deal} navigation={onReference && { reference: onReference }} />
        : <p>{tradePolicyReason(deal)}</p>}
      {!isSanction(deal.kind) && <AgreementTerm state={state} deal={deal} />}
      <Signatures state={state} deal={deal} onReference={onReference} />
      {contract && <ContractDeliveries deal={deal} contract={contract} unit={unit} live={live} />}
      {(previous || leader && onSchedule && (contract || canTerminate) || canTerminate) && <div className="foreign-links agreement-links">
        {previous && <button type="button" className="civic-link" onClick={() => onReference?.({ kind: 'trade-agreement', id: previous.id })}>Consultar el acuerdo anterior</button>}
        {leader && onSchedule && (contract || canTerminate) && <button type="button" className="civic-link" onClick={() => onSchedule(leader.id)}>
          <CalendarDays size={15} />{contract ? 'Solicitar reunión para revisar el contrato' : 'Solicitar reunión para revisar o terminar el acuerdo'}
        </button>}
        {canTerminate && !confirm && <button type="button" className="civic-link" onClick={() => setConfirm(true)}>
          {deal.kind === 'alianza' ? 'Denunciar el tratado' : 'Terminar el acuerdo unilateralmente'}
        </button>}
      </div>}
      {canTerminate && confirm && <div className="foreign-confirmation">
        <p>Este compromiso dejará de aplicarse y la relación bilateral se deteriorará. La decisión será pública.</p>
        <button type="button" className="treasury-action" onClick={() => setConfirm(false)}>Cancelar</button>
        <button type="button" className="treasury-action" onClick={() => {
          update(state => terminateInternational(state, deal.id, 'unilateral'));
          setConfirm(false);
        }}>Confirmar terminación</button>
      </div>}
    </article>
  </details>;
}
