import { useId } from 'react';
import { Gem, MapPin, X } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { ACTIVITY_BY_ID } from '../game/economy/activities';
import { count } from '../game/economy/labor';
import { GRADES, QUALIFICATIONS } from '../game/economy/types';
import { RESOURCES, type ResourceId } from '../game/resources/catalog';
import { latestResources } from '../game/resources/history';
import { resourceProfileById } from '../game/resources/model';
import { facilityType, facilityUnit } from '../game/resources/queries';
import { activityForSite, facilityParameters } from '../game/resources/technologies';
import { MODERNIZATION, STATUS_LABELS, type Deposit, type Facility, type PhysicalTarget } from '../game/resources/types';
import type { LoadedWorldAtlas } from '../game/regions';
import { MetricGrid } from './EconomyPanels';
import { capacityText, co2, commodityAmount, euros, physicalNumber, physicalShare, powerAmount,
  ResourceSection, ResourceTable, type ResourceViewProps } from './ResourcePanels';
import { facilityIcon } from './facilityIcon';
import { useDraggableWindow } from './useDraggableWindow';

function DepositContents({ deposit, territorial, navigation }: ResourceViewProps & { deposit: Deposit }) {
  const physical = territorial.resources!;
  const profile = resourceProfileById(physical.profileId)!;
  const resource = RESOURCES[deposit.resource];
  const remaining = physical.reserves[deposit.id];
  const sites = Object.values(profile.facilities).filter(site => site.kind === 'extraction' && site.depositId === deposit.id);
  const proven = deposit.reserve.kind === 'verified';
  return <div className="space-y-3">
    <MetricGrid values={[
      { label: 'Recurso', value: resource.name },
      { label: 'Reserva explotable', value: remaining === undefined ? 'Desconocida' : commodityAmount(remaining, resource.unit) },
      { label: 'Referencia de reserva', value: deposit.reserve.kind === 'unknown' ? 'Presencia o dotación conocida'
        : proven ? 'Verificada en la referencia' : 'Estimación de simulación' },
      { label: 'Potencial de aprovechamiento', value: physicalShare(deposit.viability) },
      { label: 'Estado', value: remaining === 0 ? 'Reserva agotada' : sites.some(site => physical.current.facilities[site.id].output > 0) ? 'En explotación' : 'Sin extracción' },
    ]} />
    {deposit.reserve.geologicalContext && <p className="text-sm">{deposit.reserve.geologicalContext}</p>}
    {deposit.quality && <p className="text-sm">{deposit.quality}</p>}
    <button className="civic-link" type="button" onClick={() => navigation.resource(deposit.resource)}>Ver balance de {resource.name.toLowerCase()}</button>
    {!!sites.length && <ResourceSection title="Explotaciones">
      {sites.map(site => <button className="civic-link block" type="button" key={site.id} onClick={() => navigation.open({ kind: 'facility', id: site.id })}>{site.name}</button>)}
    </ResourceSection>}
    {deposit.reserve.kind !== 'unknown' && <ResourceSection title="Evolución de la reserva">
      <ResourceTable columns={['Fecha', 'Existencias']}>
        <tr><th scope="row">Partida · {formatCalendarDateShort(physical.history.initial.from)}</th>
          <td>{commodityAmount(deposit.reserve.amount, resource.unit)}</td></tr>
        {[...physical.history.annual.filter(cut => cut.to < (physical.history.monthly[0]?.to ?? '')),
          ...physical.history.monthly.slice(-12)].filter(cut => cut.reserves[deposit.id] !== undefined).map(cut => <tr key={cut.to}>
          <th scope="row">{formatCalendarDateShort(cut.to)}</th><td>{commodityAmount(cut.reserves[deposit.id], resource.unit)}</td>
        </tr>)}
      </ResourceTable>
    </ResourceSection>}
  </div>;
}

