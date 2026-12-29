import { useEffect, useRef, useState } from 'react';
import { CalendarDays, Handshake } from 'lucide-react';
import { formatCalendarDateLong, formatCalendarDateShort } from '../game/calendar';
import { canTakeDirectExecutiveDecision } from '../game/constitution/rules';
import { contractBenchmark, productUnit } from '../game/diplomacy/agreements';
import { terminateInternational } from '../game/diplomacy/treaties';
import { agreementLabels, productName } from '../game/exchange/policy';
import type { Agreement, DeliveryReceipt } from '../game/exchange/types';
import { foreignExecutive } from '../game/foreignLeaders';
import type { GameState, Nation, NewsReference } from '../game/types';
import { Explain } from './Explain';
import { NationFlag } from './NationFlag';
import { NationReference } from './NationReference';
import type { FinanceUpdate } from './PublicFinance';
import { quantity } from './IndicatorCharts';

const usd = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2 });
const receiptReasons: Record<NonNullable<DeliveryReceipt['reason']>, string> = {
  restriccion: 'Una restricción comercial impidió o redujo la entrega.',
  oferta: 'El proveedor tenía menos producto disponible para la venta.',
  demanda: 'El comprador necesitó o pudo absorber una cantidad menor.',
  acceso: 'La ruta no tenía capacidad suficiente para completar la entrega.',
};

export function agreementName(agreement: Agreement) {
  if (agreement.contract) return `Contrato de ${agreement.contract.direction === 'importacion' ? 'importación' : 'exportación'} de ${productName(agreement.product)?.toLocaleLowerCase('es')}`;
  return agreement.inherited ? 'Tratado del Atlántico Norte' : agreementLabels[agreement.kind];
}

export function agreementStatus(state: GameState, deal: Agreement) {
  if (!deal.accepted) return 'Sin respaldo';
  if (deal.cancelled) return deal.termination === 'renovacion' ? 'Sustituido' : 'Terminado';
  if (deal.end <= state.currentDate) return 'Vencido';
  if (deal.effective > state.currentDate) return 'Pendiente de entrada en vigor';
  return 'Vigente';
}

