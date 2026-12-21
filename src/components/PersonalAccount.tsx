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

const cashOrigin = 'Saldo de apertura o recuperado de la partida, más los abonos y menos los cargos personales efectivos.';

export function PersonalBalance({ state, open }: { state: GameState; open?: () => void }) {
  const balance = personalBalanceUSD(state, state.constitution.playerPersonId);
  if (balance === undefined) return null;
  const amounts = (state.personalFinances?.playerMovements ?? []).reduce((total, row) => {
    if (row.amountUSD > 0) total.credits += row.amountUSD;
    else total.debits -= row.amountUSD;
    return total;
  }, { credits: 0, debits: 0 });
  return <Explain title="Liquidez personal" focusable={!open} content={<>
    <span className="tooltip-copy">{cashOrigin}</span>
    {(amounts.credits > 0 || amounts.debits > 0) && <span className="tooltip-copy">
      Movimientos conservados · {wholeUSD(amounts.credits)} en abonos y {wholeUSD(amounts.debits)} en cargos.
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
    Nivel cualitativo de patrimonio neto en cinco bandas del escenario. La ficha de cada persona mantiene reservados su saldo y sus movimientos.
  </span>}>{position}</Explain>;
}

function Fact({ label, children }: { label: string; children: ReactNode }) {
  return <div><dt>{label}</dt><dd>{children}</dd></div>;
}

function Money({ title, amount, description }: { title: string; amount: number; description: ReactNode }) {
  return <Explain title={title} content={<span className="tooltip-copy">{description}</span>}>{wholeUSD(amount)}</Explain>;
}

function netOrigin({ grossUSD, obligationsUSD }: ReturnType<typeof estateTotals>) {
  return `${wholeUSD(grossUSD)} de patrimonio bruto menos ${wholeUSD(obligationsUSD)} de obligaciones pendientes reconocidas.`;
}

export function PersonalOverview({ state, person }: { state: GameState; person: PoliticalContact }) {
  const totals = estateTotals(state, person.id);
  return <dl className="personal-amounts personal-overview" aria-label="Resumen patrimonial">
    <Fact label="Patrimonio neto"><Money title="Patrimonio neto" amount={totals.netUSD} description={netOrigin(totals)} /></Fact>
    <Fact label="Liquidez"><PersonalBalance state={state} /></Fact>
    <Fact label="Propiedades"><Explain title="Inventario personal" content={<span className="tooltip-copy">
      Número de bienes actualmente registrados a tu nombre.
    </span>}><span className="personal-inline"><House size={14} aria-hidden="true" />{totals.propertyCount}</span></Explain></Fact>
    <Fact label="Posición económica"><EconomicPositionValue state={state} person={person} /></Fact>
  </dl>;
}

const movementNames = { sueldo: 'Sueldo presidencial', multa: 'Multa judicial', audiencia: 'Cargo de audiencia',
  'compra-propiedad': 'Compra de propiedad', 'venta-propiedad': 'Venta de propiedad' };
const movementSources = { sueldo: 'Apunte de Hacienda', multa: 'Resolución judicial', audiencia: 'Cargo personal de audiencia',
  'compra-propiedad': 'Adquisición en el mercado personal', 'venta-propiedad': 'Liquidación en el mercado personal' };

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
    <section className="appointment-form" aria-label="Balance personal">
      <h3 className="personal-inline"><Wallet size={16} aria-hidden="true" /> Balance personal</h3>
      <dl className="personal-amounts">
        <Fact label="Liquidez disponible"><PersonalBalance state={state} /></Fact>
        <Fact label="Valor de las propiedades"><Money title="Bienes a tu nombre" amount={totals.propertyUSD} description={`Suma de las valoraciones vigentes de ${totals.propertyCount} bienes del inventario.`} /></Fact>
        <Fact label="Patrimonio bruto"><Money title="Patrimonio bruto" amount={totals.grossUSD} description={`${wholeUSD(totals.cashUSD)} de liquidez más ${wholeUSD(totals.propertyUSD)} de propiedades.`} /></Fact>
        <Fact label="Obligaciones pendientes"><Money title="Multas pendientes reconocidas" amount={totals.obligationsUSD} description={`${fines.length} resoluciones con importe pendiente. Las cantidades ya cobradas forman parte de los cargos del saldo.`} /></Fact>
        <Fact label="Patrimonio neto"><Money title="Patrimonio neto" amount={totals.netUSD} description={netOrigin(totals)} /></Fact>
      </dl>
      {fines.some(row => knownJudicialCase(state, row.id)) && <div className="personal-fines">
        {fines.filter(row => knownJudicialCase(state, row.id)).map(row => <button key={row.id} type="button" className="civic-link"
          onClick={() => onReference({ kind: 'judicial-case', id: row.id })}>Consultar multa del {formatCalendarDateShort(row.verdict!.date)}</button>)}
      </div>}
    </section>
    <section className="appointment-form" aria-label="Sueldo presidencial">
      <div className="personal-section-heading"><h3 className="personal-inline"><Landmark size={16} aria-hidden="true" /> Remuneración presidencial</h3>
        <button type="button" className="civic-link personal-inline" onClick={() => onReference({ kind: 'law', id: PRESIDENTIAL_REMUNERATION })}>
          Abrir expediente <ArrowUpRight size={13} aria-hidden="true" />
        </button>
      </div>
      {!serves && <p className="civic-muted">Consulta del sueldo del cargo. Actualmente no devengas esta remuneración.</p>}
      <dl className="personal-amounts">
        <Fact label="Sueldo anual vigente"><Money title="Sueldo presidencial vigente" amount={annualUSD} description="Importe anual que fija la ley de remuneración presidencial." /></Fact>
        <Fact label="Equivalente mensual"><Explain title="Equivalente mensual" content={<span className="tooltip-copy">
          Doceava parte del sueldo anual vigente. Hacienda liquida según los días de ejercicio, los tipos vigentes y el pago efectivo.
        </span>}>{monthlyUSD(annualUSD)}</Explain></Fact>
        {pendingUSD > 0 && <Fact label="Sueldo pendiente de cobro"><Money title="Atrasos de Hacienda" amount={pendingUSD} description="Suma de los devengos pendientes de Hacienda a tu nombre. Entran en el saldo al pagarse." /></Fact>}
      </dl>
    </section>
    <section className="appointment-form" aria-label="Movimientos económicos">
      <h3><Explain title="Historial de movimientos efectivos" content={<span className="tooltip-copy">
        Se conservan hasta los últimos {MAX_PERSONAL_MOVEMENTS} abonos y cargos de la cuenta personal, dentro del periodo contable de 24 meses. Tu liquidez, propiedades y obligaciones conservan sus propios saldos.
      </span>}>Movimientos efectivos</Explain></h3>
      {personalFinances.playerMovements.length ? <ul className="personal-movements atlas-scroll">
        {personalFinances.playerMovements.slice().reverse().map(movement => <li key={movement.id}>
          <time dateTime={movement.date}>{formatCalendarDateShort(movement.date)}</time>
          <span className="personal-movement-description"><strong>{movementNames[movement.kind]}</strong>
            {movement.kind === 'multa' && knownJudicialCase(state, movement.ref)
              ? <button type="button" className="civic-link" onClick={() => onReference({ kind: 'judicial-case', id: movement.ref })}>Resolución judicial</button>
              : movement.kind === 'compra-propiedad' && personalFinances.properties.some(row => row.id === movement.ref && row.ownerId === playerId)
                ? <button type="button" className="civic-link" onClick={() => onProperty(movement.ref)}>{movement.description}</button>
                : <small>{movement.description ?? movementSources[movement.kind]}</small>}
          </span>
          <strong className={movement.amountUSD > 0 ? 'opinion-good' : 'opinion-bad'}>
            <Explain title={movementNames[movement.kind]} content={<span className="tooltip-copy">
              {movementSources[movement.kind]} · {movement.id}
            </span>}>{signedUSD(movement.amountUSD)}</Explain>
          </strong>
        </li>)}
      </ul> : <p className="civic-muted">Aún no hay abonos ni cargos registrados.</p>}
    </section>
  </div>;
}
