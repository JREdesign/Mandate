import { useMemo, useState } from 'react';
import { ArrowUpRight, CalendarDays } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { ECONOMY_CONCEPTS, economyBalancePeriod } from '../game/concepts';
import { executiveOfficeId, governmentFormLabel } from '../game/constitution/rules';
import { institutionalOfficeTitle } from '../game/constitution/transitions';
import { latestEconomy, unemploymentRate } from '../game/economy/accounts';
import { ACTIVITY_BY_ID, SECTOR_LABELS } from '../game/economy/activities';
import { realValueAdded } from '../game/economy/production';
import { foreignExecutive } from '../game/foreignLeaders';
import { countryRegions, type LoadedWorldAtlas } from '../game/regions';
import type { GameState, MapRegionMeta, Nation, NewsReference } from '../game/types';
import { ContactCard } from './ContactCard';
import { scenarioGovernmentForm } from '../game/worldData';
import { CountryMarket } from './ExchangePanels';
import { Bars, Cards, quantity } from './IndicatorCharts';
import { NationFlag, RegionFlag } from './NationFlag';
import { TransportInventory } from './TransportInventory';
import { Explain } from './Explain';
import { DiplomaticRelation } from './DiplomaticRelation';
import { CountryDiplomacy } from './CountryDiplomacy';
import { bilateralRelation } from '../game/diplomacy/relations';

const PREVIEW_REGIONS = 9;
const people = (value: number | undefined, millions = false) => Number.isFinite(value)
  ? quantity(millions ? value! * 1_000_000 : value!, 0) : 'Sin datos';
const measure = (value: number | undefined, unit: string) => Number.isFinite(value)
  ? quantity(value!, 2) + unit : 'Sin datos';

function CountryRegions({ state, nationId, atlas, onRegion }: {
  state: GameState; nationId: string; atlas: LoadedWorldAtlas | null; onRegion: (region: MapRegionMeta) => void;
}) {
  const [expanded, setExpanded] = useState(false);
  const rows = useMemo(() => atlas ? countryRegions(nationId, atlas, state) : [], [atlas, nationId, state.regionControllers, state.nations]);
  return <section className="civic-panel">
    <h3>Organización territorial{rows.length > 0 && ` · ${rows.length}`}</h3>
    {!rows.length && <p className="civic-muted">{atlas ? 'Sin regiones cartografiadas para este país.' : 'Cargando atlas territorial…'}</p>}
    <ul className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
      {rows.slice(0, expanded ? rows.length : PREVIEW_REGIONS).map(({ region, controllers }) => {
        const contested = controllers.size !== 1 || !controllers.has(region.nationId);
        const control = [...controllers].map(([id, units]) =>
          (state.nations[id]?.name ?? id) + (controllers.size > 1 ? ` (${units})` : '')).join(' · ');
        return <li key={region.id} className="flex items-start gap-2 rounded border border-mandate-border/60 px-2.5 py-2">
          <RegionFlag region={region} />
          <div className="min-w-0">
            <button type="button" className="civic-link text-left" aria-label={`Ver ${region.name} en el mapa`} onClick={() => onRegion(region)}>{region.name}</button>
            {contested && <small className="mt-1 block leading-snug text-mandate-muted">
              Soberanía en el atlas · {state.nations[region.nationId]?.name ?? region.nationId}<br />Control efectivo · {control}
            </small>}
          </div>
        </li>;
      })}
    </ul>
    {rows.length > PREVIEW_REGIONS && <button type="button" className="civic-link mt-2" aria-expanded={expanded}
      onClick={() => setExpanded(open => !open)}>{expanded ? 'Plegar regiones' : `Ver las ${rows.length} regiones`}</button>}
  </section>;
}

