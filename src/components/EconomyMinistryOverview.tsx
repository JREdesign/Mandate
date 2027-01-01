import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowRight, ArrowUpRight, BriefcaseBusiness, Minus } from 'lucide-react';
import { economyBalancePeriod } from '../game/concepts';
import { economyGrowthReference, latestEconomy } from '../game/economy/accounts';
import { ACTIVITIES, ACTIVITY_BY_ID, SECTOR_LABELS } from '../game/economy/activities';
import { ECONOMIC_SECTORS, type EconomicSector } from '../game/economy/types';
import { companyFigures, featuredCompanies, ownershipLabel } from '../game/enterprises/queries';
import { ownAccountEmployment } from '../game/enterprises/selfEmployment';
import { economicPrograms, programStatus } from '../game/enterprises/selectivePolicy';
import { programReference } from '../game/enterprises/programs';
import type { Company } from '../game/enterprises/types';
import type { GameState, NewsReference } from '../game/types';
import { AffiliationLogo } from './AffiliationLogo';
import { ActivityCatalogue } from './ActivityCatalogue';
import { ConstructionMetric } from './ConstructionAssessment';
import { money, quantity } from './ConstructionEstimate';
import { economySectorMarks } from './economicIcons';
import { Explain } from './Explain';
import { MinistryCard } from './MinistryCard';
import { TreasuryDialog } from './TreasuryDialog';

const emergence = 'Las cuentas separan una empresa destacada cuando mantiene el crecimiento durante varios meses y reúne suficiente empleo, escala, rentabilidad, liquidez e inversión. Las implantaciones extranjeras pasan por un estudio y una inversión efectiva. Su actividad ya está incluida en el sector.';

function EconomicCompany({ company, open, expanded }: { company: Company; open: (ref: NewsReference) => void; expanded?: boolean }) {
  return <button className={expanded ? 'economy-company-entry' : 'economy-company-mark'} type="button" aria-label={`Consultar ${company.name}`}
    onClick={() => open({ kind: 'company', id: company.id })}>
    <AffiliationLogo name={company.name} initials={company.mark} color="#8063a1" kind={ACTIVITY_BY_ID[company.activityId].name}
      description={`${company.establishment ? 'Implantación extranjera' : 'Empresa nacional'} · ${ownershipLabel(company)} · ${company.status}`} />
    {expanded && <span><strong>{company.name}</strong><small>{company.establishment ? 'Implantación extranjera' : 'Empresa nacional'} · {company.status}</small></span>}
  </button>;
}

export function EconomyMinistryOverview({ state, open, onProgram, onBuild, suspended }: {
  state: GameState; open: (ref: NewsReference) => void; onProgram: (sector: EconomicSector) => void;
  onBuild: () => void; suspended?: boolean;
}) {
  const [sector, detail] = useState<EconomicSector>();
  const economy = state.territorialEconomy!;
  const live = latestEconomy(economy);
  const growth = economyGrowthReference(economy.history, live.date);
  const total = Object.values(live.national.sectors).reduce((sum, item) => sum + item.realValueAdded, 0);
  const companyRows = useMemo(() => featuredCompanies(state).filter(company => !company.establishment || company.establishment.opened)
    .map(company => ({ company, value: companyFigures(state, company).valueAdded }))
    .sort((a, b) => b.value - a.value).map(row => row.company), [state.enterprises, economy]);
  const companies = (id: EconomicSector) => companyRows.filter(company => ACTIVITY_BY_ID[company.activityId].sector === id);
  const active = economicPrograms(state).filter(program => ['Vigente', 'Previsto'].includes(programStatus(state, program)));
  const period = economyBalancePeriod(economy.history.monthly.at(-1)?.date);
  function sectorChange(id: EconomicSector) {
    const base = growth.from.national.sectors[id].realValueAdded;
    return growth.months && base > 0 ? (live.national.sectors[id].realValueAdded / base - 1) * 100 : undefined;
  }
  return <>
    <section className="transport-section economy-productivity">
      <header className="treasury-section-head"><h3>Estructura productiva</h3><span className="treasury-caption">{period}</span></header>
      <div className="ministry-card-grid economy-sector-grid">{ECONOMIC_SECTORS.map(id => {
        const { Icon, color } = economySectorMarks[id];
        const { realValueAdded } = live.national.sectors[id];
        const share = total ? realValueAdded / total * 100 : 0;
        const change = sectorChange(id);
        const Trend = change === undefined || Math.abs(change) < .05 ? Minus : change > 0 ? ArrowUpRight : ArrowDownRight;
        const count = ACTIVITIES.filter(item => item.sector === id).length;
        const firms = companies(id);
        return <MinistryCard key={id} title={SECTOR_LABELS[id]} icon={Icon} accent={color} caption={`${count} actividades`}
          onOpen={() => detail(id)} footer={<div className="economy-sector-marks" role="group" aria-label={`Empresas destacadas de ${SECTOR_LABELS[id]}`}>
            {firms.length ? firms.slice(0, 4).map(company => <EconomicCompany key={company.id} company={company} open={open} />)
              : <small className="treasury-quiet">Sin empresas destacadas</small>}
            {firms.length > 4 && <button type="button" className="treasury-link" aria-label="Ver todas las empresas del sector" onClick={() => detail(id)}>+{firms.length - 4}</button>}
          </div>}>
          <dl className="ministry-card-values">
            <div><dt>Peso económico</dt><dd>
              <Explain title="Peso en el valor añadido nacional" content={`${period}. Es la parte del valor añadido que genera el sector, antes de sumar los impuestos sobre los productos. La actividad de sus empresas ya está incluida.`}>
                <strong className="ministry-card-value">{quantity(share, 1)} %</strong>
              </Explain>
            </dd></div>
            <div><dt>Evolución real</dt><dd>
              <Explain title="Evolución del valor añadido" content={change === undefined ? 'La comparación estará disponible después de que se publique el primer balance mensual.'
                : `Variación real observada en ${growth.months} ${growth.months === 1 ? 'mes' : 'meses'}, a precios de referencia. Se compara con la apertura o con el mismo mes del año anterior, según los balances disponibles.`}>
                <span className="economy-sector-trend" data-direction={change === undefined || Math.abs(change) < .05 ? 'steady' : change > 0 ? 'up' : 'down'}>
                  <Trend size={14} aria-hidden="true" />{change === undefined ? 'Sin comparación' : `${change > 0 ? '+' : ''}${quantity(change, 1)} %`}
                </span>
              </Explain>
            </dd></div>
          </dl>
        </MinistryCard>;
      })}</div>
      <p className="treasury-quiet"><Explain title="Cómo surgen las empresas destacadas" content={emergence}>Cómo surgen las empresas destacadas</Explain></p>
    </section>
    <section className="transport-section">
      <header className="treasury-section-head">
        <h3><BriefcaseBusiness size={19} aria-hidden="true" /> Trabajo por cuenta propia</h3>
        <button type="button" className="treasury-link" onClick={onBuild}>Consultar centros de apoyo <ArrowRight size={14} aria-hidden="true" /></button>
      </header>
      <p className="transport-caption"><Explain title="Ocupación por cuenta propia" content="Estimación de quienes trabajan en su propio negocio dentro del empleo privado de cada actividad. Se cuenta una persona por negocio y ya forma parte del empleo total.">
        {quantity(ownAccountEmployment(state), 0)} personas ocupadas por cuenta propia
      </Explain></p>
    </section>
    {sector && <SectorDetail key={sector} sector={sector} state={state} companies={companies(sector)} active={active.filter(item => item.scope.sector === sector)}
      period={period} open={open} onFinance={() => { detail(undefined); onProgram(sector); }} close={() => detail(undefined)} suspended={suspended} />}
  </>;
}

