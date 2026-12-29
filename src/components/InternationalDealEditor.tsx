import { useState } from 'react';
import { ArrowDownToLine, ArrowLeft, ArrowLeftRight, ArrowRight, ArrowUpFromLine, Building2, CircleHelp, FileSignature, Handshake, Megaphone, ScrollText, TrendingUp } from 'lucide-react';
import { ALLIANCE_MIN_RELATION, productUnit, type InternationalTerms, type SupplyTerm } from '../game/diplomacy/agreements';
import { bilateralRelation } from '../game/diplomacy/relations';
import { productName } from '../game/exchange/policy';
import type { DeliveryTerms, TradeIntent } from '../game/exchange/types';
import type { ElementCard } from '../game/proposals/catalog';
import { diplomaticTerms, internationalCategory } from '../game/proposals/internationalTerms';
import { elementTermsKey } from '../game/proposals/catalog';
import type { GameState } from '../game/types';
import { CountryChoice } from './CountryChoice';
import { Explain } from './Explain';
import { quantity } from './IndicatorCharts';
import { InternationalTermsFields } from './InternationalTermsFields';
import { NationFlag } from './NationFlag';
import { SearchChoice } from './SearchChoice';
import { ProductNegotiationContext } from './TradeProduct';
import { TreasuryDialog } from './TreasuryDialog';

export type InternationalCategory = 'diplomacy' | 'trade';
const categories = {
  diplomacy: { label: 'Diplomacia', detail: 'Alianzas, cooperación y representación', Icon: Handshake },
  trade: { label: 'Acuerdo comercial', detail: 'Importaciones, exportaciones e inversiones', Icon: ArrowLeftRight },
};
const directions = [
  { id: 'importacion', label: 'Importar', Icon: ArrowDownToLine },
  { id: 'exportacion', label: 'Exportar', Icon: ArrowUpFromLine },
] as const;
const actionIcons = { alianza: Handshake, cooperacion: Handshake, representacion: Building2, declaracion: Megaphone,
  comercial: ArrowLeftRight, 'promocion-inversion': TrendingUp, suministro: FileSignature, terminacion: ScrollText } as const;

export function InternationalCategories({ onSelect }: { onSelect: (category: InternationalCategory) => void }) {
  return <div className="international-categories" role="group" aria-label="Acuerdos entre Estados">
    {(Object.entries(categories) as [InternationalCategory, typeof categories.diplomacy][]).map(([id, { label, detail, Icon }]) =>
      <button key={id} type="button" className="international-category" onClick={() => onSelect(id)}>
        <Icon size={28} aria-hidden="true" /><span><strong>{label}</strong><small>{detail}</small></span><ArrowRight size={17} aria-hidden="true" />
      </button>)}
  </div>;
}

type Props = {
  state: GameState; category: InternationalCategory; partners: string[]; preferredPartner?: string; intent?: TradeIntent; replacing?: InternationalTerms;
  supplies: SupplyTerm[]; suspended?: boolean; detail: (item: InternationalTerms) => ElementCard;
  issue: (item: InternationalTerms) => string | undefined; onChoose: (item: InternationalTerms) => void; onClose: () => void;
  onProduct?: (id: string, partner: string, direction: DeliveryTerms['direction']) => void;
};

