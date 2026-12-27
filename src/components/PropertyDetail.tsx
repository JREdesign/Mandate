import { useId, useLayoutEffect, useState } from 'react';
import { CalendarDays, LocateFixed, MapPin, Tag, X } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { IMMEDIATE_SALE_SHARE, PROPERTY_CATEGORIES, PROPERTY_QUALITIES, propertyType } from '../game/estate/catalog';
import { immediateSaleUSD, propertyPurchaseQuote, propertySaleQuote } from '../game/estate/market';
import type { PersonalProperty, PropertyOffer } from '../game/estate/types';
import { estateTotals, personalBalanceUSD } from '../game/personalFinances';
import type { GameState } from '../game/types';
import { activityDefinition } from '../game/wellbeing/activities';
import type { PersonalActivitySubject } from '../game/wellbeing/activityTypes';
import { canUsePersonalTime } from '../game/wellbeing/model';
import { acquisitionBenefit } from '../game/wellbeing/propertyBenefits';
import { Explain } from './Explain';
import { signedPercentage, signedUSD, wholeUSD } from './personalMoney';
import { PROPERTY_ICONS } from './propertyIcons';
import { useDraggableWindow } from './useDraggableWindow';
import { personalPoints } from './PersonalWellbeing';
import './personalAccount.css';

const coefficients = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 3 });

function valuationOrigin(property: PersonalProperty) {
  const data = property.lastValuation;
  if (!data) return 'La primera valoración corresponde al precio que pagaste. Se revisará al terminar el ejercicio.';
  const factors = data.inflation !== undefined
    ? `La inflación (${signedPercentage(data.inflation)}) pesa un 60 % y el crecimiento económico (${signedPercentage(data.realGrowth ?? 0)}) un 40 %. Ese ajuste oscila entre −15 % y +15 % al año.`
    : `Depreciación de la categoría, con un mínimo de ${wholeUSD(data.residualUSD ?? 0)}.`;
  return `El ${formatCalendarDateShort(data.date)} se revisó el valor anterior de ${wholeUSD(data.previousUSD)}. El cambio anual de ${signedPercentage(data.rate)} se ajustó al tiempo que el bien fue tuyo, un ${coefficients.format(data.fractionOfYear * 100)} % del ejercicio. ${factors} El valor cambió en ${signedUSD(property.valueUSD - data.previousUSD)}.`;
}

function askingOrigin(offer: PropertyOffer) {
  const { baseUSD, economyFactor, locationWeight } = offer.pricing;
  return `La oferta parte de ${wholeUSD(baseUSD)} para este tipo de bien. En el precio influyen la calidad, la antigüedad y la oferta disponible${offer.areaM2 ? ', además de la superficie y el tamaño de la localidad' : ''}. ${locationWeight !== undefined ? `La localidad aportó ${coefficients.format(locationWeight * 20)} de los 20 puntos posibles por ubicación. ` : ''}La situación económica al publicar la oferta multiplicó el precio de partida por ${coefficients.format(economyFactor)}.`;
}

const propertyProblem = (reason: string) => reason === 'La liquidez disponible es insuficiente.'
  ? 'No tienes dinero suficiente en tu cuenta personal para esta compra.' : reason;