function SectorDetail({ sector, state, companies, active, period, open, onFinance, close, suspended }: {
  sector: EconomicSector; state: GameState; companies: Company[]; active: ReturnType<typeof economicPrograms>; period: string;
  open: (ref: NewsReference) => void; onFinance: () => void; close: () => void; suspended?: boolean;
}) {
  const [view, setView] = useState<'actividades' | 'empresas' | 'territorio'>('actividades');
  const { Icon } = economySectorMarks[sector];
  const snapshot = latestEconomy(state.territorialEconomy!);
  const row = snapshot.national.sectors[sector];
  const regions = Object.entries(snapshot.regions).sort((a, b) => b[1].sectors[sector].realValueAdded - a[1].sectors[sector].realValueAdded);
  return <TreasuryDialog title={SECTOR_LABELS[sector]} subtitle="Estructura productiva" icon={Icon} closeLabel="Cerrar detalle del sector"
    onClose={close} suspended={suspended} footer={<>
      {state.exchange && <button type="button" className="treasury-link" onClick={() => open({ kind: 'nation-subject', id: `economia:produccion-comercio:sector/${sector}` })}>
        Actividades del sector en Estado de la nación <ArrowUpRight size={14} aria-hidden="true" />
      </button>}
      <button type="button" className="treasury-action treasury-primary" onClick={onFinance}>Preparar financiación</button>
    </>}>
    <dl className="budget-costs economy-detail-metrics">
      <ConstructionMetric label="Valor añadido" explanation={`${period}. Riqueza generada por el sector después de descontar sus insumos, a precios de referencia y a ritmo anual.`}>{money(row.realValueAdded)}</ConstructionMetric>
      <ConstructionMetric label="Empleo del sector" explanation={`${period}. Personas que trabajan en las actividades del sector, incluidas las empresas destacadas.`}>{quantity(row.employed, 0)}</ConstructionMetric>
      <ConstructionMetric label="Programas previstos y vigentes" explanation="Actuaciones selectivas aprobadas para el sector o alguna de sus actividades. La lista incluye los ámbitos regionales.">{active.length}</ConstructionMetric>
    </dl>
    {active.length > 0 && <div className="economy-sector-programs">{active.map(program => <button key={program.id} type="button" className="treasury-link"
      onClick={() => open(programReference(program.id))}>{program.label}</button>)}</div>}
    <nav className="treasury-periods" aria-label="Detalle del sector">
      {(['actividades', 'empresas', 'territorio'] as const).map(id => <button key={id} type="button" className="treasury-action" aria-pressed={id === view}
        onClick={() => setView(id)}>{id[0].toLocaleUpperCase('es') + id.slice(1)}</button>)}
    </nav>
    {view === 'actividades' && <ActivityCatalogue state={state} initialSector={sector} onReference={open} />}
    {view === 'empresas' && (companies.length ? <div className="economy-company-list">
      {companies.map(company => <EconomicCompany key={company.id} company={company} open={open} expanded />)}
    </div> : <p className="treasury-quiet">Todavía no hay empresas destacadas en este sector.</p>)}
    {view === 'territorio' && <ul className="economy-region-list">{regions.map(([id, figures]) => <li key={id}>
      <button type="button" className="treasury-link" onClick={() => open({ kind: 'region', id })}>{state.territorialEconomy!.regions[id].name}</button>
      <Explain title="Valor añadido regional del sector" content={`${period}. Estimación a ritmo anual en USD a precios de referencia.`}>{money(figures.sectors[sector].realValueAdded)}</Explain>
    </li>)}</ul>}
  </TreasuryDialog>;
}
