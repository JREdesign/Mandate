import type { ContinentId, MapCity } from './types';

interface Continent {
  id: ContinentId;
  name: string;
  nationIds: readonly string[];
}

// Country/area groups follow UN M49, with Central America and the Caribbean grouped under North America.
// https://unstats.un.org/unsd/methodology/m49/overview/
// The additional areas in the atlas use the geography of their location or administrative grouping.
export const CONTINENTS: readonly Continent[] = [
  { id: 'africa', name: 'África', nationIds: [
    '012', '024', '072', '086', '108', '120', '132', '140', '148', '174', '178',
    '180', '204', '226', '231', '232', '260', '262', '266', '270', '288', '324',
    '384', '404', '426', '430', '434', '450', '454', '466', '478', '480', '504',
    '508', '516', '562', '566', '624', '646', '654', '678', '686', '690', '694',
    '706', '710', '716', '728', '729', '732', '748', '768', '788', '800', '818',
    '834', '854', '894', '902',
  ] },
  { id: 'america-del-norte', name: 'América del Norte', nationIds: [
    '028', '044', '052', '060', '084', '092', '124', '136', '188', '192', '212',
    '214', '222', '304', '308', '320', '332', '340', '388', '484', '500', '531',
    '533', '534', '558', '591', '630', '652', '659', '660', '662', '663', '666',
    '670', '780', '796', '840', '850',
  ] },
  { id: 'america-del-sur', name: 'América del Sur', nationIds: [
    '032', '068', '076', '152', '170', '218', '238', '239', '328', '600', '604',
    '740', '858', '862',
  ] },
  { id: 'antartida', name: 'Antártida', nationIds: [] },
  { id: 'asia', name: 'Asia', nationIds: [
    '004', '031', '048', '050', '051', '064', '096', '104', '116', '144', '156',
    '158', '196', '268', '275', '344', '356', '360', '364', '368', '376', '392',
    '398', '400', '408', '410', '414', '417', '418', '422', '446', '458', '462',
    '496', '512', '524', '586', '608', '626', '634', '682', '702', '704', '760',
    '762', '764', '784', '792', '795', '860', '887', '901', '905',
  ] },
  { id: 'europa', name: 'Europa', nationIds: [
    '008', '020', '040', '056', '070', '100', '112', '191', '203', '208', '233',
    '234', '246', '248', '250', '276', '300', '336', '348', '352', '372', '380',
    '428', '438', '440', '442', '470', '492', '498', '499', '528', '578', '616',
    '620', '642', '643', '674', '688', '703', '705', '724', '752', '756', '804',
    '807', '826', '831', '832', '833', '903',
  ] },
  { id: 'oceania', name: 'Oceanía', nationIds: [
    '016', '036', '090', '184', '242', '258', '296', '316', '334', '520', '540',
    '548', '554', '570', '574', '580', '583', '584', '585', '598', '612', '776',
    '876', '882', '904',
  ] },
];

const continentByNation = new Map(
  CONTINENTS.flatMap(continent => continent.nationIds.map(id => [id, continent.id] as const))
);

export function getNationContinentId(nationId: string): ContinentId | null {
  return continentByNation.get(nationId) ?? null;
}

// Regional seats outside the provincial capitals, the autonomous cities and other municipalities.
// https://www.ign.es/web/resources/acercaDe/libDigPub/Directrices_toponimicas_2023.pdf#page=81
export const MAP_CITIES: readonly MapCity[] = [
  { id: 'santiago-de-compostela', name: 'Santiago de Compostela', regionId: 'ES-GALICIA', lon: -8.5448, lat: 42.8782, size: 'mediana' },
  { id: 'merida', name: 'Mérida', regionId: 'ES-EXTREMADURA', lon: -6.3437, lat: 38.9161, size: 'mediana' },
  { id: 'ceuta', name: 'Ceuta', regionId: 'ES-CE', lon: -5.3162, lat: 35.8894, size: 'mediana' },
  { id: 'melilla', name: 'Melilla', regionId: 'ES-ML', lon: -2.9381, lat: 35.2923, size: 'mediana' },
  { id: 'ronda', name: 'Ronda', regionId: 'ES-ANDALUCIA', lon: -5.1672, lat: 36.7462, size: 'pequeña' },
  { id: 'jaca', name: 'Jaca', regionId: 'ES-ARAGON', lon: -0.5499, lat: 42.5699, size: 'pequeña' },
  { id: 'olot', name: 'Olot', regionId: 'ES-CATALUNA', lon: 2.4873, lat: 42.1821, size: 'pequeña' },
  { id: 'tudela', name: 'Tudela', regionId: 'ES-NAVARRA', lon: -1.6066, lat: 42.0618, size: 'pequeña' },
];

