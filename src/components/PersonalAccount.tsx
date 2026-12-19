import { formatCalendarDateShort } from '../game/calendar';
import { currentGovernment, governmentTermEnd } from '../game/constitution/rules';
import { ledgerToUSD, PRESIDENTIAL_SALARY } from '../game/finance/catalog';
import { presidentialSalaryAnnualUSD } from '../game/finance/presidentialSalary';
import { knownJudicialCase } from '../game/justice/cases/queries';
import { personalBalanceUSD } from '../game/personalFinances';
import type { GameState, NewsReference } from '../game/types';
import { Explain } from './Explain';
import './personalAccount.css';

const wholeDollars = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 0 });
export const wholeUSD = (amount: number) => wholeDollars.format(amount) + ' USD';

export function PersonalBalance({ state, open }: { state: GameState; open?: () => void }) {
  const balance = personalBalanceUSD(state, state.constitution.playerPersonId);
  if (balance === undefined) return null;
  return <Explain title="Saldo personal" focusable={!open}
    content={<span className="tooltip-copy">El saldo en USD completos parte del importe de apertura y se actualiza con los abonos y cargos efectivos.</span>}>
    {open ? <button className="civic-link" type="button" aria-label={`Abrir ficha personal · ${wholeUSD(balance)}`} aria-haspopup="dialog" onClick={open}>
      {wholeUSD(balance)}
    </button> : wholeUSD(balance)}
  </Explain>;
}

const movementNames = { sueldo: 'Sueldo presidencial', multa: 'Multa judicial', audiencia: 'Cargo de audiencia' };
const movementSources = { sueldo: 'Hacienda', multa: 'Resolución judicial', audiencia: 'Audiencia reservada' };

export function PersonalAccount({ state, onReference }: { state: GameState; onReference: (reference: NewsReference) => void }) {
  const { personalFinances, currentDate } = state;
  if (!personalFinances) return null;
  const playerId = state.constitution.playerPersonId;
  const term = currentGovernment(state);
  const ends = governmentTermEnd(state);
  const annualUSD = term?.personId === playerId && term.since <= currentDate && (!ends || ends > currentDate)
    ? presidentialSalaryAnnualUSD(state) : undefined;
  const pendingUSD = (state.finance?.pending ?? []).filter(posting => posting.item === PRESIDENTIAL_SALARY && posting.entity === playerId)
    .reduce((sum, posting) => sum + ledgerToUSD(posting.amount), 0);
  return <section className="appointment-form personal-account" aria-label="Patrimonio personal">
    <h3>Patrimonio personal</h3>
    <dl className="personal-amounts">
      <div><dt>Saldo disponible</dt><dd><PersonalBalance state={state} /></dd></div>
      {annualUSD !== undefined && <div><dt>Sueldo anual previsto</dt><dd><Explain title="Remuneración del cargo"
        content={<span className="tooltip-copy">Importe provisional del escenario. Los abonos se registran en el cierre mensual de Hacienda.</span>}>
        {wholeUSD(annualUSD)}
      </Explain></dd></div>}
      {pendingUSD > 0 && <div><dt>Sueldo pendiente de cobro</dt><dd><Explain title="Atrasos de Hacienda"
        content={<span className="tooltip-copy">Suma de los devengos pendientes de Hacienda a tu nombre. Se incorporan al saldo cuando se pagan.</span>}>
        {wholeUSD(pendingUSD)}
      </Explain></dd></div>}
    </dl>
    <h4>Movimientos efectivos</h4>
    {personalFinances.playerMovements.length ? <ul className="personal-movements atlas-scroll">
      {personalFinances.playerMovements.slice().reverse().map(movement => <li key={movement.id}>
        <time dateTime={movement.date}>{formatCalendarDateShort(movement.date)}</time>
        <span className="personal-movement-description"><strong>{movementNames[movement.kind]}</strong>
          {movement.kind === 'multa' && knownJudicialCase(state, movement.ref)
            ? <button type="button" className="civic-link" onClick={() => onReference({ kind: 'judicial-case', id: movement.ref })}>Resolución judicial</button>
            : <small>{movementSources[movement.kind]}</small>}
        </span>
        <strong className={movement.amountUSD > 0 ? 'opinion-good' : 'opinion-bad'}>
          <Explain title={movementNames[movement.kind]} content={<span className="tooltip-copy">
            {movementSources[movement.kind]} · {movement.kind === 'audiencia' ? 'Cargo personal' : 'Apunte de Hacienda'} {movement.id}
          </span>}>{movement.amountUSD > 0 ? '+' : ''}{wholeUSD(movement.amountUSD)}</Explain>
        </strong>
      </li>)}
    </ul> : <p className="civic-muted">Aún no hay abonos ni cargos registrados.</p>}
  </section>;
}
