import { Fragment, useId } from 'react';
import {
  Briefcase,
  Building2,
  CalendarClock,
  ChartNoAxesCombined,
  ChevronUp,
  Church,
  Coins,
  Compass,
  createLucideIcon,
  Drama,
  Factory,
  FileSignature,
  FlaskConical,
  Globe2,
  GraduationCap,
  HardHat,
  Handshake,
  HeartHandshake,
  House,
  Landmark,
  Leaf,
  Map,
  MessageSquareText,
  Mountain,
  Network,
  Scale,
  ScrollText,
  Shield,
  Stethoscope,
  Swords,
  TrendingUp,
  Truck,
  Users,
  Vote,
  Wheat,
  type LucideIcon,
} from 'lucide-react';
import type { MinistryId } from '../game/ministries';
import { SPECIALIZED_MINISTRY_TABS } from '../game/ministryCapabilities';
import { GAME_MENUS, type GameMenuId, type GameWindowTarget } from '../game/navigation';
import type { MapLayers } from '../game/resources/mapLayers';
import { MapLayerSelector } from './PhysicalMapLayers';
import type { ThematicLayerId } from '../game/thematicLayers';
import type { GameState } from '../game/types';

export type DockMenuId = GameMenuId | 'capas';

const specializedOrder = new globalThis.Map<string, number>(Object.keys(SPECIALIZED_MINISTRY_TABS).map((id, index) => [id, index]));
const ministryPosition = (id: string) => specializedOrder.get(id) ?? specializedOrder.size;

interface MinistryDockProps {
  state: GameState;
  activeMenu: DockMenuId | null;
  openWindow: GameWindowTarget | null;
  onSelectMenu: (menu: DockMenuId | null) => void;
  onSelectWindow: (target: GameWindowTarget) => void;
  mapLayers: MapLayers;
  hasPhysicalLayers: boolean;
  onChangeMapLayers: (layers: MapLayers) => void;
  thematic?: ThematicLayerId;
  onThematic?: (id?: ThematicLayerId) => void;
}

const menuIcons: Record<GameMenuId, LucideIcon> = {
  estado: Landmark,
  ministerios: Briefcase,
  sociedad: Users,
  territorio: Map,
  internacional: Globe2,
  indicadores: ChartNoAxesCombined,
};

const ministryIcons: Record<MinistryId, LucideIcon> = {
  exteriores: Globe2,
  hacienda: Coins,
  interior: Shield,
  defensa: Swords,
  economia: TrendingUp,
  justicia: Scale,
  educacion: GraduationCap,
  trabajo: Briefcase,
  'medio-ambiente': Leaf,
  sanidad: Stethoscope,
  agricultura: Wheat,
  industria: Factory,
  ciencia: FlaskConical,
  transporte: Truck,
  cultura: Drama,
  'asuntos-sociales': HeartHandshake,
  vivienda: House,
};

const Hemicycle = createLucideIcon('Hemicycle', [
  ['path', { d: 'M3 17a9 9 0 0 1 18 0M7 17a5 5 0 0 1 10 0', strokeDasharray: '.1 3.1', strokeWidth: '2.4', key: 'seats' }],
  ['path', { d: 'M3 20h18M11 17h2', key: 'floor' }],
]);

const sectionIcons: Record<Exclude<GameWindowTarget, { menu: 'ministerios' }>['id'], LucideIcon> = {
  constitucion: ScrollText,
  gobierno: Landmark,
  parlamento: Hemicycle,
  legislacion: FileSignature,
  presidencia: Landmark,
  partidos: Users,
  elecciones: Vote,
  agenda: CalendarClock,
  'opinion-publica': MessageSquareText,
  personalidades: Users,
  empresas: Briefcase,
  asociaciones: Network,
  sindicatos: Handshake,
  religiones: Church,
  sectas: Compass,
  regiones: Map,
  ciudades: Building2,
  'recursos-naturales': Mountain,
  'obras-publicas': HardHat,
  paises: Globe2,
  'organizaciones-internacionales': Network,
  conflictos: Shield,
  'estado-nacion': ChartNoAxesCombined,
};

