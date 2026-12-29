import './finance.css';
import { fiscalBalanceReport } from '../game/finance/reports';
import { fiscalMonthLabel } from '../game/finance/history';
import { ECONOMY_CONCEPTS, economyBalancePeriod, formatSpanishNumber } from '../game/concepts';
import { formatUsdExact } from '../game/nationState';
import React, { useMemo, useState } from 'react';
import { useDraggableWindow } from './useDraggableWindow';
import {
  ArrowLeft,
  CalendarDays,
  Check,
  Compass,
  Grid2X2,
  Minus,
  Newspaper,
  Pause,
  Play,
  Plus,
  Search,
  Square,
  X,
} from 'lucide-react';
import {
  MapCity,
  MapRegionMeta,
  GameState,
  Nation,
  ScheduledEvent,
  SimulatedNewsEvent,
  SimulationSpeed,
  TimeAdvanceStep,
} from '../game/types';
import { MEETING_SLOTS } from '../game/appointments';
import { meetingDuration } from '../game/meetingSession';
import {
  addDays,
  agendaKindLabel,
  formatCalendarDateCompact,
  formatCalendarDateLong,
} from '../game/calendar';
import { formatClockTime } from '../game/simulation';
import {
  getCityControllerId,
  getRegionControllerId,
  isCityVisibleOnMap,
  LoadedWorldAtlas,
  normalizeSearchText,
} from '../game/regions';
import {
  buildNewsTickerSegment,
  computeNewsTickerDurationSeconds,
  formatEditionDate,
  formatNewsTickerDate,
  selectNewsTickerItems,
} from '../game/newsEditorial';
import { newsHeadline } from '../game/news';
import { meetingGuestOffice } from '../game/personality';
import { NationFlag } from './NationFlag';
import { Explain } from './Explain';
import { ContactPortrait } from './ContactPortrait';

interface TopHudBarProps {
  finance?: import('../game/finance/types').Finance;
  economyBalanceDate?: string;
  extraControl?: React.ReactNode;
  onFinance?: () => void;
  onOpenCountry: () => void;
  player: Nation;
  atlas: LoadedWorldAtlas | null;
  nations: Record<string, Nation>;
  regionControllers: Record<string, string>;
  zoom: number;
  showRegionBorders: boolean;
  currentDate: string;
  minutesOfDay: number;
  dayCount: number;
  simSpeed: SimulationSpeed;
  activeFastForwardStep: TimeAdvanceStep | null;
  pendingAgendaCount: number;
  calendarOpen: boolean;
  newsOpen: boolean;
  unreadNewsCount: number;
  newsFeed: SimulatedNewsEvent[];
  hideNewsTicker?: boolean;
  dueEventsToday: ScheduledEvent[];
  meetingState: GameState;
  stoppedEarlyForEvent: boolean;
  onBackToTitle: () => void;
  onToggleRegionBorders: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  onResetCamera: () => void;
  onJumpToRegion: (region: MapRegionMeta) => void;
  onJumpToCity: (city: MapCity) => void;
  onToggleCalendar: () => void;
  onToggleNews: () => void;
  onOpenNews: (id?: string) => void;
  onSetSimSpeed: (speed: SimulationSpeed) => void;
  onStartFastForward: (step: TimeAdvanceStep) => void;
  onCancelFastForward: () => void;
  onDismissDueEvents: () => void;
  onOpenCalendarToToday: () => void;
  onBeginAppointment: (id: string) => void;
  onOpenAgendaNote?: (date: string) => void;
  onCompleteAgendaNote?: (noteId: string) => void;
  onPostponeAgendaNote?: (noteId: string, nextDate: string) => void;
}

