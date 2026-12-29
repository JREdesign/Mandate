import { Landmark } from 'lucide-react';
import { formatSpanishInteger } from '../game/concepts';
import { foreignRepresentationContext, operationalPosts } from '../game/diplomacy/service';
import type { GameState } from '../game/types';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';

export function foreignRepresentationLabel(embassies: number, consulates: number) {
  return `${formatSpanishInteger(embassies)} ${embassies === 1 ? 'embajada' : 'embajadas'} · ${formatSpanishInteger(consulates)} ${consulates === 1 ? 'consulado' : 'consulados'}`;
}

export const foreignCapacityLabel = (units: number) => `${formatSpanishInteger(units)} ${units === 1 ? 'unidad' : 'unidades'} de capacidad`;

export function ForeignRepresentation({ state, nationId, compact = false }: { state: GameState; nationId: string; compact?: boolean }) {
  const post = state.exterior?.posts[nationId];
  const installed = foreignRepresentationLabel(post?.embassy ? 1 : 0, post?.consulates ?? 0);
  const context = foreignRepresentationContext(state);
  const actual = operationalPosts(state, nationId, context);
  const status = post?.recall === 'retirada' ? 'Representación retirada' : post?.recall === 'consultas' ? 'Representación en consultas'
    : post && (post.embassy || post.consulates) ? 'Representación en servicio' : 'Sin representación';
  return <div className={compact ? 'foreign-indicator' : 'foreign-representation'}>
    {!compact && <Landmark size={20} aria-hidden="true" />}
    <div>
      {compact ? <span className="foreign-indicator-label">Representación diplomática</span> : <strong>{status}</strong>}
      <Explain title="Sedes diplomáticas" content={post
        ? `Número de sedes propias en este país.${post.embassy ? ` La embajada dispone de ${foreignCapacityLabel(post.embassy)}.` : ''}${post.consulates ? ` La red consular dispone de ${foreignCapacityLabel(post.consularCapacity)}.` : ''} Una ampliación aumenta la capacidad de una sede y conserva el recuento.`
        : 'No hay sedes diplomáticas propias en este país. Puedes consultar las opciones de apertura en Construcción.'}>
        <span className="foreign-indicator-value">{installed}</span>
      </Explain>
      {post && <div className="foreign-indicator-note"><Explain title="Capacidad operativa de la representación" content={<>
        <span className="tooltip-copy">Compara el funcionamiento actual con el máximo que el servicio exterior puede aprovechar en un país. Depende de la capacidad instalada, la plantilla, el mantenimiento pagado y el estado de las sedes.</span>
        <span className="tooltip-copy">{status}. La plantilla cubre el {quantity(context.staffing * 100, 1)} % de la dotación de referencia y los pagos cubren el {quantity(context.maintenance * 100, 1)} % del mantenimiento.</span>
      </>}>
        Capacidad operativa <b>{quantity(actual * 100, 0)} %</b>
      </Explain>{compact && post.recall && <span> · {post.recall === 'retirada' ? 'Retirada' : 'En consultas'}</span>}</div>}
      {!post && compact && <span className="foreign-indicator-note">Sin sedes propias</span>}
    </div>
  </div>;
}
