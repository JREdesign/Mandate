import { applicableJudicialLaw, capitalSentenceAllowed } from '../../constitution/individualJustice';
import type { GameState } from '../../types';
import { judicialDraw } from './origins';
import type { JudicialCase, JudicialVerdict } from './types';

export function assessJudicialVerdicts(state: GameState, row: JudicialCase) {
  const date = state.currentDate;
  const p = state.constitution.provisions;
  const severity = row.lead.severity;
  const standard = { plenas: .67, limitadas: .59, suspendidas: .54 }[p['garantias-judiciales']]
    + (row.accountableGovernment && p['independencia-judicial'] !== 'independiente' ? .045 : 0);
  if (row.evidence < standard) {
    const ordinary: JudicialVerdict = { kind: 'libertad', date, reason: row.evidence < .32 ? 'exoneracion' : 'insuficiencia' };
    return { ordinary, admissible: [ordinary], standard, exceptionalFine: false };
  }

  const penal = applicableJudicialLaw(state, 'severidad-penal', 2);
  const ordinaryFine = severity < .62 - penal * .054;
  const economic = row.lead.category === 'integridad-publica' || row.lead.category === 'delito-economico';
  const exceptionalFine = !ordinaryFine && economic && penal <= 2;
  const admissible: JudicialVerdict[] = [];
  const amountUSD = 1_000 + Math.round(severity ** 2 * (42_000 + penal * 14_000) / 100) * 100;
  const fine = { kind: 'multa', date, amountUSD, outstandingUSD: amountUSD } as const;
  if (ordinaryFine || exceptionalFine) admissible.push(fine);

  const perpetual = applicableJudicialLaw(state, 'cadena-perpetua', 1);
  const indefinite = severity >= .945 && !economic && perpetual > 0;
  const months = indefinite ? undefined : Math.max(3, Math.round((4 + severity ** 2 * 90) * (.66 + .16 * penal)
    * (.90 + .20 * judicialDraw(state, row.id + '/duracion'))));
  const prison = { kind: 'prision', date, months, eligibleForReview: !indefinite || perpetual === 1 } as const;
  if (!ordinaryFine) admissible.push(prison);
  const capital = { kind: 'pena de muerte', date } as const;
  const mayImposeCapital = capitalSentenceAllowed(state, row.lead.category, severity) && row.evidence >= .92 && penal >= 3;
  if (mayImposeCapital) admissible.push(capital);
  const capitalProbability = p['pena-muerte'] === 'excepcional' ? .27 : .52;
  const ordinary = mayImposeCapital && judicialDraw(state, row.id + '/capital') < capitalProbability ? capital
    : ordinaryFine || exceptionalFine && penal < 2 ? fine : prison;
  return { ordinary, admissible, standard, exceptionalFine };
}