function DueAgendaNotice({
  events,
  currentDate,
  dateLabel,
  meeting,
  meetingState,
  stoppedEarlyForEvent,
  onDismiss,
  onOpenCalendar,
  onBeginAppointment,
  onOpenAgendaNote,
  onCompleteAgendaNote,
  onPostponeAgendaNote,
}: {
  events: ScheduledEvent[];
  currentDate: string;
  dateLabel: string;
  meeting?: ScheduledEvent;
  meetingState: GameState;
  stoppedEarlyForEvent: boolean;
  onDismiss: () => void;
  onOpenCalendar: () => void;
  onBeginAppointment: (id: string) => void;
  onOpenAgendaNote?: (date: string) => void;
  onCompleteAgendaNote?: (noteId: string) => void;
  onPostponeAgendaNote?: (noteId: string, nextDate: string) => void;
}) {
  const { windowRef, dragHandle } = useDraggableWindow<HTMLElement>();
  const [postponingNoteId, setPostponingNoteId] = useState<string | null>(null);
  const [postponeDate, setPostponeDate] = useState(() => addDays(currentDate, 1));
  const orderedEvents = meeting ? [meeting, ...events.filter(event => event.id !== meeting.id)] : events;
  const meetingTime = meeting?.meeting && formatClockTime(MEETING_SLOTS[meeting.meeting.slot].minute);
  const person = meeting?.meeting && meetingState.civic.contacts.find(row => row.id === meeting.meeting!.personId);
  const office = person && meetingGuestOffice(meetingState, person);
  const date = meeting ? formatCalendarDateLong(meeting.date) : dateLabel;

  return (
    <section
      ref={windowRef}
      role="status"
      aria-label={meeting ? 'Partida pausada por una reunión' : 'Citas de la agenda alcanzadas hoy'}
      data-map-ui="true"
      data-testid="due-events-banner"
      onPointerDown={(event) => event.stopPropagation()}
      onWheel={(event) => event.stopPropagation()}
      className={meeting
        ? 'atlas-scroll fixed inset-0 z-[46] m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100vw-2rem)] max-w-2xl overflow-auto border border-mandate-border border-t-2 border-t-mandate-accent bg-mandate-panel p-5 text-center shadow-2xl sm:p-8'
        : 'fixed top-[var(--hud-panel-top)] right-5 z-20 w-[min(380px,calc(100vw-2.5rem))] border-t border-mandate-accent/70 bg-mandate-canvas/97 p-3.5 shadow-lg'}
    >
      <header {...dragHandle}>
        <h2 className={meeting
          ? 'flex items-center justify-center gap-2 text-base font-semibold text-mandate-accent'
          : 'text-[11px] font-medium text-mandate-accent'}>
          {meeting && <Pause className="size-5" aria-hidden="true" />}
          {meeting ? 'Reunión programada' : stoppedEarlyForEvent ? 'Simulación detenida por cita en agenda' : 'Agenda del día'}
        </h2>
        {!meeting && <p className="mt-0.5 font-mono-num text-xs font-semibold text-mandate-text">{date}</p>}
      </header>

      <ul className={meeting ? 'mt-5 space-y-4 border-t border-mandate-border pt-5' : 'mt-2.5 space-y-2 border-t border-mandate-border pt-2.5'}>
        {orderedEvents.map(event => (
          <li key={event.id} className="text-xs">
            {event.id === meeting?.id ? <>
              {person && <div className="mx-auto mb-2 h-24 w-20 border border-mandate-border bg-mandate-canvas/70" aria-hidden="true">
                <ContactPortrait person={person} state={meetingState} />
              </div>}
              <p className="text-2xl leading-tight font-semibold wrap-break-word text-mandate-text sm:text-3xl">{person?.name ?? event.title}</p>
              {office && <p className="mt-1 text-base font-semibold text-mandate-light">{office.role}</p>}
              {office?.affiliation && <p className="mt-0.5 text-sm text-mandate-muted">{office.affiliation}</p>}
              <p className="mt-3 text-sm text-mandate-muted">
                {date}{meetingTime && ` · ${meetingTime} · ${meetingDuration(event.meeting)} min`}
              </p>
              {event.meeting && <p className="mt-0.5 text-sm text-mandate-light">
                {event.meeting.custodyCaseId ? 'Visita penitenciaria discreta' : event.meeting.visibility === 'publica' ? 'Reunión pública' : 'Reunión discreta'}
              </p>}
            </> : (
              <div className="flex items-start justify-between gap-2">
                <span className={event.agendaNoteId ? 'font-semibold wrap-break-word text-mandate-text' : 'truncate font-semibold text-mandate-text'}>{event.title}</span>
                <span className="shrink-0 text-[11px] text-mandate-muted">{agendaKindLabel(event)}</span>
              </div>
            )}
            {event.notes && <p className={event.id === meeting?.id ? 'mt-2 text-sm text-mandate-muted' : 'mt-0.5 text-[11px] leading-snug text-mandate-muted'}>{event.notes}</p>}
            {event.agendaNoteId && (
              <div className="mt-2 flex flex-col gap-1.5" data-testid={`due-note-actions-${event.agendaNoteId}`}>
                <div className="flex flex-wrap items-center gap-1.5">
                  {onOpenAgendaNote && (
                    <button
                      type="button"
                      className="map-control px-2 py-1 text-[11px] font-medium"
                      onClick={() => onOpenAgendaNote(event.date)}
                    >
                      Abrir agenda
                    </button>
                  )}
                  {onCompleteAgendaNote && (
                    <button
                      type="button"
                      className="map-control flex items-center gap-1 px-2 py-1 text-[11px] font-medium"
                      onClick={() => {
                        setPostponingNoteId(null);
                        onCompleteAgendaNote(event.agendaNoteId!);
                      }}
                    >
                      <Check className="size-3" aria-hidden="true" /> Marcar realizada
                    </button>
                  )}
                  {onPostponeAgendaNote && (
                    <button
                      type="button"
                      className="map-control px-2 py-1 text-[11px] font-medium"
                      onClick={() => {
                        setPostponeDate(addDays(currentDate, 1));
                        setPostponingNoteId(prev => (prev === event.agendaNoteId ? null : event.agendaNoteId!));
                      }}
                    >
                      Posponer
                    </button>
                  )}
                </div>
                {postponingNoteId === event.agendaNoteId && onPostponeAgendaNote && (
                  <form
                    className="flex flex-wrap items-center gap-1.5 pt-0.5"
                    onSubmit={submitEvent => {
                      submitEvent.preventDefault();
                      if (postponeDate <= currentDate) return;
                      onPostponeAgendaNote(event.agendaNoteId!, postponeDate);
                      setPostponingNoteId(null);
                    }}
                  >
                    <input
                      type="date"
                      aria-label="Nueva fecha para el aviso"
                      className="border border-mandate-border bg-mandate-panel px-1.5 py-0.5 text-[11px] text-mandate-text"
                      min={addDays(currentDate, 1)}
                      value={postponeDate}
                      onChange={changeEvent => setPostponeDate(changeEvent.target.value)}
                      required
                    />
                    <button
                      type="submit"
                      className="map-control px-2 py-0.5 text-[11px] font-semibold"
                    >
                      Guardar fecha
                    </button>
                    <button
                      type="button"
                      className="map-control px-2 py-0.5 text-[11px]"
                      onClick={() => setPostponingNoteId(null)}
                    >
                      Cancelar
                    </button>
                  </form>
                )}
              </div>
            )}
            {event.meeting && <button type="button"
              className="mt-5 min-h-11 cursor-pointer bg-mandate-light px-5 py-2 text-base font-semibold text-mandate-canvas hover:bg-mandate-accent"
              onClick={() => onBeginAppointment(event.id)}>{event.status === 'active' ? 'Continuar reunión' : 'Acudir a la reunión'}</button>}
          </li>
        ))}
      </ul>

      <footer className={meeting ? 'mt-5 flex flex-wrap items-center justify-center gap-3' : 'mt-2.5 flex flex-wrap items-center justify-end gap-3 border-t border-mandate-border pt-2'}>
        {events.some(event => !event.meeting) && <button type="button" onClick={onDismiss}
          className="map-control flex shrink-0 items-center gap-1 px-2.5 py-1 text-[11px] font-medium">
          <Check className="size-3" aria-hidden="true" /> Entendido
        </button>}
        <button type="button" onClick={onOpenCalendar}
          className={meeting ? 'map-control px-2.5 py-1 text-sm font-medium' : 'map-control px-2.5 py-1 text-[11px] font-medium'}>
          Ver calendario completo
        </button>
      </footer>
    </section>
  );
}

