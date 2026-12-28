import { useState } from 'react';
import { FileKey, LockKeyhole, Scale } from 'lucide-react';
import { formatCalendarDateShort } from '../game/calendar';
import { isNegotiationOffence, knownConfidentialFacts } from '../game/confidentialFacts';
import { canReportNegotiationConduct, publishKnownFact, reportNegotiationConduct } from '../game/proposals/conduct';
import type { GameState, NewsReference } from '../game/types';
import { Explain } from './Explain';
import type { FinanceUpdate } from './PublicFinance';

export function PersonalitySecrets({ state, personId, update, onReference }: {
  state: GameState; personId: string; update: FinanceUpdate; onReference: (reference: NewsReference) => void;
}) {
  const [confirm, setConfirm] = useState<string>();
  const viewerId = state.constitution.playerPersonId;
  const facts = knownConfidentialFacts(state, personId);
  return <section className="personality-secrets" aria-label="Secretos">
    <p>Estos son los secretos conocidos por ti de este personaje</p>
    {!facts.length && <div className="personality-empty"><LockKeyhole size={22} aria-hidden="true" />Por el momento, no conoces ningún secreto de esta persona.</div>}
    <div className="secret-documents">
      {facts.map(fact => {
        const known = fact.knownBy[viewerId];
        const source = state.civic.contacts.find(person => person.id === known?.sourceId);
        const offence = isNegotiationOffence(fact);
        const report = offence && canReportNegotiationConduct(state, fact.id);
        const reveal = !offence && !fact.publicOn && state.constitution.provisions.expresion !== 'controlada' && !state.campaignEnd;
        const caseId = offence && fact.denunciation && known ? state.judicialCases?.find(record => record.lead.id === fact.id && !!record.informedOn)?.id : undefined;
        const confirming = confirm === fact.id;
        return <article className="secret-document" key={fact.id}>
          <header><span className="secret-document-symbol"><FileKey size={22} aria-hidden="true" /></span>
            <div><small>{fact.publicOn ? 'Información publicada' : 'Documento reservado'}</small><h3>{fact.title}</h3></div>
          </header>
          <p>{fact.account}</p>
          <footer>
            <Explain title="Fechas del documento" content="La fecha del hecho, la fecha en que tu personaje lo conoció y la de su publicación pueden ser distintas.">
              Hecho del {formatCalendarDateShort(fact.date)}
              {known && ` · Conocido el ${formatCalendarDateShort(known.date)}`}
              {fact.publicOn && ` · Publicado el ${formatCalendarDateShort(fact.publicOn)}`}
            </Explain>
            {source && source.id !== viewerId && <small>{`Procedencia: ${source.name}`}</small>}
          </footer>
          {confirming && <p className="secret-confirm">{report ? 'Se remitirá el testimonio de la reunión a la Fiscalía. Si abre una causa, seguirá su propio procedimiento.'
            : 'El contenido del documento se hará público y la persona afectada conocerá tu intervención.'}</p>}
          {(report || reveal || caseId) && <div className="secret-document-actions">
            {caseId && <button className="civic-action" type="button" onClick={() => onReference({ kind: 'judicial-case', id: caseId })}>
              <Scale size={14} aria-hidden="true" />Abrir causa
            </button>}
            {confirming && <button className="civic-action" type="button" onClick={() => setConfirm(undefined)}>Cancelar</button>}
            {(report || reveal) && <button className="civic-action" type="button" onClick={() => {
              if (!confirming) return setConfirm(fact.id);
              setConfirm(undefined);
              update(current => report ? reportNegotiationConduct(current, fact.id) : publishKnownFact(current, fact.id));
            }}>{confirming ? report ? 'Confirmar denuncia' : 'Confirmar publicación' : report ? 'Denunciar el hecho' : 'Hacer público el documento'}</button>}
          </div>}
        </article>;
      })}
    </div>
  </section>;
}