export function InternationalAgreement({ state, deal, focused, onSchedule, onReference, update, countryLinks }: {
  state: GameState; deal: Agreement; focused?: boolean; onSchedule?: (id: string) => void; update?: FinanceUpdate;
  onReference?: (reference: NewsReference) => void; countryLinks?: boolean;
}) {
  const detail = useRef<HTMLDetailsElement>(null);
  const [confirm, setConfirm] = useState(false);
  useEffect(() => {
    if (!focused || !detail.current) return;
    detail.current.open = true;
    detail.current.scrollIntoView({ block: 'center' });
    detail.current.querySelector('summary')?.focus({ preventScroll: true });
  }, [focused, deal.id]);
  const partner = state.nations[deal.partner];
  const home = state.nations[state.playerNationId];
  const leader = foreignExecutive(state.civic, deal.partner)?.person;
  const status = agreementStatus(state, deal);
  const contract = deal.contract;
  const unit = productUnit(deal.product);
  const amountUnit = unit ?? 'M USD a precios de referencia';
  const last = deal.deliveries?.at(-1);
  const usdFactor = unit ? 1 : 1_000_000;
  const estimated = contract && contract.quantity * usdFactor * contract.months *
    (contract.price.mode === 'fijo' ? contract.price.usd : contractBenchmark(state, deal.product, contract.direction));
  const canTerminate = update && !deal.inherited && deal.signedBy && !deal.cancelled && deal.end > state.currentDate && canTakeDirectExecutiveDecision(state);
  const personName = (id: string) => state.civic.contacts.find(person => person.id === id)?.name;
  const signers = deal.signedBy && [personName(deal.signedBy.domestic), personName(deal.signedBy.foreign)].filter(Boolean);
  const reference = (id: string, label: string) => onReference && <button type="button" className="civic-link" onClick={() =>
    onReference({ kind: 'trade-agreement', id })}>{label}</button>;
  const linkedPartner = countryLinks && onReference ? partner : undefined;
  const contractParty = (nation: Nation | undefined) => nation && (linkedPartner
    ? <NationReference nation={nation} flag={false} onReference={onReference} /> : nation.name);
  const agreement = <details ref={detail} className="foreign-agreement" data-trade-agreement={deal.id}>
    <summary className="foreign-agreement-heading">
      {!linkedPartner && (partner ? <NationFlag nation={partner} showInfo={false} /> : <Handshake size={18} aria-hidden="true" />)}
      <span><strong>{agreementName(deal)}</strong>{!linkedPartner && <small>{partner?.name ?? 'País asociado'} · {status}</small>}</span>
      {status === 'Vigente' && last?.reason && <span className="foreign-incidence">Entrega incompleta</span>}
    </summary>
    <div className="foreign-agreement-content">
      <p>{deal.reason}</p>
      <dl className="foreign-facts">
        <div><dt>{deal.inherited ? 'Reconocido desde' : deal.signedBy ? 'Firma' : 'Anuncio'}</dt><dd>{formatCalendarDateShort(deal.announced)}</dd></div>
        <div><dt>Entrada en vigor</dt><dd>{formatCalendarDateShort(deal.effective)}</dd></div>
        <div><dt>Vencimiento</dt><dd>{deal.inherited ? 'Sin fecha prevista' : formatCalendarDateShort(deal.end)}</dd></div>
        {deal.cancelled && <div><dt>{deal.termination === 'renovacion' ? 'Sustituido el' : 'Terminado el'}</dt><dd>{formatCalendarDateShort(deal.cancelled)}</dd></div>}
        {!!signers?.length && <div><dt>Firmantes</dt><dd>{signers.join(' y ')}</dd></div>}
      </dl>
      {contract && <>
        <p><strong>{contractParty(contract.direction === 'importacion' ? partner : home)}</strong> se compromete a entregar a <strong>
          {contractParty(contract.direction === 'importacion' ? home : partner)}</strong> {quantity(contract.quantity, 3)} {amountUnit} cada mes durante {contract.months} meses.</p>
        <dl className="foreign-facts">
          <div><dt>Precio pactado</dt><dd>{contract.price.mode === 'mercado' ? 'Precio de mercado del mes'
            : unit ? `${usd.format(contract.price.usd)} USD por ${unit}` : `${usd.format(contract.price.usd)} USD por dólar a precios de referencia`}</dd></div>
          <div><dt>Valor estimado del contrato</dt><dd><Explain title="Valor estimado del contrato"
            content="Multiplica lo pactado por los meses de vigencia y aplica el precio fijo o el último precio de referencia. El importe final depende de las entregas y puede variar si se pactó el precio de mercado.">
            {usd.format((estimated ?? 0) / 1e6)} M USD
          </Explain></dd></div>
          <div><dt>Meses con entregas incompletas</dt><dd><Explain title="Meses con entregas incompletas"
            content="Cuenta los cierres de toda la vigencia en que la cantidad registrada fue inferior a la pactada. La tabla conserva hasta los últimos 24 meses.">
            {deal.partialMonths ?? 0}
          </Explain></dd></div>
        </dl>
        <h4>Entregas mensuales</h4>
        {last?.referenceUSD !== undefined && <p className="civic-muted">Al precio de mercado del último mes, esa misma entrega habría valido {usd.format(last.referenceUSD / 1e6)} M USD antes de portes e impuestos.</p>}
        {last ? <table className="foreign-deliveries">
          <thead><tr><th>Mes</th><th>Entregado ({amountUnit})</th><th>Precio efectivo {unit ? `(USD/${unit})` : '(por dólar de referencia)'}</th><th>Valor (M USD)</th></tr></thead>
          <tbody>{deal.deliveries!.slice().reverse().map(receipt => <tr key={receipt.period}>
            <th scope="row">{formatCalendarDateLong(receipt.period).replace(/^\d+ de /u, '')}</th>
            <td>{receipt.reason ? <Explain title="Motivo de la entrega incompleta" content={receiptReasons[receipt.reason]}>
              <span className="foreign-incidence">{quantity(receipt.quantity, 3)} de {quantity(contract.quantity, 3)}</span>
            </Explain> : quantity(receipt.quantity, 3)}</td>
            <td>{receipt.quantity > 0 ? usd.format(receipt.valueUSD / (receipt.quantity * usdFactor)) : 'Sin entrega'}</td>
            <td>{usd.format(receipt.valueUSD / 1e6)}</td>
          </tr>)}</tbody>
        </table> : <p className="civic-muted">Todavía no se ha contabilizado el primer mes de entregas.</p>}
      </>}
      <div className="foreign-links">
        {deal.replaces && reference(deal.replaces, 'Consultar el acuerdo anterior')}
        {leader && onSchedule && contract && !deal.cancelled && deal.end > state.currentDate && <button type="button" className="civic-link" onClick={() => onSchedule(leader.id)}>
          <CalendarDays size={15} /> Solicitar reunión para revisar el contrato
        </button>}
        {leader && onSchedule && !contract && canTerminate && <button type="button" className="civic-link" onClick={() => onSchedule(leader.id)}>
          <CalendarDays size={15} /> Solicitar reunión para revisar o terminar el acuerdo
        </button>}
        {canTerminate && !confirm && <button type="button" className="civic-link" onClick={() => setConfirm(true)}>
          {deal.kind === 'alianza' ? 'Denunciar el tratado' : 'Terminar el acuerdo unilateralmente'}
        </button>}
      </div>
      {canTerminate && confirm && <div className="foreign-confirmation">
        <p>Este compromiso dejará de aplicarse y la relación bilateral se deteriorará. La decisión será pública.</p>
        <button type="button" className="treasury-action" onClick={() => setConfirm(false)}>Cancelar</button>
        <button type="button" className="treasury-action" onClick={() => {
          update(state => terminateInternational(state, deal.id, 'unilateral'));
          setConfirm(false);
        }}>Confirmar terminación</button>
      </div>}
    </div>
  </details>;
  return linkedPartner ? <article className="foreign-agreement foreign-agreement-linked">
    <header className="foreign-agreement-partner"><NationReference nation={linkedPartner} onReference={onReference} /><small>{status}</small></header>
    {agreement}
  </article> : agreement;
}