export function InternationalDealEditor({ state, category, partners, preferredPartner, intent, replacing, supplies, suspended, detail,
  issue, onChoose, onClose, onProduct }: Props) {
  const [partner, setPartner] = useState(replacing?.partner ?? (preferredPartner && partners.includes(preferredPartner) ? preferredPartner : partners[0]));
  const [direction, setDirection] = useState<DeliveryTerms['direction'] | undefined>(replacing?.act === 'suministro' ? replacing.delivery.direction : intent?.direction);
  const [draft, setDraft] = useState<InternationalTerms | undefined>(() => replacing ?? (intent && supplies.find(term => term.partner === partner
    && term.product === intent.product && term.delivery.direction === intent.direction && !term.replaces)));
  const both = state.nations[partner];
  const home = state.nations[state.playerNationId];
  const { label, Icon } = categories[category];
  const cases = supplies.filter(term => term.partner === partner && !term.replaces);
  const routeTerms = cases.filter(term => term.delivery.direction === direction);
  const showingSupply = direction !== undefined;
  const currentIssue = draft && issue(draft);
  const changed = !replacing || draft && elementTermsKey(draft) !== elementTermsKey(replacing);

  function chooseDirection(next: DeliveryTerms['direction']) {
    setDirection(next);
    const options = cases.filter(term => term.delivery.direction === next);
    const consistent = draft?.act === 'suministro' && options.find(term => term.product === draft.product);
    setDraft(consistent || (options.length === 1 ? options[0] : undefined));
  }

  function pick(term: InternationalTerms) {
    if (issue(term)) return;
    setDraft(term);
    setDirection(term.act === 'suministro' ? term.delivery.direction : undefined);
  }

  function choosePartner(id: string) {
    setPartner(id);
    setDraft(undefined);
    setDirection(undefined);
  }

  function actionTile(term: InternationalTerms) {
    const card = detail(term);
    const problem = issue(term);
    const ActionIcon = actionIcons[term.act];
    const alliance = term.act === 'alianza' && !term.replaces;
    const title = alliance ? 'Firmar una alianza' : card.title;
    const relation = alliance ? bilateralRelation(state, term.partner) : undefined;
    const relationProblem = `La relación debe alcanzar al menos ${ALLIANCE_MIN_RELATION} puntos para negociar este acuerdo.`;
    return <Explain key={elementTermsKey(term)} title={title} focusable={false} content={<>
      {alliance && <span className="tooltip-copy">{relation === undefined ? 'No tenemos un dato de relación bilateral.' : `La relación actual es de ${quantity(relation, 2)}/100.`} Para firmar hace falta llegar a {ALLIANCE_MIN_RELATION}/100.</span>}
      {(!alliance || problem !== relationProblem) && <span className="tooltip-copy">{problem ?? card.explanation}</span>}
    </>}><button type="button" className="international-action-tile" aria-disabled={!!problem} onClick={() => pick(term)}>
      <ActionIcon size={20} aria-hidden="true" /><strong>{title}</strong>
      {problem ? <CircleHelp size={15} aria-hidden="true" /> : <ArrowRight size={15} aria-hidden="true" />}
    </button></Explain>;
  }

  const actions = both ? diplomaticTerms(state, partner).filter(term => internationalCategory(state, term) === category) : [];
  const fresh = actions.filter(term => term.act !== 'terminacion' && !('replaces' in term && term.replaces));
  const existing = actions.filter(term => term.act === 'terminacion' || 'replaces' in term && term.replaces);
  const contractUpdates = category === 'trade' ? supplies.filter(term => term.partner === partner && term.replaces) : [];
  const actionList = !draft && !showingSupply;
  const subtitles = both && <span className="international-countries"><NationFlag nation={home} size="md" showInfo={false} />{home.name}
    <span aria-hidden="true">·</span><NationFlag nation={both} size="md" showInfo={false} />{both.name}</span>;

  return <TreasuryDialog title={label} icon={Icon} subtitle={subtitles} suspended={suspended} onClose={onClose} deferOpen
    className="international-editor" closeLabel={`Cerrar ${label.toLocaleLowerCase('es')}`} footer={<>
      {!actionList && !replacing && <button type="button" className="treasury-action" onClick={() => { setDraft(undefined); setDirection(undefined); }}>
        <ArrowLeft size={15} aria-hidden="true" /> Volver a las actuaciones</button>}
      <button type="button" className="treasury-action" onClick={onClose}>{actionList ? 'Volver a la negociación' : 'Cancelar'}</button>
      {(draft || showingSupply) && <button type="button" className="treasury-action treasury-primary" disabled={!draft || !!currentIssue || !changed}
        onClick={() => { if (draft && !issue(draft) && changed) onChoose(draft); }}>{replacing ? 'Aplicar cambios' : 'Añadir a la negociación'}</button>}
    </>}>
    {partners.length > 1 && actionList && <CountryChoice label="País representado" countries={partners.map(id => state.nations[id])} value={partner} onChange={choosePartner} />}
    {actionList && <>
      <div className="international-action-grid">
        {category === 'trade' && directions.map(({ id, label: verb, Icon: DirectionIcon }) => {
          const canChoose = cases.some(term => term.delivery.direction === id);
          return <Explain key={id} title={`${verb} productos`} focusable={false} content={canChoose
            ? 'Elige un producto civil y consulta las cantidades y precios con los que puedes preparar el contrato.'
            : 'Ahora mismo el catálogo no acredita productos que puedan negociarse en este sentido con este país.'}>
            <button type="button" className="international-action-tile" aria-disabled={!canChoose} onClick={() => { if (canChoose) chooseDirection(id); }}>
              <DirectionIcon size={21} aria-hidden="true" /><strong>{verb} productos</strong>{canChoose ? <ArrowRight size={15} aria-hidden="true" /> : <CircleHelp size={15} aria-hidden="true" />}
            </button></Explain>;
        })}
        {fresh.map(actionTile)}
      </div>
      {(existing.length > 0 || contractUpdates.length > 0) && <details className="international-existing">
        <summary>{category === 'trade' ? 'Revisar y terminar acuerdos comerciales' : 'Revisar y terminar acuerdos diplomáticos'}</summary>
        <div className="international-action-grid">{[...existing, ...contractUpdates].map(actionTile)}</div>
      </details>}
    </>}
    {showingSupply && <>
      <div className="trade-segment international-direction" role="group" aria-label="Dirección del contrato">
        {directions.map(({ id, label: verb, Icon: DirectionIcon }) => <button key={id} type="button" aria-pressed={direction === id}
          disabled={id !== direction && (!!replacing || !!(draft?.act === 'suministro' && draft.replaces) || !cases.some(term => term.delivery.direction === id))}
          onClick={() => { if (direction !== id) chooseDirection(id); }}><DirectionIcon size={16} aria-hidden="true" />{verb}</button>)}
      </div>
      <div className="international-contract-layout">
        <div className="international-contract-form">
          {!replacing && !(draft?.act === 'suministro' && draft.replaces) && <>
            <SearchChoice label="Producto" value={draft?.act === 'suministro' ? draft.product : ''}
              options={routeTerms.map(term => ({ id: term.product, label: productName(term.product) ?? term.product,
                group: productUnit(term.product) ? 'Recursos y energía' : 'Bienes y servicios civiles' }))
                .sort((a, b) => a.label.localeCompare(b.label, 'es'))}
              onChange={id => setDraft(routeTerms.find(term => term.product === id))} placeholder="Buscar un producto" />
            <Explain title="Productos civiles" content="El comercio de material militar queda reservado al futuro desarrollo de Defensa."><small className="civic-muted">Productos civiles</small></Explain>
          </>}
          {draft?.act === 'suministro' && <InternationalTermsFields key={draft.product} state={state} item={draft} onChange={setDraft} />}
        </div>
        {draft?.act === 'suministro' ? <ProductNegotiationContext state={state} productId={draft.product} partner={partner} direction={draft.delivery.direction}
          onProduct={onProduct ? () => onProduct(draft.product, partner, draft.delivery.direction) : undefined} />
          : <p className="trade-product-context">Elige un producto para consultar el balance nacional y la capacidad comercial de la ruta.</p>}
      </div>
    </>}
    {draft && draft.act !== 'suministro' && <div className="international-treaty-form">
      <h3>{draft.act === 'alianza' && !draft.replaces ? 'Firmar una alianza' : detail(draft).title}</h3>
      <p>{detail(draft).explanation}</p>
      <InternationalTermsFields state={state} item={draft} onChange={setDraft} />
    </div>}
    {currentIssue && <p className="international-problem" role="status">{currentIssue}</p>}
  </TreasuryDialog>;
}