function FacilityContents({ site, territorial, navigation }: ResourceViewProps & { site: Facility }) {
  const physical = territorial.resources!;
  const profile = resourceProfileById(physical.profileId)!;
  const operational = physical.facilities[site.id];
  const data = physical.current.facilities[site.id];
  const tech = facilityParameters(site, operational.level);
  const latest = latestResources(physical);
  const deposit = site.kind === 'extraction' ? profile.deposits[site.depositId] : undefined;
  const inputs = Object.entries(data.inputs) as [ResourceId, number][];
  const unit = facilityUnit(site);
  return <div className="space-y-3">
    <p className="civic-muted">{physical.history.monthly.length ? 'Cierre del ' : 'Proyección inicial hasta el '}{formatCalendarDateShort(latest.to)}</p>
    <MetricGrid values={[
      { label: 'Tipo', value: facilityType(site) },
      { label: 'Actividad económica', value: ACTIVITY_BY_ID[activityForSite(site)].name },
      { label: 'Estado operativo', value: STATUS_LABELS[data.status] },
      ...(site.openingYear ? [{ label: 'Puesta en marcha', value: String(site.openingYear) }] : []),
    ]} />
    <ResourceSection title="Producción y uso de capacidad">
      <MetricGrid values={[
        { label: site.kind === 'refinery' ? 'Capacidad de tratamiento de crudo' : 'Capacidad instalada', value: capacityText(site) },
        { label: 'Producción efectiva', value: commodityAmount(data.output, unit) },
        { label: 'Producción potencial del periodo', value: commodityAmount(data.potential, unit) },
        { label: 'Utilización de la capacidad', value: physicalShare(data.utilization) },
        { label: 'Coste operativo variable estimado', value: euros(data.operatingCost) },
        ...(site.kind !== 'power' ? [{ label: 'Electricidad consumida', value: powerAmount(data.electricity) }] : []),
      ]} />
      {inputs.length > 0 && <ResourceTable columns={['Insumo', 'Consumido']}>
        {inputs.map(([id, amount]) => <tr key={id}><th scope="row"><button className="civic-link" type="button" onClick={() => navigation.resource(id)}>{RESOURCES[id].name}</button></th>
          <td>{commodityAmount(amount, RESOURCES[id].unit)}</td></tr>)}
      </ResourceTable>}
    </ResourceSection>
    <ResourceSection title="Tecnología y conservación">
      <MetricGrid values={[
        { label: 'Nivel de modernización', value: operational.level + ' · ' + MODERNIZATION[operational.level] },
        { label: 'Conservación', value: physicalShare(operational.condition) },
        { label: site.kind === 'refinery' ? 'Rendimiento de refino' : site.kind === 'power' && inputs.length ? 'Eficiencia de conversión' : 'Eficiencia relativa',
          value: physicalShare(data.efficiency) },
        { label: 'Seguridad laboral simulada', value: physicalShare(data.safety) },
        { label: 'Vida útil orientativa', value: tech.life + ' años' },
      ]} />
    </ResourceSection>
    <ResourceSection title="Empleo directo">
      <MetricGrid values={[
        { label: 'Puestos', value: physicalNumber(count(data.jobs)) },
        { label: 'Ocupados', value: physicalNumber(count(data.employed)) },
        { label: 'Vacantes', value: physicalNumber(count(data.vacancies)) },
      ]} />
      <ResourceTable columns={['Cualificación', 'Puestos requeridos', 'Cualificación de los ocupados', 'Vacantes']}>
        {GRADES.map(grade => <tr key={grade}><th scope="row">{QUALIFICATIONS[grade]}</th>
          <td>{physicalNumber(data.jobs[grade])}</td><td>{physicalNumber(data.employed[grade])}</td><td>{physicalNumber(data.vacancies[grade])}</td></tr>)}
      </ResourceTable>
    </ResourceSection>
    <ResourceSection title="Medio ambiente">
      <MetricGrid values={[
        { label: 'Emisiones directas', value: co2(data.co2) },
        ...(data.biogenicCo2 ? [{ label: 'Emisiones biogénicas', value: co2(data.biogenicCo2) }] : []),
        { label: 'Consumo de agua', value: commodityAmount(data.water, 'm³') },
        { label: 'Carga ambiental local simulada', value: physicalNumber(data.pressure) + ' u.' },
      ]} />
    </ResourceSection>
    {deposit && <ResourceSection title="Yacimiento asociado">
      <button className="civic-link" type="button" onClick={() => navigation.open({ kind: 'deposit', id: deposit.id })}>{deposit.name}</button>
      <p className="text-sm">{deposit.reserve.kind === 'unknown' ? 'Reserva sin cuantificar' : 'Reserva restante · '
        + commodityAmount(physical.reserves[deposit.id] ?? 0, unit) + (deposit.reserve.kind === 'estimated' ? ' (estimación)' : '')}</p>
    </ResourceSection>}
  </div>;
}

