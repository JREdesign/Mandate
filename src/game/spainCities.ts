import type { MapCity } from './types';

type ProvincialCapital = [provinceCode: string, id: string, name: string, population: number, lon: number, lat: number];

// Padrón municipal a 1 de enero de 2025, BOE-A-2025-25362.
// Coordenadas del Anuario del Observatorio Astronómico de Madrid 2027, pp. 161–163.
// A Coruña usa la plaza de María Pita. Santander y Santa Cruz conservan los puntos del atlas anterior.
export const SPAIN_PROVINCIAL_CAPITALS: readonly ProvincialCapital[] = [
  ['01', 'vitoria-gasteiz', 'Vitoria-Gasteiz', 260_699, -2.67278, 42.85056],
  ['02', 'albacete', 'Albacete', 175_400, -1.85583, 38.99583],
  ['03', 'alicante', 'Alicante', 366_221, -0.48250, 38.34556],
  ['04', 'almeria', 'Almería', 205_468, -2.46722, 36.83833],
  ['05', 'avila', 'Ávila', 59_107, -4.69750, 40.65583],
  ['06', 'badajoz', 'Badajoz', 150_209, -6.96944, 38.87833],
  ['07', 'palma', 'Palma', 434_786, 2.64806, 39.56750],
  ['08', 'barcelona', 'Barcelona', 1_731_649, 2.17639, 41.38417],
  ['09', 'burgos', 'Burgos', 177_402, -3.70417, 42.34111],
  ['10', 'caceres', 'Cáceres', 96_651, -6.37000, 39.47472],
  ['11', 'cadiz', 'Cádiz', 109_950, -6.29528, 36.52889],
  ['12', 'castellon-de-la-plana', 'Castellón de la Plana', 183_711, -0.03694, 39.98611],
  ['13', 'ciudad-real', 'Ciudad Real', 76_217, -3.93111, 38.98639],
  ['14', 'cordoba', 'Córdoba', 323_262, -4.77944, 37.87889],
  ['15', 'a-coruna', 'A Coruña', 251_543, -8.39630, 43.37136],
  ['16', 'cuenca', 'Cuenca', 53_600, -2.13139, 40.07667],
  ['17', 'girona', 'Girona', 108_666, 2.82639, 41.98750],
  ['18', 'granada', 'Granada', 233_975, -3.60000, 37.17639],
  ['19', 'guadalajara', 'Guadalajara', 92_834, -3.16250, 40.63444],
  ['20', 'san-sebastian', 'Donostia-San Sebastián', 189_866, -1.98194, 43.31722],
  ['21', 'huelva', 'Huelva', 143_215, -6.95222, 37.26306],
  ['22', 'huesca', 'Huesca', 55_454, -0.40833, 42.14056],
  ['23', 'jaen', 'Jaén', 112_235, -3.79028, 37.76528],
  ['24', 'leon', 'León', 123_446, -5.56694, 42.59917],
  ['25', 'lleida', 'Lleida', 146_266, 0.62667, 41.61778],
  ['26', 'logrono', 'Logroño', 152_150, -2.44556, 42.46639],
  ['27', 'lugo', 'Lugo', 100_143, -7.55778, 43.00917],
  ['28', 'madrid', 'Madrid', 3_506_730, -3.68750, 40.40833],
  ['29', 'malaga', 'Málaga', 599_063, -4.42000, 36.72028],
  ['30', 'murcia', 'Murcia', 479_405, -1.12861, 37.98444],
  ['31', 'pamplona', 'Pamplona', 209_094, -1.64083, 42.81972],
  ['32', 'ourense', 'Ourense', 105_769, -7.86333, 42.33667],
  ['33', 'oviedo', 'Oviedo', 223_968, -5.84361, 43.36222],
  ['34', 'palencia', 'Palencia', 77_466, -4.53694, 42.01111],
  ['35', 'las-palmas-de-gran-canaria', 'Las Palmas de Gran Canaria', 381_868, -15.41472, 28.10083],
  ['36', 'pontevedra', 'Pontevedra', 83_316, -8.64778, 42.43389],
  ['37', 'salamanca', 'Salamanca', 146_110, -5.66611, 40.96056],
  ['38', 'santa-cruz-de-tenerife', 'Santa Cruz de Tenerife', 211_957, -16.25490, 28.46970],
  ['39', 'santander', 'Santander', 175_425, -3.80998, 43.46230],
  ['40', 'segovia', 'Segovia', 52_375, -4.12500, 40.95000],
  ['41', 'sevilla', 'Sevilla', 689_423, -5.99250, 37.38611],
  ['42', 'soria', 'Soria', 41_025, -2.45917, 41.76611],
  ['43', 'tarragona', 'Tarragona', 143_649, 1.25833, 41.11917],
  ['44', 'teruel', 'Teruel', 36_655, -1.10722, 40.34389],
  ['45', 'toledo', 'Toledo', 87_216, -4.02417, 39.85722],
  ['46', 'valencia', 'Valencia', 840_792, -0.37528, 39.47556],
  ['47', 'valladolid', 'Valladolid', 302_614, -4.72306, 41.65222],
  ['48', 'bilbao', 'Bilbao', 351_124, -2.92389, 43.25722],
  ['49', 'zamora', 'Zamora', 59_815, -5.75472, 41.49917],
  ['50', 'zaragoza', 'Zaragoza', 693_091, -0.87861, 41.65667],
];

export function municipalMarkerSize(population: number): NonNullable<MapCity['size']> {
  if (population >= 300_000) return 'grande';
  return population >= 100_000 ? 'mediana' : 'pequeña';
}
