import { ArrowRight, Building2, Scale } from 'lucide-react';
import { COMMUNICATION_CONCEPTS, formatSpanishInteger, formatSpanishNumber } from '../game/concepts';
import type { JusticeFacilityId } from '../game/justice/profile';
import type { JusticeCut } from '../game/justice/types';
import { Explain } from './Explain';
import './justicePortfolio.css';

export function JusticeOperations({ cut, period, goal, onBudget, onStaffing, onWork }: {
  cut: JusticeCut; period: string; goal: number;
  onBudget: (area: 'tribunales' | 'prisiones') => void;
  onStaffing: () => void;
  onWork: (facility: JusticeFacilityId) => void;
}) {
  const capacity = [
    { key: 'places', label: 'Plazas físicas', value: cut.places, detail: 'Total de plazas que existen en los centros penitenciarios. Incluye las que en este momento no pueden utilizarse.' },
    { key: 'effective', label: 'Plazas operativas', value: cut.effectivePlaces, detail: 'Plazas que los centros pueden utilizar para alojar a personas con los recursos de funcionamiento, custodia y mantenimiento de los que disponen.' },
    { key: 'people', label: 'Personas recluidas', value: cut.prisoners, detail: 'Personas que permanecen en prisión. Para este recuento, Justicia suma los ingresos y resta las salidas desde el parte anterior.' },
  ];
  const maximum = Math.max(1, ...capacity.map(row => row.value));

  return <section className="justice-operations" aria-label="Actividad y capacidad de Justicia">
    <header className="treasury-section-head">
      <h3>Actividad y capacidad de Justicia</h3>
      <span className="treasury-caption">{period}</span>
    </header>
    <p>El Ministerio le presenta los medios con los que cuentan juzgados y prisiones. Desde aquí puede estudiar la financiación, la plantilla y las obras. Cada caso queda en manos de los tribunales.</p>
    <div className="justice-operations-grid">
      <section>
        <h4><Scale size={18} aria-hidden="true" /> Tribunales y juzgados</h4>
        <div className="justice-protagonist">
          <Explain title={COMMUNICATION_CONCEPTS.judicialDelay[0]} content={<span className="tooltip-copy">
            {period}. {COMMUNICATION_CONCEPTS.judicialDelay[2]} Para calcular la espera nacional, se da más peso a las regiones donde se resuelven más asuntos.
          </span>}><strong>{formatSpanishNumber(cut.days, 0)} días</strong></Explain>
          <span>de espera estimada</span>
        </div>
        <dl className="justice-court-counts">
          <div><dt>Asuntos pendientes</dt><dd><Explain title="Asuntos pendientes" content={`${period}. Número de asuntos que siguen abiertos en los tribunales del país.`}>
            {formatSpanishInteger(cut.pending)}
          </Explain></dd></div>
          <div><dt>Jueces en servicio</dt><dd><Explain title="Dotación judicial" content={`${period}. La plantilla cambia según cuántos jueces terminan su formación y se incorporan y cuántos dejan el servicio. El objetivo vigente es de ${formatSpanishInteger(goal)} jueces.`}>
            {formatSpanishInteger(cut.judges)}
          </Explain></dd></div>
        </dl>
        <div className="justice-operations-links">
          <button type="button" className="treasury-link" onClick={() => onBudget('tribunales')}>Financiación de tribunales <ArrowRight size={14} aria-hidden="true" /></button>
          <button type="button" className="treasury-link" onClick={onStaffing}>Objetivo de dotación <ArrowRight size={14} aria-hidden="true" /></button>
        </div>
      </section>
      <section>
        <h4><Building2 size={18} aria-hidden="true" /> Centros penitenciarios</h4>
        <dl className="justice-prison-bars">
          {capacity.map(row => <div data-capacity={row.key} key={row.key}>
            <dt>{row.label}</dt>
            <dd><Explain title={row.label} content={`${period}. ${row.detail}`}>{formatSpanishInteger(row.value)}</Explain></dd>
            <div className="justice-capacity-track" aria-hidden="true"><i style={{ width: `${row.value * 100 / maximum}%` }} /></div>
          </div>)}
        </dl>
        <div className="justice-operations-links">
          <button type="button" className="treasury-link" onClick={() => onBudget('prisiones')}>Financiación penitenciaria <ArrowRight size={14} aria-hidden="true" /></button>
          <button type="button" className="treasury-link" onClick={() => onWork('prisiones')}>Inventario y ampliación <ArrowRight size={14} aria-hidden="true" /></button>
        </div>
      </section>
    </div>
  </section>;
}