export const TopHudBar: React.FC<TopHudBarProps> = ({
  finance, economyBalanceDate, extraControl, onFinance, onOpenCountry,
  player,
  atlas,
  nations,
  regionControllers,
  zoom,
  showRegionBorders,
  currentDate,
  minutesOfDay,
  dayCount,
  simSpeed,
  activeFastForwardStep,
  pendingAgendaCount,
  calendarOpen,
  newsOpen,
  unreadNewsCount,
  newsFeed,
  hideNewsTicker = false,
  dueEventsToday,
  meetingState,
  stoppedEarlyForEvent,
  onBackToTitle,
  onToggleRegionBorders,
  onZoomIn,
  onZoomOut,
  onResetCamera,
  onJumpToRegion,
  onJumpToCity,
  onToggleCalendar,
  onToggleNews,
  onOpenNews,
  onSetSimSpeed,
  onStartFastForward,
  onCancelFastForward,
  onDismissDueEvents,
  onOpenCalendarToToday,
  onBeginAppointment,
  onOpenAgendaNote,
  onCompleteAgendaNote,
  onPostponeAgendaNote,
}) => {
  const fiscalBalance = useMemo(() => finance && fiscalBalanceReport(finance), [finance]);
  const balance = fiscalBalance?.ratio;
  const debtRatio = finance && finance.current.nominal > 0 ? finance.current.debt * 100 / finance.current.nominal : undefined;
  const [regionSearchOpen, setRegionSearchOpen] = useState(false);
  const [regionSearchQuery, setRegionSearchQuery] = useState('');
  const [calendarMeetingId, setCalendarMeetingId] = useState<string>();
  const searchWindow = useDraggableWindow<HTMLDivElement>(regionSearchOpen);
  const dueMeeting = dueEventsToday.find(event => event.meeting || (event.kind === 'reunion' && event.pauseOnReach));
  const showAgendaNotice = dueEventsToday.length > 0 && (!calendarOpen || (dueMeeting && dueMeeting.id !== calendarMeetingId));

  const compactDate = formatCalendarDateCompact(currentDate);
  const fullDate = formatCalendarDateLong(currentDate);
  const clockLabel = formatClockTime(minutesOfDay);
  const isFastForwarding = activeFastForwardStep !== null;

  const tickerItems = useMemo(() => selectNewsTickerItems(newsFeed), [newsFeed]);
  const tickerSegment = useMemo(() => buildNewsTickerSegment(tickerItems), [tickerItems]);
  const tickerDurationSeconds = useMemo(
    () => computeNewsTickerDurationSeconds(tickerSegment),
    [tickerSegment],
  );
  const showNewsTicker = !hideNewsTicker && !calendarOpen && !newsOpen && dueEventsToday.length === 0;

  const mapSearchResults = useMemo<Array<{ region: MapRegionMeta; city?: MapCity }>>(() => {
    if (!atlas || !regionSearchOpen) return [];
    const q = normalizeSearchText(regionSearchQuery);
    if (!q) {
      return atlas.regions
        .filter((r) => getRegionControllerId(r, regionControllers, nations) === player.id)
        .sort((a, b) => a.span - b.span)
        .slice(0, 12)
        .map(region => ({ region }));
    }
    const matches: MapRegionMeta[] = [];
    for (const r of atlas.regions) {
      const rn = normalizeSearchText(r.name);
      const ctrl = getRegionControllerId(r, regionControllers, nations);
      const ownerName = normalizeSearchText(nations[ctrl]?.name ?? '');
      if (rn.includes(q) || ownerName.includes(q) || r.id.toLowerCase().includes(q)) {
        matches.push(r);
      }
    }
    matches.sort((a, b) => {
      const an = normalizeSearchText(a.name);
      const bn = normalizeSearchText(b.name);
      const aStarts = an.startsWith(q) ? 0 : 1;
      const bStarts = bn.startsWith(q) ? 0 : 1;
      if (aStarts !== bStarts) return aStarts - bStarts;
      return an.length - bn.length;
    });
    const territory = { nations, regionControllers, playerNationId: player.id };
    const cities = atlas.cities
      .filter(city => normalizeSearchText(city.name).includes(q) && isCityVisibleOnMap(city, atlas, territory))
      .map(city => ({ city, region: atlas.regionsById[city.regionId] }));
    return [...cities, ...matches.map(region => ({ region }))].slice(0, 12);
  }, [atlas, regionSearchOpen, regionSearchQuery, regionControllers, nations, player.id]);


  return (
    <>
      <header
        data-map-ui="true"
        data-testid="top-hud-bar"
        onPointerDown={(e) => e.stopPropagation()}
        className="fixed inset-x-0 top-0 z-20 flex h-[var(--hud-bar-height)] items-center gap-3 border-b border-mandate-border/70 bg-mandate-canvas/96 px-4"
      >
        {/* Zone 1: Prominent Flag, Nation Name & Inicio */}
        <div
          data-testid="top-nation-bar"
          className="flex items-center gap-2.5 shrink-0"
        >
          <button type="button" className="group flex cursor-pointer items-center gap-2 text-left"
            aria-label={`Ver ficha de ${player.name}`} onClick={onOpenCountry}>
            <NationFlag nation={player} size="lg" />
            <span className="block leading-tight">
              <span className="block whitespace-nowrap font-display text-sm font-semibold tracking-wide text-mandate-text group-hover:text-mandate-accent">
                {player.name}
              </span>
              <span className="block whitespace-nowrap text-[11px] text-mandate-muted">
                {player.capital}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={onBackToTitle}
            aria-label="Volver a la pantalla inicial"
            title="Volver a la pantalla inicial"
            className="map-control flex h-8 items-center gap-1 px-2 text-xs whitespace-nowrap"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span className="hidden min-[82rem]:inline">Inicio</span>
          </button>
        </div>

        {/* Zone 2: Basic Country Indicators (Population, GDP, Technology, Stability, Inflation) */}
        <div
          data-testid="top-nation-stats"
          aria-label="Indicadores básicos del país"
          className="flex shrink-0 items-center gap-3 border-l border-mandate-border/70 pl-3"
        >
          <div className="leading-tight">
            <div className="text-[10px] text-[#8097ad]">Población</div>
            <div className="font-mono-num text-xs font-semibold text-mandate-text whitespace-nowrap">
              {player.population.toFixed(1)}M
            </div>
          </div>
          <div className="leading-tight">
            <div className="text-[10px] text-[#8097ad]">PIB</div>
            <div className="font-mono-num text-xs font-semibold text-[#e6bc70] whitespace-nowrap">
              <Explain title="PIB" content={`${ECONOMY_CONCEPTS.gdp} ${economyBalancePeriod(economyBalanceDate)}. El importe equivale a ${formatUsdExact(player.gdp)} a ritmo anual.`}>
                {formatSpanishNumber(player.gdp, 0)} mil M USD
              </Explain>
            </div>
          </div>
          {finance && <div className="hud-finance">
            <button onClick={onFinance} title={`${ECONOMY_CONCEPTS.treasury} Hacienda dispone de ${formatUsdExact(finance.current.cash)}.`}>
              Tesorería<b>{formatSpanishNumber(finance.current.cash, 1)} mil M USD</b></button>
            <button onClick={onFinance} title={fiscalBalance?.inherited ? `${ECONOMY_CONCEPTS.balance} El saldo de ${fiscalBalance.date.slice(0, 4)} se compara con el PIB de ese ejercicio heredado.`
              : fiscalBalance ? `${ECONOMY_CONCEPTS.balance} Abarca ${fiscalBalance.months} ${fiscalBalance.months === 1 ? 'mes' : 'meses'} hasta ${fiscalMonthLabel(fiscalBalance.date)} y se compara con el PIB anual de referencia.`
                : 'El saldo sobre el PIB estará disponible cuando Hacienda cierre el primer balance mensual.'}>
              Saldo/PIB{fiscalBalance && ` · ${fiscalBalance.inherited ? fiscalBalance.date.slice(0, 4) : `${fiscalBalance.months} m`}`}<b style={{color:(balance??0)<0?'#f8b193':'#a2dbcb'}}>
                {balance==null?'—':(balance>0?'+':'')+balance.toLocaleString('es-ES',{minimumFractionDigits:2,maximumFractionDigits:2})+' %'}</b></button>
            <button onClick={onFinance} title={`${ECONOMY_CONCEPTS.debt} ${ECONOMY_CONCEPTS.debtRatio} La deuda asciende a ${formatUsdExact(finance.current.debt)}.`}>
              Deuda / PIB<b>{debtRatio === undefined ? '—' : `${formatSpanishNumber(debtRatio, 1)} %`}</b></button>
          </div>}
          <div className="hidden leading-tight min-[88rem]:block">
            <div className="text-[10px] text-[#8097ad]">Tecnología</div>
            <div className="font-mono-num text-xs font-semibold text-mandate-text whitespace-nowrap">
              {player.technology.toLocaleString('es-ES', { maximumFractionDigits: 2 })}
            </div>
          </div>
          <div className="hidden leading-tight min-[88rem]:block">
            <div className="text-[10px] text-[#8097ad]">Estabilidad</div>
            <div className="font-mono-num text-xs font-semibold text-mandate-text whitespace-nowrap">
              {Number(player.stability.toFixed(1))}%
            </div>
          </div>
          <div className="hidden leading-tight min-[88rem]:block">
            <div className="text-[10px] text-[#8097ad]">Inflación</div>
            <div className="font-mono-num text-xs font-semibold text-mandate-text whitespace-nowrap">
              <Explain title="Inflación" content={`${ECONOMY_CONCEPTS.inflation} La cifra de la barra muestra el ritmo anual vigente.`}>
                {formatSpanishNumber(player.inflation)} %
              </Explain>
            </div>
          </div>
        </div>

        {/* Zone 3 & 4 (Right cluster): Map Controls + Geopolitical Real-Time Clock/Speed/Steps + News */}
        <div className="ml-auto flex shrink-0 items-center gap-2">
          {/* Map Navigation & Regional Search Controls */}
          <div
            role="group"
            aria-label="Controles de mapa y regiones"
            data-testid="top-map-controls"
            className="relative flex items-center"
          >
            <button
              type="button"
              data-testid="region-search-btn"
              aria-expanded={regionSearchOpen}
              aria-label="Buscar región o ciudad"
              title="Buscar región o ciudad"
              onClick={(e) => {
                e.currentTarget.blur();
                setRegionSearchOpen((v) => !v);
              }}
              className="map-control grid h-8 w-7 place-items-center"
            >
              <Search className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              aria-pressed={showRegionBorders}
              aria-label="Mostrar u ocultar divisiones regionales"
              title="Mostrar u ocultar divisiones regionales"
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleRegionBorders();
              }}
              className="map-control grid h-8 w-7 place-items-center"
            >
              <Grid2X2 className="h-3.5 w-3.5" />
            </button>

            <span className="font-mono-num px-1 text-[11px] text-mandate-muted select-none whitespace-nowrap">
              {zoom >= 10 ? `${Math.round(zoom)}×` : `${zoom.toFixed(1)}×`}
            </span>

            <button
              type="button"
              aria-label="Acercar mapa"
              title="Acercar mapa"
              onClick={(e) => {
                e.currentTarget.blur();
                onZoomIn();
              }}
              className="map-control grid h-8 w-7 place-items-center"
            >
              <Plus className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              aria-label="Alejar mapa"
              title="Alejar mapa"
              onClick={(e) => {
                e.currentTarget.blur();
                onZoomOut();
              }}
              className="map-control grid h-8 w-7 place-items-center"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>

            <button
              type="button"
              aria-label="Centrar mapa"
              title="Centrar vista del mapa"
              onClick={(e) => {
                e.currentTarget.blur();
                onResetCamera();
              }}
              className="map-control grid h-8 w-7 place-items-center"
            >
              <Compass className="h-3.5 w-3.5" />
            </button>

            {/* Quick region and city locator */}
            {regionSearchOpen && (
              <div
                ref={searchWindow.windowRef}
                role="dialog"
                aria-label="Buscador de regiones y ciudades"
                onPointerDown={(e) => e.stopPropagation()}
                onWheel={(e) => e.stopPropagation()}
                className="absolute top-full left-0 z-30 mt-3.5 w-[295px] border-t border-mandate-accent/70 bg-mandate-canvas/98 p-2.5 shadow-xl"
              >
                <header className="mb-1.5 px-1 text-[11px] font-medium text-mandate-muted" {...searchWindow.dragHandle}>Buscar en el mapa</header>
                <div className="flex items-center gap-1.5">
                  <div className="relative flex-1">
                    <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#768ca3]" />
                    <input
                      type="text"
                      autoFocus
                      value={regionSearchQuery}
                      onChange={(e) => setRegionSearchQuery(e.target.value)}
                      placeholder="Ej.: Madrid, Canarias, Ceuta…"
                      aria-label="Buscar región o ciudad en el mapa"
                      className="w-full rounded border border-[#24384c] bg-mandate-canvas py-1.5 pr-2.5 pl-8 text-xs text-mandate-text placeholder-[#657b91] focus:border-mandate-accent focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    aria-label="Cerrar buscador"
                    onClick={() => setRegionSearchOpen(false)}
                    className="flex h-7 w-7 items-center justify-center rounded text-mandate-muted hover:bg-mandate-hover hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>

                <div className="atlas-scroll mt-2 max-h-[230px] divide-y divide-mandate-border/45 overflow-y-auto">
                  {mapSearchResults.length === 0 && (
                    <div className="py-3 text-center text-[11px] text-[#7f94a8]">
                      No se encontraron regiones ni ciudades.
                    </div>
                  )}
                  {mapSearchResults.map(({ region, city }) => {
                    const ctrl = city && atlas ? getCityControllerId(city, atlas, regionControllers, nations)
                      : getRegionControllerId(region, regionControllers, nations);
                    const owner = nations[ctrl];
                    const capitalNation = city?.capitalOfNationId && nations[city.capitalOfNationId];
                    return (
                      <button
                        key={city?.id ?? region.id}
                        type="button"
                        onClick={() => {
                          if (city) onJumpToCity(city);
                          else onJumpToRegion(region);
                          setRegionSearchOpen(false);
                          setRegionSearchQuery('');
                        }}
                        className="flex w-full items-center justify-between gap-2 px-2 py-1.5 text-left text-xs transition-colors hover:bg-mandate-raised"
                      >
                        <div className="min-w-0">
                          <div className="font-medium text-[#efe8da] truncate">{city?.name ?? region.name}</div>
                          <div className="text-[10px] text-mandate-muted truncate">
                            {capitalNation ? `Capital · ${capitalNation.name}` : city ? `Ciudad · ${region.name}` : owner?.name ?? ctrl}
                          </div>
                        </div>
                        {owner ? (
                          <NationFlag nation={owner} size="xs" />
                        ) : (
                          <span className="h-2.5 w-2.5 shrink-0 rounded-xs bg-[#3b5166]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>

          <div className="h-7 w-px bg-mandate-border/70" aria-hidden="true" />

          {/* Geopolitical Simulator-Style Real-Time Clock, Speed & Fast-Forward Cluster */}
          <div data-testid="time-control-bar" className="flex items-center gap-2">
            {/* Live Date & HH:MM Clock Trigger -> Opens Calendar/Agenda */}
            <button
              type="button"
              data-testid="open-calendar-btn"
              aria-expanded={calendarOpen}
              aria-label={`Abrir calendario y agenda. Fecha actual: ${fullDate}, ${clockLabel}`}
              title={`${fullDate} · Día ${dayCount} · Pulsa C para abrir el calendario`}
              onClick={(e) => {
                e.currentTarget.blur();
                setRegionSearchOpen(false);
                onToggleCalendar();
              }}
              className="map-control flex h-8 items-center gap-1.5 px-2 text-left whitespace-nowrap"
            >
              <CalendarDays className="h-3.5 w-3.5 text-mandate-accent shrink-0" />
              <span className="font-mono-num text-xs font-semibold tracking-tight text-mandate-text">
                {compactDate}
              </span>
              <span
                data-testid="sim-clock-time"
                className="font-mono-num text-xs font-semibold text-[#d9b065]"
              >
                {clockLabel}
              </span>
              {pendingAgendaCount > 0 && (
                <>
                  <span className="text-[#3e556c]" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-mono-num text-[11px] font-medium text-mandate-accent">
                    {pendingAgendaCount}
                  </span>
                </>
              )}
            </button>

            {/* Real-Time Speed Controls: Pause, 1x, 2x, 3x */}
            <div
              role="group"
              aria-label="Velocidad de simulación en tiempo real"
              data-testid="sim-speed-controls"
              className="flex items-center"
            >
              <button
                type="button"
                data-testid="speed-pause-btn"
                aria-pressed={!isFastForwarding && simSpeed === 0}
                aria-label="Pausar reloj"
                title="Pausar simulación (Espacio)"
                onClick={(e) => {
                  e.currentTarget.blur();
                  if (isFastForwarding) {
                    onCancelFastForward();
                  } else {
                    onSetSimSpeed(0);
                  }
                }}
                className="map-control grid h-8 w-6 place-items-center"
              >
                <Pause className="h-3.5 w-3.5 fill-current" />
              </button>

              {([1, 2, 3] as const).map((speed) => {
                const active = !isFastForwarding && simSpeed === speed;
                return (
                  <button
                    key={speed}
                    type="button"
                    data-testid={`speed-${speed}x-btn`}
                    aria-pressed={active}
                    aria-label={`Velocidad ${speed}x`}
                    title={`Velocidad tiempo real ${speed}× (atajo: ${speed})`}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      onSetSimSpeed(speed);
                    }}
                    className="map-control flex h-8 items-center justify-center gap-0.5 px-1 font-mono-num text-[11px] font-semibold whitespace-nowrap"
                  >
                    {speed === 1 && <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />}
                    <span>{speed}×</span>
                  </button>
                );
              })}
            </div>

            {/* Animated Fast-Forward Step Buttons: D (1 día), S (1 semana), M (1 mes) */}
            <div
              role="group"
              aria-label="Avance rápido simulado por día, semana o mes"
              data-testid="fast-forward-controls"
              className="flex items-center border-l border-mandate-border/70 pl-1"
            >
              {(
                [
                  { step: 'day', code: 'D', label: 'Simular 1 día', title: 'Simular 1 día (atajo: D)' },
                  { step: 'week', code: 'S', label: 'Simular 1 semana', title: 'Simular 1 semana (atajo: S)' },
                  { step: 'month', code: 'M', label: 'Simular 1 mes', title: 'Simular 1 mes natural (atajo: M)' },
                ] as const
              ).map((item) => {
                const isRunningThis = activeFastForwardStep === item.step;
                return (
                  <button
                    key={item.step}
                    type="button"
                    data-testid={`advance-${item.step}-btn`}
                    aria-pressed={isRunningThis}
                    aria-label={isRunningThis ? `Detener avance de ${item.label}` : item.label}
                    title={isRunningThis ? 'Pulsa para detener el avance rápido' : item.title}
                    onClick={(e) => {
                      e.currentTarget.blur();
                      if (isRunningThis) {
                        onCancelFastForward();
                      } else {
                        onStartFastForward(item.step);
                      }
                    }}
                    className="map-control grid h-8 w-6 place-items-center font-mono-num text-xs font-semibold"
                  >
                    {isRunningThis ? (
                      <Square className="h-3 w-3 fill-current" aria-hidden="true" />
                    ) : (
                      <span>{item.code}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="h-7 w-px bg-mandate-border/70" aria-hidden="true" />

            {/* Live National & World News Feed Button (Geopolitical Simulator NEWS) */}
            <button
              type="button"
              data-testid="open-news-btn"
              aria-expanded={newsOpen}
              aria-label={`Abrir crónica de noticias nacionales y mundiales${unreadNewsCount > 0 ? ` (${unreadNewsCount} nuevas)` : ''}`}
              title="Crónica de noticias nacionales y mundiales (atajo: N)"
              onClick={(e) => {
                e.currentTarget.blur();
                setRegionSearchOpen(false);
                onToggleNews();
              }}
              className="map-control flex h-8 items-center gap-1.5 px-2 text-xs font-medium whitespace-nowrap"
            >
              <Newspaper className="h-3.5 w-3.5 text-mandate-accent shrink-0" aria-hidden="true" />
              <span className="hidden min-[80rem]:inline">Noticias</span>
              {unreadNewsCount > 0 && (
                <span
                  data-testid="unread-news-count"
                  className="font-mono-num text-[11px] font-semibold text-[#e6bc70]"
                >
                  {unreadNewsCount > 99 ? '99+' : unreadNewsCount}
                </span>
              )}
            </button>
            {extraControl}
          </div>
        </div>
      </header>

      {showAgendaNotice && <DueAgendaNotice key={dueMeeting?.id ?? 'agenda'} events={dueEventsToday}
        currentDate={currentDate}
        dateLabel={fullDate} meeting={dueMeeting} meetingState={meetingState} stoppedEarlyForEvent={stoppedEarlyForEvent}
        onDismiss={onDismissDueEvents} onBeginAppointment={onBeginAppointment}
        onOpenAgendaNote={onOpenAgendaNote}
        onCompleteAgendaNote={onCompleteAgendaNote}
        onPostponeAgendaNote={onPostponeAgendaNote}
        onOpenCalendar={() => {
          setCalendarMeetingId(dueMeeting?.id);
          onOpenCalendarToToday();
        }} />}

      {/* Full-width editorial breaking-news ticker */}
      {showNewsTicker && (
        <aside
          role="region"
          aria-label="Carrusel de actualidad"
          data-map-ui="true"
          data-testid="breaking-news-strip"
          onPointerDown={(e) => e.stopPropagation()}
          onClick={() => onOpenNews()}
          className="news-ticker fixed top-[var(--hud-bar-height)] inset-x-0 z-10"
        >
          <span className="news-ticker-label">Última hora</span>

          <div className="news-ticker-viewport" data-testid="news-ticker-viewport">
            {tickerItems.length === 0 ? (
              <div className="news-ticker-empty" data-testid="news-ticker-empty">
                Sin nuevos despachos informativos
              </div>
            ) : (
              <div
                className="news-ticker-track"
                data-testid="news-ticker-track"
                style={{ '--news-ticker-duration': `${tickerDurationSeconds}s` } as React.CSSProperties}
              >
                {[0, 1].map((copyIndex) => (
                  <div
                    key={copyIndex}
                    className="news-ticker-group"
                    aria-hidden={copyIndex === 1 ? true : undefined}
                  >
                    {tickerSegment.map((event, idx) => {
                      const nation = nations[event.nationId];
                      const isRumor = event.certainty === 'rumor';
                      const isPrimaryInteractive = copyIndex === 0 && idx < tickerItems.length;
                      return (
                        <span
                          key={`${copyIndex}-${idx}-${event.id}`}
                          className="news-ticker-item"
                          aria-hidden={!isPrimaryInteractive ? true : undefined}
                        >
                          {nation && <NationFlag nation={nation} size="xs" />}
                          <time
                            className="news-ticker-time"
                            dateTime={event.date}
                            title={formatEditionDate(event.date)}
                          >
                            {formatNewsTickerDate(event.date)}
                          </time>
                          {isRumor && (
                            <span
                              className="news-ticker-rumor"
                              title="Información sin confirmar"
                            >
                              Sin confirmar
                            </span>
                          )}
                          <button
                            type="button"
                            tabIndex={isPrimaryInteractive ? undefined : -1}
                            data-testid={isPrimaryInteractive ? `ticker-headline-${event.id}` : undefined}
                            className="news-ticker-headline"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenNews(event.id);
                            }}
                          >
                            {newsHeadline(event)}
                          </button>
                          <span className="news-ticker-separator" aria-hidden="true">•</span>
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            data-testid="news-ticker-open-btn"
            aria-label="Abrir Crónica Nacional y Mundial"
            title="Abrir Crónica Nacional y Mundial"
            className="news-ticker-open"
            onClick={(e) => {
              e.stopPropagation();
              onOpenNews();
            }}
          >
            <Newspaper className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </aside>
      )}
    </>
  );
};
