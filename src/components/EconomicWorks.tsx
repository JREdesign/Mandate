import { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { evaluateConstruction, proposeConstruction } from '../game/construction';
import { canExerciseExecutive } from '../game/constitution/rules';
import { economicSites } from '../game/economy/economicFacilities';
import { ECONOMY_INVENTORIES, ECONOMY_SITES, economyInventories } from '../game/economy/portfolioCatalog';
import { ECONOMIC_SECTORS, type EconomicSector } from '../game/economy/types';
import type { Location } from '../game/resources/types';
import type { GameState, NewsReference } from '../game/types';
import { ConstructionAssessment } from './ConstructionAssessment';
import type { ConstructionControls, ConstructionFocus } from './ConstructionPanel';
import { economicWorkIcons, economySectorMarks } from './economicIcons';
import { Explain } from './Explain';
import { ServiceWorks } from './ServiceWorks';
import { TreasuryDialog } from './TreasuryDialog';

const facilities = economyInventories.map(id => ({ id, name: ECONOMY_INVENTORIES[id].name, Icon: economicWorkIcons[id] }));
const sitePurpose = {
  agricultura: 'Facilita ampliaciones y mejoras de los negocios agrarios y pesqueros.',
  industria: 'Facilita la modernización y las ampliaciones de la industria convencional.',
  tecnologia: 'Facilita la inversión en actividades tecnológicas, desde nuevas instalaciones hasta la modernización de equipos.',
  servicios: 'Facilita las inversiones de los comercios y los servicios.',
  energia: 'Facilita las inversiones de las actividades energéticas. La generación de electricidad corresponde a las centrales.',
  construccion: 'Facilita que los negocios de la construcción inviertan en mejorar sus medios y equipos.',
} as const;

export function EconomicWorks({ state, controls, focus, open }: {
  state: GameState; controls: ConstructionControls; focus?: ConstructionFocus; open?: (reference: NewsReference) => void;
}) {
  const [site, selectSite] = useState<EconomicSector>();
  const inventory = economicSites(state);
  return <ServiceWorks ministry="economia" state={state} controls={controls} focus={focus} facilities={facilities} onReference={open}>
    <section className="transport-section">
      <h3>Infraestructuras estratégicas</h3>
      <ul className="construction-strategic-choices">{ECONOMIC_SECTORS.map(sector => {
        const { Icon } = economySectorMarks[sector];
        return <li key={sector}><button type="button" aria-haspopup="dialog" onClick={() => selectSite(sector)}>
          <Icon size={20} aria-hidden="true" /><span>{ECONOMY_SITES[sector].name}</span></button>
          <span className="construction-strategic-stock"><Explain title="Complejos entregados"
            content={`${sitePurpose[sector]} La ayuda es mayor en la región que lo acoge. Depende de su financiación y mantenimiento.`}>
            {inventory.filter(project => project.economySite === sector).length} en servicio
          </Explain></span></li>;
      })}</ul>
    </section>
    {site && <EconomicSiteDraft key={site} state={state} sector={site} controls={controls} close={() => selectSite(undefined)} />}
  </ServiceWorks>;
}

function EconomicSiteDraft({ state, sector, controls, close }: { state: GameState; sector: EconomicSector; controls: ConstructionControls; close: () => void }) {
  const { Icon } = economySectorMarks[sector];
  const { selectPoint, selectingPoint, showDraft, geography, update } = controls;
  const [location, locate] = useState<{ regionId: string; location: Location } | null>(null);
  const proposal = location && { ...location, economicSite: sector };
  const assessment = proposal ? evaluateConstruction(state, proposal, geography) : undefined;
  useEffect(() => () => { selectPoint(); showDraft([]); }, [selectPoint, showDraft]);
  useEffect(() => showDraft(location ? [{ ...location.location, regionId: location.regionId }] : []), [location, showDraft]);
  return <TreasuryDialog title={ECONOMY_SITES[sector].name} subtitle="Construcción estratégica" icon={Icon}
    onClose={close} closeLabel="Cerrar evaluación estratégica" className="construction-dialog" suspended={selectingPoint} footer={<>
      <button type="button" className="treasury-action" onClick={close}>Cerrar</button>
      <button type="button" className="treasury-action treasury-primary" disabled={!proposal || !assessment?.project || !canExerciseExecutive(state)}
        onClick={() => { if (proposal) update(previous => proposeConstruction(previous, proposal, geography)); close(); }}>Aprobar proyecto</button>
    </>}>
    <p>{sitePurpose[sector]} El complejo presta apoyo en su región y comparte una parte menor con el resto del país. El mantenimiento y la capacidad de las empresas para invertir determinan su aprovechamiento.</p>
    <div className="construction-controls"><button type="button" className="treasury-action" onClick={() => selectPoint(locate)}>
      <MapPin size={16} aria-hidden="true" /> {location ? 'Cambiar emplazamiento' : 'Elegir emplazamiento en el mapa'}</button>
      {location && <span>{state.territorialEconomy?.regions[location.regionId]?.name}</span>}
    </div>
    {assessment?.error && <p className="construction-note" role="status" data-tone="risk">{assessment.error}</p>}
    {assessment?.project && <ConstructionAssessment state={state} assessment={assessment} />}
  </TreasuryDialog>;
}
