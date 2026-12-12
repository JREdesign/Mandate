import { ES } from '../resources/spainPower';
import type { EconomicSector } from '../economy/types';

export const usdPerEuro = 1.08; // Fixed scenario conversion for EUR physical quotes.

// Reusable scenario weights. Only the gas benchmark uses an observed lead share.
export const union = new Set('040 056 100 191 196 203 208 233 246 250 276 300 348 372 380 428 440 442 470 528 616 620 642 703 705 724 752'.split(' '));
export const specialists: Partial<Record<EconomicSector, string[]>> = {
  agricultura: ['076','032','840','250','804','504','036','764','528','124'],
  industria: ['156','276','380','250','792','392','484','840','616','410'],
  tecnologia: ['158','410','392','840','156','528','276','702','376','356'],
  servicios: ['840','826','250','276','372','756','528','356','702','442'],
  energia: ['682','840','578','012','634','784','124','076','566','036','398','643'],
  construccion: ['156','276','250','792','784','410'],
};
export const resourceOrigins: Record<string, string> = {
  gas: '012 840 566 634 578 643', petroleo: '840 484 076 566 682 368 818 578', carbon: '036 170 840 360 710',
  derivados: '840 528 380 682 356', uranio: '398 124 036 516 860 710', hierro: '076 036 124 710 752',
  cobre: '152 604 484 180 036 124', litio: '036 152 032 156', cobalto: '180 360 036 124',
  niquel: '360 608 124 036 540', bauxita: '324 036 076 356', grafito: '156 508 076 450',
  'tierras-raras': '156 036 840 104', platino: '710 716 124', fosfatos: '504 156 840 400',
  potasa: '124 276 376 400', estano: '360 156 604 068', tungsteno: '156 704 620 068',
  manganeso: '710 266 036 076', oro: '036 124 840 288', plata: '484 604 156 616',
  zinc: '604 036 156 484', plomo: '036 484 604 156', pesca: '504 578 250 620 032', madera: '620 250 752 246 076',
};
export const networks: Record<string, { grid: string; visitors: string; nearby: string; touristScale: number }> = {
  '724': { grid: '250 620 504 020', visitors: '826 250 276 380 528 840 620 056 372 756 752 616',
    nearby: '250 620 504 380 276 826 528 056 020', touristScale: 1.67 },
};
export const routeProfile = (id: string) => networks[id] ?? { grid: '', visitors: '', nearby: '', touristScale: .52 };

// Beach, heritage, city, rural, mountain, conventions. Beds per billion of accommodation capacity.
export const destinations: Record<string, number[]> = {
  [ES.andalucia]: [5,4,2,2,1,1,44500], [ES.aragon]: [0,3,1,3,5,1,71000],
  [ES.asturias]: [2,2,1,5,4,1,69000], [ES.baleares]: [8,2,1,1,0,1,105000],
  [ES.canarias]: [8,1,2,2,1,1,82000], [ES.cantabria]: [3,2,1,4,3,1,74000],
  [ES.leon]: [0,5,1,4,2,1,59000], [ES.mancha]: [0,4,1,5,1,1,58000],
  [ES.cataluna]: [5,3,5,1,3,4,42000], [ES.valencia]: [6,2,3,1,0,2,62000],
  [ES.extremadura]: [0,4,1,6,1,0,64000], [ES.galicia]: [3,5,1,5,1,1,58000],
  [ES.madrid]: [0,5,7,1,1,6,17800], [ES.murcia]: [5,2,1,2,1,1,47000],
  [ES.navarra]: [0,3,1,4,4,1,66000], [ES.paisVasco]: [2,4,4,3,2,4,46000],
  [ES.rioja]: [0,4,1,5,1,2,62000], [ES.ceuta]: [2,2,3,1,0,2,24000], [ES.melilla]: [2,2,3,1,0,2,24000],
};
export const winterSun = new Set<string>([ES.canarias]);