export function CountryProfile({ state, nation, atlas, onRegion, onMeet, onSchedule, onReference, focusAgreement }: {
  state: GameState; nation: Nation; atlas: LoadedWorldAtlas | null; onRegion: (region: MapRegionMeta) => void;
  onMeet: (personId: string) => void; onSchedule?: (personId: string) => void; focusAgreement?: string;
  onReference?: (reference: NewsReference) => void;
}) {
  const domestic = nation.id === state.playerNationId;
  const framework = domestic ? governmentFormLabel(state.constitution.provisions) : scenarioGovernmentForm(nation);
  const economy = domestic ? state.territorialEconomy : undefined;
  const national = economy && latestEconomy(economy);
  const aggregate = state.exchange?.abroad[nation.id];
  const interlocutor = domestic ? undefined : foreignExecutive(state.civic, nation.id);
  const executiveId = domestic ? executiveOfficeId(state) : undefined;
  const executive = domestic
    ? state.civic.contacts.find(person => person.id === executiveId && !person.retiredOn && !person.deceased)
    : interlocutor?.person;
  const executiveRole = executive ? interlocutor?.role ?? institutionalOfficeTitle(state, executive) : undefined;
  const sectors = Object.entries(national?.national.sectors ?? {});
  const totalVab = sectors.reduce((total, [, sector]) => total + sector.realValueAdded, 0);
  const activities = new Map<string, number>();
  for (const region of Object.values(economy?.regions ?? {})) {
    for (const [id, activity] of Object.entries(region.activities))
      activities.set(id, (activities.get(id) ?? 0) + realValueAdded(activity));
  }
  const employment = national?.national.employed.reduce((total, count) => total + count, 0);
  const unemployment = national ? unemploymentRate(national.national) : aggregate?.unemployment;
  const economicPeriod = domestic ? economyBalancePeriod(economy?.history.monthly.at(-1)?.date)
    : `Estimación del escenario a ${formatCalendarDateShort(state.currentDate)}`;
  return <div className="space-y-3" data-testid="country-profile">
    <section className="civic-panel foreign-country-header">
      <NationFlag nation={nation} size="xl" showInfo={false} />
      <div className="min-w-0 flex-1">
        <h3 className="font-display text-xl">{nation.name}</h3>
        {nation.territoryName && nation.territoryName !== nation.name && <p>{nation.territoryName}</p>}
        <dl className="mt-2 grid gap-x-5 gap-y-1.5 sm:grid-cols-2">
          <div><dt className="civic-muted">Capital</dt><dd>{nation.capital || 'Sin datos'}</dd></div>
          <div><dt className="civic-muted">Ubicación</dt><dd>{nation.region}</dd></div>
          {framework && <div><dt className="civic-muted">{domestic ? 'Forma de gobierno' : 'Marco del escenario'}</dt><dd>{framework}</dd></div>}
          <div><dt className="civic-muted">Bloque</dt><dd>{nation.bloc}</dd></div>
        </dl>
      </div>
      {!domestic && <div className="foreign-country-headline">
        <DiplomaticRelation state={state} nationId={nation.id} prominent />
        {onReference && state.exterior && bilateralRelation(state, nation.id) !== undefined &&
          <button type="button" className="foreign-country-entry civic-link"
            onClick={() => onReference({ kind: 'ministry-tab', id: `exteriores/diplomacia/${nation.id}` })}>
            Diplomacia con {nation.name} <ArrowUpRight size={16} aria-hidden="true" />
          </button>}
      </div>}
    </section>
    {!domestic && <CountryDiplomacy state={state} nationId={nation.id} focusAgreement={focusAgreement} onSchedule={onSchedule} onReference={onReference} />}
    <CountryRegions key={nation.id} nationId={nation.id} state={state} atlas={atlas} onRegion={onRegion} />
    {domestic && economy && nation.id === '724' && <details className="civic-panel transport-inventory-disclosure">
      <summary>Infraestructuras de transporte</summary>
      <TransportInventory state={state} />
    </details>}
    <section className="civic-panel">
      <h3>Responsable ejecutivo</h3>
      {executive ? <>
        <ContactCard state={state} contact={executive} onMeet={onMeet} roleLabel={executiveRole} />
        {onSchedule && executive.id !== state.constitution.playerPersonId && <button type="button" className="civic-link mt-2" onClick={() => onSchedule(executive.id)}>
          <CalendarDays className="size-4" aria-hidden="true" /> Solicitar reunión
        </button>}
      </> : <p className="civic-muted">Sin titular ejecutivo registrado.</p>}
    </section>
    <section className="civic-panel">
      <h3>Situación nacional</h3>
      <p className="civic-muted mb-2">{economicPeriod}</p>
      <Cards items={[
        ['Población', people(nation.population, true)],
        ['PIB', <Explain title="PIB" content={`${ECONOMY_CONCEPTS.gdp} ${economicPeriod}. El importe se expresa a ritmo anual.`}>{measure(nation.gdp, ' mil M USD')}</Explain>, 'A ritmo anual'],
        ['Crecimiento económico', <Explain title="Crecimiento económico" content={`${ECONOMY_CONCEPTS.growth} ${economicPeriod}. ${domestic
          ? economy?.history.monthly.length ? ECONOMY_CONCEPTS.growthBasis : 'Tasa de partida.' : 'La cifra es una estimación a ritmo anual.'}`}>
          {measure(nation.gdpGrowth, ' %')}
        </Explain>, domestic && !economy?.history.monthly.length ? 'Tasa de partida' : 'A ritmo anual'],
        ['Ocupación', employment !== undefined ? people(employment) : people(aggregate?.employed, true), 'Personas ocupadas'],
        ['Desempleo', unemployment === undefined ? 'Sin datos' : <Explain title="Desempleo" content={`${ECONOMY_CONCEPTS.unemployment} ${economicPeriod}.`}>{measure(unemployment, ' %')}</Explain>],
        ['Inflación', <Explain title="Inflación" content={`${ECONOMY_CONCEPTS.inflation} Tasa a ritmo anual a ${formatCalendarDateShort(state.currentDate)}.`}>{measure(nation.inflation, ' %')}</Explain>, 'A ritmo anual'],
        ['Estabilidad', measure(nation.stability, ' / 100')],
        ['Tecnología', measure(nation.technology, ' / 100')],
        ['Deuda sobre PIB', <Explain title="Deuda sobre PIB" content={`${ECONOMY_CONCEPTS.debt} ${ECONOMY_CONCEPTS.debtRatio}`}>
          {measure(nation.debtRatio, ' %')}
        </Explain>],
      ]} />
      {totalVab > 0 && <div className="exch-grid mt-3">
        <Bars title="Composición del VAB real" rows={sectors.map(([id, sector]) => ({
          name: SECTOR_LABELS[id as keyof typeof SECTOR_LABELS], value: sector.realValueAdded * 100 / totalVab,
        }))} format={value => quantity(value) + ' %'} />
        <Bars title="Actividades con mayor VAB real" rows={[...activities].sort((a,b) => b[1] - a[1]).map(([id,value]) =>
          ({ name: ACTIVITY_BY_ID[id].name, value }))} format={value => quantity(value) + ' mil M USD constantes'} />
      </div>}
      {!domestic && <CountryMarket state={state} id={nation.id} />}
    </section>
  </div>;
}
