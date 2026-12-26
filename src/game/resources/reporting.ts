import { daysBetween } from '../calendar';
import { formatSpanishMonth, formatSpanishNumber } from '../concepts';
import { nationalNews } from '../news';
import { scheduleRepercussion } from '../repercussions';
import type { CivicIssue, GameState, NewsEditorialDetail, NewsReference } from '../types';
import { RESOURCES } from './catalog';
import { latestResources } from './history';
import { energyDependency, resolveResourceProfile } from './model';
import type { MaterialBalance } from './types';

const percentage = (share: number) => new Intl.NumberFormat('es-ES', { style: 'percent', maximumFractionDigits: 1 }).format(share);
const number = new Intl.NumberFormat('es-ES', { maximumFractionDigits: 1 });
const uncovered = (flow: MaterialBalance | undefined) => flow?.demand ? flow.deficit / flow.demand : 0;

interface Observation {
  id: string;
  severity: number;
  headline: string;
  summary: string;
  issue: CivicIssue;
  references?: NewsReference[];
  historical?: boolean;
  editorial: NewsEditorialDetail;
}

export function reportResources(before: GameState, state: GameState) {
  const economy = state.territorialEconomy?.resources;
  const previous = before.territorialEconomy?.resources;
  if (!economy || !previous || economy.history.monthly === previous.history.monthly) return;
  const current = latestResources(economy);
  const earlier = latestResources(previous);
  const observations: Observation[] = [];
  const month = formatSpanishMonth(current.from);
  const electricBalance: NewsReference = { kind: 'ministry-tab', id: 'industria/physical' };
  const comparable = economy.history.monthly.find(record => record.from.slice(5, 7) === current.from.slice(5, 7)
    && Number(record.from.slice(0, 4)) === Number(current.from.slice(0, 4)) - 1);
  const deficit = uncovered(current.power);
  if (deficit >= .06 || deficit >= .018 && uncovered(earlier.power) >= .018) {
    observations.push({ id: 'deficit-electrico', severity: 3 + deficit * 8, issue: 'energia',
      headline: 'La demanda eléctrica supera al suministro disponible',
      summary: 'El último cierre dejó sin abastecer el ' + percentage(deficit) + ' de la demanda eléctrica, tras la generación nacional y las importaciones realizables.',
      editorial: {
        lead: `En ${month} quedó sin atender el ${percentage(deficit)} de la demanda de electricidad, después de contabilizar el suministro nacional y las importaciones.`,
        context: [electricBalance],
      },
    });
  } else if (earlier !== economy.history.initial && uncovered(earlier.power) >= .06 && deficit < .005) {
    observations.push({ id: 'recuperacion-electrica', severity: 2.4, issue: 'energia',
      headline: 'Se recupera la cobertura del suministro eléctrico',
      summary: 'El déficit eléctrico pasa del ' + percentage(uncovered(earlier.power)) + ' al ' + percentage(deficit) + ' de la demanda mensual.',
      editorial: {
        headline: 'El suministro eléctrico recupera terreno tras el déficit',
        lead: `En ${month}, la demanda eléctrica sin atender bajó al ${percentage(deficit)}, frente al ${percentage(uncovered(earlier.power))} del mes anterior.`,
        context: [electricBalance],
      },
    });
  }
  for (const id of ['gas', 'derivados', 'hierro', 'cobre', 'litio', 'uranio', 'potasa'] as const) {
    const shortage = uncovered(current.materials[id]);
    if (shortage < .20 && (shortage < .06 || uncovered(earlier.materials[id]) < .06)) continue;
    const name = RESOURCES[id].name;
    observations.push({ id: 'escasez-' + id, severity: 2.2 + shortage * 3, issue: id === 'gas' || id === 'uranio' || id === 'derivados' ? 'energia' : 'industria',
      headline: uncovered(earlier.materials[id])>shortage
        ? 'Se reduce el déficit de '+name.toLowerCase()+', todavía en el '+percentage(shortage)
        : 'El suministro de '+name.toLowerCase()+' cubre el '+percentage(1-shortage)+' de la demanda',
      summary: name + ' registra un déficit del ' + percentage(shortage) + ' en el último balance nacional.',
      references: [{ kind: 'resource', id }],
      editorial: {
        headline: uncovered(earlier.materials[id]) > shortage ? `Remite la escasez de ${name.toLocaleLowerCase('es')}`
          : `El suministro de ${name.toLocaleLowerCase('es')} queda por debajo de la demanda`,
        lead: `En ${month} quedó sin cubrir el ${percentage(shortage)} de la demanda nacional. El balance incluye los suministros nacionales y del exterior.`,
      },
    });
  }
  if (comparable) {
    const externalChange = energyDependency(current) - energyDependency(comparable);
    if (Math.abs(externalChange) >= .07 && Math.abs(energyDependency(earlier) - energyDependency(comparable)) >= .045) {
      observations.push({ id: 'dependencia', severity: 2.1, issue: 'independencia-energetica',
        headline: externalChange > 0 ? 'Aumenta la dependencia energética exterior' : 'Disminuye la dependencia energética exterior',
        summary: 'En el mismo mes del año anterior la dependencia modelada era del ' + percentage(energyDependency(comparable))
          + '. El balance actual registra un ' + percentage(energyDependency(current)) + '.',
        editorial: {
          lead: `En ${month}, el ${percentage(energyDependency(current))} de la energía contabilizada procedía del exterior, frente al ${percentage(energyDependency(comparable))} un año antes.`,
          context: [electricBalance],
        },
      });
    }
    const emissionChange = current.environment.co2 / Math.max(1, comparable.environment.co2) - 1;
    if (Math.abs(emissionChange) >= .16 && Math.abs(current.environment.co2 - comparable.environment.co2) > 250_000) {
      observations.push({ id: 'emisiones', severity: 1.7, issue: 'medioambiente',
        headline: emissionChange > 0 ? 'Suben las emisiones directas de la actividad modelada' : 'Bajan las emisiones directas de la actividad modelada',
        summary: 'Las emisiones directas de CO₂ han variado un ' + percentage(emissionChange) + ' respecto al mismo mes del año anterior.',
        references: [{ kind: 'ministry', id: 'medio-ambiente' }],
        editorial: {
          headline: `${emissionChange > 0 ? 'Aumentan' : 'Disminuyen'} las emisiones directas de CO₂`,
          lead: `El balance ambiental de ${month} registra ${formatSpanishNumber(current.environment.co2, 0)} toneladas de CO₂ en las actividades contabilizadas, un ${percentage(Math.abs(emissionChange))} ${emissionChange > 0 ? 'más' : 'menos'} que un año antes.`,
          context: [{ kind: 'ministry-tab', id: 'medio-ambiente/physical' }],
        },
      });
    }
  }
  const profile = resolveResourceProfile(economy);
  if (profile) {
    for (const [region, data] of Object.entries(current.regions)) {
      const last = earlier.regions[region];
      if (last && data.pressure - last.pressure >= 9 && data.pressure >= 36) {
        const name = state.territorialEconomy?.regions[region]?.name ?? region;
        observations.push({ id: 'presion-' + region, severity: 1.9, issue: 'medioambiente',
          headline: 'Aumenta la presión ambiental en ' + name,
          summary: 'El índice local simulado pasó de ' + number.format(last.pressure) + ' a ' + number.format(data.pressure) + ' sobre 100.',
          references: [{ kind: 'region', id: region }, { kind: 'ministry', id: 'medio-ambiente' }],
          editorial: {
            lead: `En ${month}, el indicador ambiental de ${name} subió de ${formatSpanishNumber(last.pressure)} a ${formatSpanishNumber(data.pressure)} puntos sobre 100.`,
            context: [{ kind: 'ministry-tab', id: 'medio-ambiente/physical' }],
          },
        });
      }
    }
    for (const [id, quantity] of Object.entries(economy.reserves)) {
      const deposit = profile.deposits[id];
      if (quantity > 0 || !deposit?.location || !(previous.reserves[id] > 0)) continue;
      const facilities = Object.values(profile.facilities).filter(site => site.kind === 'extraction' && site.depositId === id);
      observations.push({ id: 'agotamiento-' + id, severity: 4, issue: 'industria', historical: true,
        headline: 'Se agota la reserva explotable de ' + RESOURCES[deposit.resource].name.toLowerCase() + ' en ' + (facilities[0]?.name ?? deposit.name),
        summary: 'La última extracción consumió el saldo de la reserva de partida. La explotación ya no dispone de ese recurso para el siguiente periodo.',
        references: [{ kind: 'resource', id: deposit.resource }, { kind: 'deposit', id }, { kind: 'region', id: deposit.regionId },
          ...facilities.map(site => ({ kind: 'facility' as const, id: site.id }))],
        editorial: {
          lead: `La extracción de ${month} agotó la reserva explotable registrada en ${deposit.name}.`,
          ...(facilities.length > 0 && { paragraphs: [`La reserva abastecía a ${facilities.map(site => site.name).join(', ')}.`] }),
        },
      });
    }
    for (const [id, site] of Object.entries(profile.facilities)) {
      if (site.location && economy.facilities[id]?.status === 'cerrada' && previous.current.facilities[id]?.status !== 'cerrada') {
        observations.push({ id: 'cierre-' + id, severity: 3.8, issue: 'industria', historical: true,
          headline: 'Cierra ' + site.name, summary: 'La instalación registra un cierre en el último balance y deja de aportar producción y empleo directo.',
          references: [{ kind: 'facility', id }, { kind: 'region', id: site.regionId }],
          editorial: { lead: `El balance de ${month} registra el cierre de la instalación y el cese de su producción y empleo directo.` },
        });
      }
    }
  }
  const recent = state.newsFeed.filter(item => item.id.startsWith('news-recursos-') && daysBetween(item.date, state.currentDate) < 120);
  const available = observations.sort((a, b) => b.severity - a.severity)
    .filter(item => !recent.some(news => news.id.startsWith('news-recursos-' + item.id + '-')));
  const reported = available.filter((item, index) => !index || item.historical);
  const news = reported.map(item => nationalNews(state, {
    id: 'news-recursos-' + item.id + '-' + state.currentDate, category: 'economia',
    headline: item.headline, summary: item.summary, historical: item.historical,
    references: [{ kind: 'issue', id: item.issue }, { kind: 'ministry', id: 'industria' }, ...(item.references ?? [])],
    editorial: item.editorial,
  }));
  let next = state;
  for (const [i, dispatch] of news.entries()) {
    if (!dispatch.historical) continue;
    const issue = reported[i].issue;
    next = scheduleRepercussion(next, { id: dispatch.id + '-atencion', title: dispatch.headline, kind: 'economia',
      relatedNewsId: dispatch.id, references: dispatch.references, changes: [{ issue, attention: 1.25, satisfaction: 0 }] });
  }
  return { state: next, news };
}
