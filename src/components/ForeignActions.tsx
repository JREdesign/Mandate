import { useState } from 'react';
import { foreignActionForecast, foreignActionGroups, foreignActionPurpose, foreignActions, performForeignAction, type ForeignAction } from '../game/diplomacy/actions';
import type { GameState } from '../game/types';
import { Explain } from './Explain';
import type { FinanceUpdate } from './PublicFinance';

const signed = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 2, signDisplay: 'exceptZero' });

function consequence(forecast: ReturnType<typeof foreignActionForecast>) {
  const points = forecast.points ? `${signed.format(forecast.points)} puntos en la relación bilateral.`
    : 'La relación se mantendría en su límite actual.';
  if (forecast.representation === undefined) return points;
  const presence = forecast.representation === 0 ? 'Las sedes dejarían de prestar servicio.'
    : forecast.representation === 1 ? 'Las sedes volverían a funcionar con los medios disponibles.'
      : `Las sedes operarían al ${signed.format(forecast.representation * 100).replace('+', '')} % de su capacidad actual.`;
  return `${points} ${presence} Los acuerdos en vigor conservan sus condiciones.`;
}

export function ForeignActions({ state, country, update }: { state: GameState; country: string; update?: FinanceUpdate }) {
  const [confirm, setConfirm] = useState<ForeignAction>();
  const nation = state.nations[country].name;
  return <section className="foreign-action-list" aria-label="Actuaciones diplomáticas">
    <h4>Actuaciones diplomáticas</h4>
    <p className="civic-muted">Las órdenes se ejecutan al confirmarlas y no requieren un pago. Si ya has ordenado una actuación, podrás repetirla después de tres meses.</p>
    {foreignActionGroups.map(group => <section key={group.title} className="foreign-action-group">
      <h5>{group.title}</h5>
      {group.actions.map(action => {
        const forecast = foreignActionForecast(state, country, action);
        const prepared = confirm === action;
        const effect = consequence(forecast);
        return <article className="foreign-action-row" key={action}>
          <div>
            <h6>{foreignActions[action]}</h6>
            <p>{foreignActionPurpose[action]}</p>
            <Explain title="Consecuencia inmediata"
              content="La estimación usa las mismas reglas que la orden, incluido el límite de la relación. Las decisiones posteriores del otro Gobierno dependen de la situación.">
              <span className={forecast.points < 0 ? 'foreign-incidence' : 'foreign-positive'}>{effect}</span>
            </Explain>
            {forecast.problem && <p className="civic-muted">{forecast.problem}</p>}
          </div>
          <button type="button" className="treasury-action" aria-label={`Preparar ${foreignActions[action].toLocaleLowerCase('es')}`}
            disabled={!update || !!forecast.problem || prepared} onClick={() => setConfirm(action)}>Preparar orden</button>
          {prepared && <div className="foreign-confirmation" role="group" aria-label="Confirmación de la orden">
            <p><strong>{foreignActions[action]} en relación con {nation}.</strong> {forecast.public ? 'La decisión será pública.' : 'La comunicación será privada.'} {effect}</p>
            {forecast.problem && <p role="status">{forecast.problem}</p>}
            <button type="button" className="treasury-action" onClick={() => setConfirm(undefined)}>Cancelar</button>
            <button type="button" className="treasury-action treasury-primary" disabled={!update || !!forecast.problem} onClick={() => {
              update?.(current => performForeignAction(current, country, action));
              setConfirm(undefined);
            }}>Confirmar orden</button>
          </div>}
        </article>;
      })}
    </section>)}
  </section>;
}
