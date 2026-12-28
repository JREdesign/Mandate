import { ArrowUpRight, House, Landmark, Wallet } from 'lucide-react';
import type { ReactNode } from 'react';
import { formatCalendarDateShort } from '../game/calendar';
import { currentGovernment, governmentTermEnd } from '../game/constitution/rules';
import { ledgerToUSD, PRESIDENTIAL_SALARY } from '../game/finance/catalog';
import { presidentialSalaryAnnualUSD } from '../game/finance/presidentialSalary';
import { PRESIDENTIAL_REMUNERATION } from '../game/finance/remunerationLaw';
import { knownJudicialCase } from '../game/justice/cases/queries';
import { economicPosition, estateTotals, MAX_PERSONAL_MOVEMENTS, personalBalanceUSD, personallyOwedFines } from '../game/personalFinances';
import type { GameState, NewsReference, PoliticalContact } from '../game/types';
import { Explain } from './Explain';
import { monthlyUSD, signedUSD, wholeUSD } from './personalMoney';
import './personalAccount.css';

const cashOrigin = 'Dinero que tienes en tu cuenta personal. Parte del saldo inicial y refleja lo que ya has cobrado o pagado.';

export function PersonalBalance({ state, open }: { state: GameState; open?: () => void }) {
  const balance = personalBalanceUSD(state, state.constitution.playerPersonId);
  if (balance === undefined) return null;
  const amounts = (state.personalFinances?.playerMovements ?? []).reduce((total, row) => {
    if (row.amountUSD > 0) total.credits += row.amountUSD;
    else total.debits -= row.amountUSD;
    return total;
  }, { credits: 0, debits: 0 });
  return <Explain title="Dinero personal disponible" focusable={!open} content={<>
    <span className="tooltip-copy">{cashOrigin}</span>
    {(amounts.credits > 0 || amounts.debits > 0) && <span className="tooltip-copy">
      En los movimientos que conserva la cuenta constan {wholeUSD(amounts.credits)} cobrados y {wholeUSD(amounts.debits)} pagados.
    </span>}
  </>}>
    {open ? <button className="civic-link" type="button" aria-label={`Abrir ficha personal · ${wholeUSD(balance)}`} aria-haspopup="dialog" onClick={open}>
      {wholeUSD(balance)}
    </button> : wholeUSD(balance)}
  </Explain>;
}

export function EconomicPositionValue({ state, person }: { state: GameState; person: PoliticalContact }) {
  const position = economicPosition(state, person);
  return position && <Explain title="Posición económica" content={<span className="tooltip-copy">
    Estimación general de su patrimonio después de descontar obligaciones. El saldo y los movimientos personales se mantienen reservados.
  </span>}>{position}</Explain>;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>;
}

function Money({ title, amount, description }: { title: string; amount: number; description: ReactNode }) {
  return <Explain title={title} content={<span className="tooltip-copy">{description}</span>}>{wholeUSD(amount)}</Explain>;
}

function netOrigin({ cashUSD, propertyUSD, obligationsUSD }: ReturnType<typeof estateTotals>) {
  return `Suma ${wholeUSD(cashUSD)} de dinero disponible y ${wholeUSD(propertyUSD)} de valor de las propiedades. Se descuentan ${wholeUSD(obligationsUSD)} en obligaciones pendientes.`;
}

export function PersonalOverview({ state, person }: { state: GameState; person: PoliticalContact }) {
  const totals = estateTotals(state, person.id);
  return <dl className="personal-amounts personal-overview" aria-label="Resumen patrimonial">
    <Fact label="Dinero personal disponible"><PersonalBalance state={state} /></Fact>
    <Fact label="Patrimonio neto"><Money title="Patrimonio neto" amount={totals.netUSD} description={netOrigin(totals)} /></Fact>
    <Fact label="Propiedades"><Explain title="Inventario personal" content={<span className="tooltip-copy">
      Número de bienes actualmente registrados a tu nombre.
    </span>}><span className="personal-inline"><House size={14} aria-hidden="true" />{totals.propertyCount}</span></Explain></Fact>
    <Fact label="Posición económica"><EconomicPositionValue state={state} person={person} /></Fact>
  </dl>;
}

const movementNames = { sueldo: 'Sueldo de la Presidencia', multa: 'Multa judicial', audiencia: 'Gasto durante una reunión',
  'compra-propiedad': 'Compra de propiedad', 'venta-propiedad': 'Venta de propiedad', transferencia: 'Transferencia personal',
  'cesion-propiedad': 'Cambio de titularidad' };
const movementSources = { sueldo: 'Ingreso al abonarse la nómina de la Presidencia', multa: 'Pago que figura en la resolución judicial', audiencia: 'Gasto de la reunión registrado en tu cuenta personal',
  'compra-propiedad': 'Pago al comprar una propiedad', 'venta-propiedad': 'Ingreso al vender una propiedad',
  transferencia: 'Dinero pagado o recibido con cargo a cuentas personales.', 'cesion-propiedad': 'El bien cambia de titular. Los pagos vinculados se muestran por separado.' };

