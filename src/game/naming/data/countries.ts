import type { Culture } from '../profiles';

// Pesos relativos de juego, sin pretensión censal. Cada selección mantiene un repertorio coherente.
type Mix = Partial<Record<Culture, number>>;
export const multilingualMarkets = new Set(['756', '056', '124', '702', '458', '356']);
const groups: [string, Culture | Mix][] = [
  ['724', { hispano: 88, latino: 5, magrebi: 2, rumano: 1, arabe: 1, chino: 1, anglosajon: 1, luso: 1 }],
  ['020', { hispano: 70, frances: 20, luso: 10 }],
  ['032 068 152 170 188 192 214 218 222 320 340 484 558 591 600 604 630 858 862', { latino: 75, hispano: 25 }],
  ['076', { brasil: 92, luso: 6, italiano: 1, japones: 1 }],
  ['620 024 132 508 624 626 678', 'luso'],
  ['840', { anglosajon: 68, latino: 14, chino: 4, frances: 2, italiano: 3, hindi: 3, coreano: 2, filipino: 2, vietnamita: 2 }],
  ['124', { anglosajon: 64, frances: 24, chino: 4, hindi: 4, arabe: 2, filipino: 2 }],
  ['826', { anglosajon: 85, hindi: 4, pakistani: 4, polaco: 3, yoruba: 2, bangladesi: 2 }],
  ['036 554', { anglosajon: 83, chino: 6, hindi: 4, vietnamita: 3, polinesio: 4 }],
  ['372 470 831 832 833', 'anglosajon'],
  ['028 044 052 060 092 136 212 238 308 328 388 500 654 659 660 662 670 780 796 850', 'anglosajon'],
  ['084', { anglosajon: 55, latino: 45 }],
  ['250', { frances: 87, magrebi: 7, luso: 3, sahel: 3 }],
  ['332 492 652 663 666', 'frances'],
  ['276 040 438', { germanico: 90, turco: 5, balcanico: 3, polaco: 2 }],
  ['756', { germanico: 62, frances: 26, italiano: 12 }],
  ['056', { neerlandes: 56, frances: 42, germanico: 2 }],
  ['442', { germanico: 43, frances: 37, luso: 20 }],
  ['528 531 533 534 740', 'neerlandes'],
  ['380 336 674', 'italiano'],
  ['208 234 248 304 578 752', 'nordico'],
  ['246', { fines: 92, nordico: 8 }],
  ['352', 'islandes'],
  ['233', 'estonio'], ['428', 'leton'], ['440', 'lituano'],
  ['643 112', 'eslavo'], ['804', 'ucraniano'], ['616', 'polaco'], ['203 703', 'checo'],
  ['070 191 499 688 705', 'balcanico'], ['100 807', 'bulgaro'],
  ['008 903', 'albanes'], ['300 196', 'griego'], ['498 642', 'rumano'], ['348', 'hungaro'],
  ['268', 'georgiano'], ['051', 'armenio'], ['031 792 901', 'turco'],
  ['398 417 795 860', { centroasiatico: 82, eslavo: 18 }],
  ['004 364 762', 'persa'], ['376', { hebreo: 82, arabe: 18 }],
  ['048 275 368 400 414 422 512 634 682 760 784 887 818 729', 'arabe'],
  ['012 434 478 504 732 788', 'magrebi'],
  ['156 158 344 446', 'chino'], ['392', 'japones'], ['408 410', 'coreano'], ['496', 'mongol'],
  ['356', { hindi: 57, tamil: 18, bengali: 15, pakistani: 6, nepali: 4 }],
  ['050', { bangladesi: 88, bengali: 12 }], ['586 905', 'pakistani'], ['524 064', 'nepali'],
  ['144', { cingales: 75, tamil: 25 }], ['462', 'arabe'],
  ['104', 'birmano'], ['116', 'jemer'], ['418 764', 'tailandes'], ['704', 'vietnamita'],
  ['360', 'indonesio'], ['608', 'filipino'], ['096', 'malayo'],
  ['458', { malayo: 65, chino: 24, tamil: 11 }], ['702', { chino: 68, malayo: 15, tamil: 10, anglosajon: 7 }],
  ['204 270 324 384 466 686 768 854', 'sahel'], ['562', 'hausa'],
  ['566', { yoruba: 47, hausa: 36, anglosajon: 17 }], ['288', 'akan'], ['430 694', 'anglosajon'],
  ['226', 'hispano'], ['120 140 178 180 266', 'congo'], ['148', { arabe: 50, sahel: 50 }],
  ['108 646', 'grandesLagos'], ['231 232', 'amharico'], ['262 706 902', 'somali'],
  ['404', { kikuyu: 65, suajili: 35 }], ['174 800 834', 'suajili'], ['728', 'anglosajon'],
  ['450', 'malgache'], ['480 690', { frances: 55, hindi: 25, anglosajon: 20 }],
  ['710 516', { nguni: 60, anglosajon: 25, neerlandes: 15 }],
  ['072 426 748', 'nguni'], ['454 716 894', 'shona'],
  ['016 184 570 776 882', 'polinesio'], ['258 540 876', { frances: 60, polinesio: 40 }],
  ['090 242 296 316 520 548 574 580 583 584 585 598 612', 'anglosajon'],
  // Dependencias del atlas sin población estable. Solo se usan a petición.
  ['086 239 334 904', 'anglosajon'], ['260', 'frances'],
];

export const countryProfiles = new Map<string, [Culture, number][]>();
for (const [ids, mix] of groups) {
  const choices: [Culture, number][] = typeof mix === 'string' ? [[mix, 1]] : Object.entries(mix) as [Culture, number][];
  for (const id of ids.split(' ')) {
    if (countryProfiles.has(id)) throw new Error('Perfil nacional duplicado ' + id);
    countryProfiles.set(id, choices);
  }
}