export function PropertyDetail({ state, id, suspended, onClose, onLocate, onSchedule, transact }: {
  state: GameState; id: string; suspended?: boolean; onClose: () => void; onLocate: (property: PersonalProperty) => void;
  onSchedule: (subject: PersonalActivitySubject) => void;
  transact: (kind: 'buy' | 'sell', id: string, expectedUSD: number) => string | undefined;
}) {
  const { windowRef, dragHandle } = useDraggableWindow<HTMLDialogElement>();
  const heading = useId();
  const [confirmation, setConfirmation] = useState<number>();
  const [message, setMessage] = useState<string>();
  useLayoutEffect(() => {
    if (suspended) return;
    const node = windowRef.current;
    node?.showModal();
    return () => node?.close();
  }, [windowRef, suspended]);

  const ownerId = state.constitution.playerPersonId;
  const property = state.personalFinances?.properties.find(row => row.id === id && row.ownerId === ownerId);
  const offer = property ? undefined : state.personalFinances?.market.offers.find(row => row.id === id);
  const item = property ?? offer;
  const type = item && propertyType(item.typeId);
  const Icon = type ? PROPERTY_ICONS[type.category] : Tag;
  const quote = property ? propertySaleQuote(state, ownerId, id) : propertyPurchaseQuote(state, ownerId, id);
  const benefit = offer && quote.ok ? acquisitionBenefit(state, offer, estateTotals(state, ownerId).grossUSD) : undefined;
  const use: PersonalActivitySubject | undefined = property && { kind: 'propiedad', propertyId: property.id };
  const activity = use && activityDefinition(state, use);
  const confirm = () => {
    if (!quote.ok || confirmation !== quote.amountUSD || !item) return;
    const error = transact(property ? 'sell' : 'buy', id, quote.amountUSD);
    setConfirmation(undefined);
    if (error) setMessage(propertyProblem(error));
    else if (property) onClose();
    else setMessage(benefit ? `Propiedad adquirida. Salud +${personalPoints(benefit.health)} · Estrés −${personalPoints(benefit.stress)} puntos.` : 'Propiedad adquirida.');
  };
  return <dialog ref={windowRef} className="civic audience-dialog property-detail game-window-frame" hidden={suspended} aria-labelledby={heading} data-map-ui="true"
    onCancel={event => { event.preventDefault(); onClose(); }}>
    <header className="audience-top" {...dragHandle}>
      <span>{property ? 'Inventario personal' : 'Mercado de propiedades'}</span>
      <button type="button" aria-label="Cerrar propiedad" onClick={onClose} autoFocus><X size={17} /></button>
    </header>
    <div className="audience-body game-window-scroll atlas-scroll">
      <div className="property-detail-title">
        <span className="property-emblem" data-category={type?.category}><Icon size={27} strokeWidth={1.5} aria-hidden="true" /></span>
        <div><h2 id={heading}>{item?.name ?? 'Oferta no disponible'}</h2>
          {item && <p className="personal-inline"><MapPin size={13} aria-hidden="true" />{item.location.name}</p>}</div>
      </div>
      {message && <p className="property-feedback" role="status">{message}</p>}
      {item && type ? <>
        <dl className="personal-amounts property-characteristics">
          <div><dt>Categoría</dt><dd>{PROPERTY_CATEGORIES[type.category].label}</dd></div>
          <div><dt>Calidad</dt><dd>{PROPERTY_QUALITIES[item.quality]}</dd></div>
          <div><dt>{type.category === 'inmuebles' ? 'Construcción' : 'Fabricación'}</dt><dd>{item.builtYear}</dd></div>
          {item.areaM2 !== undefined && <div><dt>Superficie</dt><dd>{item.areaM2} m²</dd></div>}
        </dl>
        {offer && <div className="property-primary-value"><span>Precio de adquisición</span><Explain title="Origen del precio" content={<span className="tooltip-copy">{askingOrigin(offer)}</span>}>
          <strong>{wholeUSD(offer.priceUSD)}</strong>
        </Explain></div>}
        {benefit && <p className="civic-muted"><Explain title="Bienestar previsto al comprar" content={<span className="tooltip-copy">
          El precio equivale al {personalPoints(benefit.share * 100)} % del patrimonio bruto de referencia (mínimo 100.000 USD). Multiplicador de categoría ×{coefficients.format(benefit.category)} y de personalidad ×{coefficients.format(benefit.personality)}. Eficacia disponible {personalPoints(100 * benefit.available)} % según las compras recientes y el tiempo simulado. Los efectos se limitan a tu salud y estrés actuales.
        </span>}>Al adquirir · Salud +{personalPoints(benefit.health)} · Estrés −{personalPoints(benefit.stress)} puntos</Explain></p>}
        {property && <dl className="personal-amounts property-values">
          <div><dt>Valoración actual</dt><dd><Explain title="Última valoración del bien" content={<span className="tooltip-copy">
            {valuationOrigin(property)}
          </span>}>{wholeUSD(property.valueUSD)}</Explain></dd></div>
          <div><dt>Precio de adquisición</dt><dd><Explain title="Adquisición registrada" content={<span className="tooltip-copy">
            Precio pagado desde tu cuenta personal el {formatCalendarDateShort(property.acquiredOn)}.
          </span>}>{wholeUSD(property.acquisitionPriceUSD)}</Explain></dd></div>
          <div><dt>Venta inmediata</dt><dd><Explain title="Liquidación en el mercado" content={<span className="tooltip-copy">
            {IMMEDIATE_SALE_SHARE * 100} % de la valoración vigente de {wholeUSD(property.valueUSD)}, redondeado a USD completos.
          </span>}>{wholeUSD(immediateSaleUSD(property))}</Explain></dd></div>
          {property.lastValuation && <div><dt>Última variación</dt><dd><Explain title="Variación anual de valoración" content={<span className="tooltip-copy">
            {valuationOrigin(property)}
          </span>}>{signedUSD(property.valueUSD - property.lastValuation.previousUSD)}</Explain></dd></div>}
        </dl>}
        {confirmation !== undefined && quote.ok && <section className="appointment-form property-confirm" aria-label="Confirmación de la operación">
          <h3>{property ? 'Confirmar venta' : 'Confirmar compra'}</h3>
          <dl className="personal-amounts">
            <div><dt>{property ? 'Importe que recibirás' : 'Importe que pagarás'}</dt><dd>{wholeUSD(quote.amountUSD)}</dd></div>
            <div><dt>Dinero disponible hoy</dt><dd>{wholeUSD(quote.cashUSD)}</dd></div>
            {property && <div><dt>Respecto a la adquisición</dt><dd>{signedUSD(quote.amountUSD - property.acquisitionPriceUSD)}</dd></div>}
            <div><dt>Dinero que te quedará</dt><dd><Explain title="Saldo tras la operación" content={<span className="tooltip-copy">
              Saldo de tu cuenta personal {property ? 'más el importe de la venta' : 'menos el precio de compra'}.
            </span>}>{wholeUSD(quote.afterUSD)}</Explain></dd></div>
          </dl>
          {confirmation !== quote.amountUSD && <p role="status">Cambió el importe. Revisa las cifras y vuelve a confirmar.</p>}
          <div className="property-actions">
            <button type="button" className="civic-primary" onClick={confirmation === quote.amountUSD ? confirm : () => setConfirmation(quote.amountUSD)}>
              {confirmation !== quote.amountUSD ? 'Aceptar nuevo importe' : property ? 'Confirmar venta' : 'Confirmar compra'}
            </button>
            <button type="button" className="civic-link" onClick={() => setConfirmation(undefined)}>Cancelar</button>
          </div>
        </section>}
        {(!quote.ok || confirmation === undefined) && <div className="property-actions">
          {activity && use && <button type="button" className="civic-primary" onClick={() => onSchedule(use)} disabled={!canUsePersonalTime(state)}>
            <CalendarDays size={15} aria-hidden="true" />{activity.title}
          </button>}
          {property && <button type="button" className="civic-action" onClick={() => onLocate(property)}><LocateFixed size={15} aria-hidden="true" /> Localizar en el mapa</button>}
          <button type="button" className="civic-primary" disabled={!quote.ok} onClick={() => quote.ok && setConfirmation(quote.amountUSD)}>{property ? 'Vender al mercado' : 'Comprar propiedad'}</button>
          {!quote.ok && <p className="civic-muted" role="status">{propertyProblem(quote.reason)}{offer && ` Tienes ${wholeUSD(personalBalanceUSD(state, ownerId) ?? 0)} disponibles.`}</p>}
        </div>}
      </> : <p className="civic-muted">El bien ya no está disponible en el mercado ni en tu inventario.</p>}
    </div>
  </dialog>;
}