export function PersonalAccount({ state, onReference, onProperty }: {
  state: GameState; onReference: (reference: NewsReference) => void; onProperty: (id: string) => void;
}) {
  const { personalFinances, currentDate } = state;
  if (!personalFinances) return null;
  const playerId = state.constitution.playerPersonId;
  const totals = estateTotals(state, playerId);
  const term = currentGovernment(state);
  const ends = governmentTermEnd(state);
  const serves = term?.personId === playerId && term.since <= currentDate && (!ends || ends > currentDate);
  const annualUSD = presidentialSalaryAnnualUSD(state);
  const pendingUSD = (state.finance?.pending ?? []).filter(posting => posting.item === PRESIDENTIAL_SALARY && posting.entity === playerId)
    .reduce((sum, posting) => sum + ledgerToUSD(posting.amount), 0);
  const fines = personallyOwedFines(state, playerId);
  return <div className="personal-account">
    <section className="appointment-form personal-balance-sheet" aria-label="Mi dinero y mis bienes">
      <h3 className="personal-inline"><Wallet size={16} aria-hidden="true" /> Mi dinero y mis bienes</h3>
      <dl className="personal-amounts personal-balance-headline">
        <Fact label="Dinero personal disponible"><PersonalBalance state={state} /></Fact>
        <Fact label="Patrimonio neto"><Money title="Patrimonio neto" amount={totals.netUSD} description={netOrigin(totals)} /></Fact>
      </dl>
      <dl className="personal-amounts">
        <Fact label="Valor de las propiedades"><Money title="Bienes a tu nombre" amount={totals.propertyUSD} description={`Suma de las valoraciones vigentes de ${totals.propertyCount} bienes del inventario.`} /></Fact>
        <Fact label="Obligaciones pendientes"><Money title="Multas pendientes de pago" amount={totals.obligationsUSD} description="Importe que queda por pagar de las multas reconocidas en tus expedientes judiciales." /></Fact>
      </dl>
      {fines.some(row => knownJudicialCase(state, row.id)) && <div className="personal-fines">
        {fines.filter(row => knownJudicialCase(state, row.id)).map(row => <button key={row.id} type="button" className="civic-link"
          onClick={() => onReference({ kind: 'judicial-case', id: row.id })}>Consultar multa del {formatCalendarDateShort(row.verdict!.date)}</button>)}
      </div>}
    </section>
    <section className="appointment-form" aria-label="Sueldo de la Presidencia">
      <div className="personal-section-heading"><h3 className="personal-inline"><Landmark size={16} aria-hidden="true" /> Sueldo de la Presidencia</h3>
        <button type="button" className="civic-link personal-inline" onClick={() => onReference({ kind: 'law', id: PRESIDENTIAL_REMUNERATION })}>
          Consultar la ley del sueldo <ArrowUpRight size={13} aria-hidden="true" />
        </button>
      </div>
      {!serves && <p className="civic-muted">El sueldo corresponde a quien ejerce la Presidencia del Gobierno. Los pagos pendientes a tu nombre aparecen aquí.</p>}
      <dl className="personal-amounts">
        <Fact label="Sueldo anual vigente"><Money title="Sueldo presidencial vigente" amount={annualUSD} description="Importe anual que fija la ley de remuneración presidencial." /></Fact>
        <Fact label="Equivalente mensual"><Explain title="Equivalente mensual" content={<span className="tooltip-copy">
          Una doceava parte del sueldo anual. El ingreso efectivo depende de los días en el cargo, los impuestos aplicables y el pago de Hacienda.
        </span>}>{monthlyUSD(annualUSD)}</Explain></Fact>
        {pendingUSD > 0 && <Fact label="Sueldo pendiente de cobro"><Money title="Sueldo pendiente de cobro" amount={pendingUSD} description="Suma de los importes de tu sueldo que Hacienda ha reconocido y todavía están pendientes de pago." /></Fact>}
      </dl>
    </section>
    <section className="appointment-form" aria-label="Movimientos económicos">
      <h3><Explain title="Movimientos recientes" content={<span className="tooltip-copy">
        Puedes consultar hasta {MAX_PERSONAL_MOVEMENTS} cobros y pagos de los últimos 24 meses. El dinero disponible, las propiedades y las obligaciones se consultan arriba.
      </span>}>Movimientos recientes</Explain></h3>
      {personalFinances.playerMovements.length ? <ul className="personal-movements atlas-scroll">
        {personalFinances.playerMovements.slice().reverse().map(movement => <li key={movement.id}>
          <time dateTime={movement.date}>{formatCalendarDateShort(movement.date)}</time>
          <span className="personal-movement-description"><strong>{movementNames[movement.kind]}</strong>
            {movement.kind === 'multa' && knownJudicialCase(state, movement.ref)
              ? <button type="button" className="civic-link" onClick={() => onReference({ kind: 'judicial-case', id: movement.ref })}>Resolución judicial</button>
              : (movement.kind === 'compra-propiedad' || movement.kind === 'cesion-propiedad') && personalFinances.properties.some(row => row.id === movement.ref && row.ownerId === playerId)
                ? <button type="button" className="civic-link" onClick={() => onProperty(movement.ref)}>{movement.description}</button>
                : <small>{movement.description ?? movementSources[movement.kind]}</small>}
          </span>
          <strong className={movement.amountUSD > 0 ? 'opinion-good' : 'opinion-bad'}>
            <Explain title={movementNames[movement.kind]} content={<span className="tooltip-copy">
              {movementSources[movement.kind]}. Figura en la cuenta del {formatCalendarDateShort(movement.date)}.
            </span>}>{signedUSD(movement.amountUSD)}</Explain>
          </strong>
        </li>)}
      </ul> : <p className="civic-muted">Aquí aparecerán los primeros cobros y pagos de tu cuenta personal.</p>}
    </section>
  </div>;
}