export function renderMinistryIcon(id: MinistryId, className = 'size-3.5') {
  const Icon = ministryIcons[id];
  return <Icon className={className} aria-hidden="true" />;
}

export function renderGameSectionIcon(target: GameWindowTarget, className = 'size-3.5') {
  if (target.menu === 'ministerios') return renderMinistryIcon(target.id, className);
  const Icon = sectionIcons[target.id];
  return <Icon className={className} aria-hidden="true" />;
}

export function MinistryDock({ state, activeMenu, openWindow, onSelectMenu, onSelectWindow, mapLayers, hasPhysicalLayers, onChangeMapLayers, thematic, onThematic }: MinistryDockProps) {
  const dockId = useId();

  return (
    <nav
      data-map-ui="true"
      data-testid="ministry-dock"
      aria-label="Menús del juego"
      onPointerDown={event => event.stopPropagation()}
      onWheel={event => event.stopPropagation()}
      className="ministry-dock relative flex w-full min-w-0 flex-wrap items-center gap-1.5 self-center"
    >
      {GAME_MENUS.map(menu => {
        const Icon = menuIcons[menu.id];
        const sections = menu.id === 'ministerios'
          ? [...menu.sections].sort((a, b) => ministryPosition(a.target.id) - ministryPosition(b.target.id))
          : menu.sections;
        const isDirect = menu.sections.length === 1;
        const expanded = !isDirect && activeMenu === menu.id;
        const triggerId = `${dockId}-${menu.id}`;
        const sectionsId = `${triggerId}-sections`;
        return (
          <Fragment key={menu.id}>
            <button
              id={triggerId}
              type="button"
              data-testid={`ministry-btn-${menu.id}`}
              data-window-open={openWindow?.menu === menu.id}
              aria-haspopup={isDirect ? 'dialog' : undefined}
              aria-expanded={isDirect ? undefined : expanded}
              aria-controls={expanded ? sectionsId : undefined}
              onClick={() => {
                if (isDirect) {
                  onSelectMenu(null);
                  onSelectWindow(menu.sections[0].target);
                } else {
                  onSelectMenu(expanded ? null : menu.id);
                }
              }}
              className="ministry-trigger ministry-button map-control group pointer-events-auto flex h-11 items-center gap-1.5 text-sm font-semibold"
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span>{menu.label}</span>
              {!isDirect && (
                <ChevronUp className="ministry-chevron size-3.5 shrink-0 transition-transform group-aria-expanded:rotate-180" aria-hidden="true" />
              )}
            </button>
            {expanded && (
              <div
                id={sectionsId}
                role="group"
                aria-labelledby={triggerId}
                data-testid="ministry-subdock"
                className={`ministry-subdock atlas-scroll pointer-events-auto grid gap-1 ${menu.id === 'ministerios' ? 'ministry-portfolio-list' : ''}`}
              >
                {sections.map(({ label, target }) => (
                  <button
                    key={target.id}
                    type="button"
                    data-testid={target.menu === 'ministerios' ? `ministry-btn-${target.id}` : `subfn-${target.menu}-${target.id}`}
                    aria-haspopup="dialog"
                    onClick={() => onSelectWindow(target)}
                    className="ministry-button map-control flex min-w-0 items-center gap-1.5 text-left text-xs font-medium"
                  >
                    <span className="shrink-0">{renderGameSectionIcon(target)}</span>
                    <span>{label}</span>
                  </button>
                ))}
              </div>
            )}
          </Fragment>
        );
      })}
      <MapLayerSelector state={state} layers={mapLayers} hasPhysicalLayers={hasPhysicalLayers} expanded={activeMenu === 'capas'}
        onToggle={() => onSelectMenu(activeMenu === 'capas' ? null : 'capas')} onChange={onChangeMapLayers} thematic={thematic} onThematic={onThematic} />
    </nav>
  );
}
