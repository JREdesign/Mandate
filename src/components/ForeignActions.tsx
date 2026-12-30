import { useLayoutEffect, useRef, useState } from 'react';
import { foreignActionForecast, foreignActionGroups, foreignActionPurpose, foreignActions, performForeignAction, type ForeignAction } from '../game/diplomacy/actions';
import type { GameState } from '../game/types';
import { Explain } from './Explain';
import type { FinanceUpdate } from './PublicFinance';

const signed = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, signDisplay: 'exceptZero' });

function consequence(forecast: ReturnType<typeof foreignActionForecast>) {
  const points = forecast.points ? `${signed.format(forecast.points)} ${Math.abs(forecast.points) === 1 ? 'punto' : 'puntos'} en la relación bilateral.`
    : 'La relación se mantendría en su límite actual.';
  if (forecast.representation === undefined) return points;
  const presence = forecast.representation === 0 ? 'Las sedes dejarían de prestar servicio.'
    : forecast.representation === 1 ? 'Las sedes volverían a funcionar con los medios disponibles.'
      : `Las sedes operarían al ${signed.format(forecast.representation * 100).replace('+', '')} % de su capacidad actual.`;
  return `${points} ${presence} Los acuerdos en vigor conservan sus condiciones.`;
}

export function ForeignActions({ state, country, update, initialAction }: {
  state: GameState; country: string; update?: FinanceUpdate; initialAction?: ForeignAction;
}) {
  const [action, setAction] = useState<ForeignAction | ''>(initialAction ?? '');
  const [confirm, setConfirm] = useState(false);
  const control = useRef<HTMLSelectElement>(null);
  useLayoutEffect(() => {
    if (!initialAction) return;
    control.current?.scrollIntoView({ block: 'center' });
    control.current?.focus({ preventScroll: true });
  }, [initialAction]);
  const forecast = action ? foreignActionForecast(state, country, action) : undefined;
  const blocked = !forecast || !update || !!forecast.problem;
  const execute = () => {
    if (!action || blocked) return;
    update?.(current => performForeignAction(current, country, action));
    setConfirm(false);
  };

  return <section className="foreign-quick-action" aria-label="Actuación diplomática rápida">
    <div className="foreign-quick-command">
      <label className="foreign-field">
        <strong>Actuación diplomática rápida</strong>
        <select ref={control} value={action} onChange={event => {
          setAction(event.currentTarget.value as ForeignAction | '');
          setConfirm(false);
        }}>
          <option value="">Elige una actuación</option>
          {foreignActionGroups.map(group => <optgroup key={group.title} label={group.title}>
            {group.actions.map(id => <option key={id} value={id}>{foreignActions[id]}</option>)}
          </optgroup>)}
        </select>
      </label>
      {!confirm && <button type="button" className="treasury-action treasury-primary" disabled={blocked}
        onClick={() => forecast?.public || action === 'convocar' ? setConfirm(true) : execute()}>Ejecutar</button>}
    </div>
    {action && forecast && <div className="foreign-quick-reading">
      <p>{foreignActionPurpose[action]}</p>
      {forecast.problem ? <p className="civic-muted" role="status">{forecast.problem}</p>
        : <Explain title="Consecuencia inmediata" content={forecast.praisePoints === undefined
          ? 'La estimación usa las reglas de la orden y los límites de la relación. Cada actuación tiene su propio plazo antes de poder repetirse.'
          : `El elogio puede aportar hasta 1 punto. Cada elogio reduce la eficacia de los siguientes, aunque se dirijan a otros países, y va perdiendo peso durante tres meses.${forecast.praisePoints < 1 ? ` Por los elogios recientes, hoy puede aportar ${signed.format(forecast.praisePoints)} puntos antes de aplicar el límite de la relación.` : ''}`}>
          <span className={forecast.points < 0 ? 'foreign-incidence' : forecast.points > 0 ? 'foreign-positive' : 'civic-muted'}>{consequence(forecast)}</span>
        </Explain>}
    </div>}
    {confirm && forecast && <div className="foreign-confirmation" role="group" aria-label="Confirmación de la orden">
      <p>{forecast.public ? 'La decisión se hará pública.' : 'La convocatoria se comunicará por vía reservada.'} ¿Confirmas la orden?</p>
      <div className="foreign-links">
        <button type="button" className="treasury-action" onClick={() => setConfirm(false)}>Cancelar</button>
        <button type="button" className="treasury-action treasury-primary" disabled={blocked} onClick={execute}>Confirmar orden</button>
      </div>
    </div>}
  </section>;
}