export function PhysicalDetailWindow({ territorial, navigation, target, atlas, onClose }: ResourceViewProps & {
  target: PhysicalTarget; atlas: LoadedWorldAtlas | null; onClose: () => void;
}) {
  const labelId = useId();
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const physical = territorial.resources;
  const profile = physical && resourceProfileById(physical.profileId);
  if (!profile) return null;
  const site = target.kind === 'facility' ? profile.facilities[target.id] : undefined;
  const deposit = target.kind === 'deposit' ? profile.deposits[target.id] : undefined;
  const entity = site ?? deposit;
  if (!entity) return null;
  const Icon = site ? facilityIcon(site) : Gem;
  const region = territorial.regions[entity.regionId];
  const position = entity.location;
  const province = position?.provinceId && atlas?.regionsById[position.provinceId]?.name;
  return <section ref={windowRef} role="dialog" aria-labelledby={labelId}
    className="fixed top-[calc(var(--hud-bar-height)+1rem)] right-4 z-[39] flex max-h-[min(650px,calc(100dvh-var(--hud-bar-height)-6rem))] w-[min(460px,calc(100vw-2rem))] flex-col overflow-hidden border-t border-mandate-accent bg-mandate-panel shadow-2xl"
    data-testid="physical-detail">
    <header {...dragHandle} className="flex items-start gap-3 border-b border-mandate-border p-3">
      <Icon className="mt-1 size-5 shrink-0 text-mandate-accent" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <h2 id={labelId} className="font-display font-semibold text-mandate-text">{entity.name}</h2>
        <p className="text-xs text-mandate-muted">{[region.name, province].filter(Boolean).join(' · ')}</p>
      </div>
      <button type="button" className="map-control grid size-8 shrink-0 place-items-center" aria-label="Cerrar ficha física" onClick={onClose}>
        <X className="size-4" aria-hidden="true" />
      </button>
    </header>
    <div className="civic atlas-scroll min-h-0 flex-1 space-y-3 overflow-y-auto p-3">
      <div className="flex flex-wrap gap-3">
        <button type="button" className="civic-link" onClick={() => navigation.region(region.id)}>Ficha regional</button>
        {position && <button type="button" className="civic-link" onClick={() => navigation.locate(target)}>
          <MapPin className="size-3.5" aria-hidden="true" /> Localizar en el mapa</button>}
      </div>
      {position ? <p className="civic-muted">{position.locality ? 'Ubicación aproximada · ' + position.locality
        : physicalNumber(position.lat) + '°, ' + physicalNumber(position.lon) + '°'}</p>
        : <p className="civic-muted">Capacidad o dotación regional agregada.</p>}
      {site && <FacilityContents territorial={territorial} navigation={navigation} site={site} />}
      {deposit && <DepositContents territorial={territorial} navigation={navigation} deposit={deposit} />}
      <p className="civic-muted">{entity.source}. Los parámetros operativos y laborales son estimaciones de juego.{site?.notes && ' ' + site.notes}</p>
    </div>
  </section>;
}
