interface RegionProfile {
  seat: string;
  population: number;
  areaKm2: number;
}

export const SPAIN_REGION_DATA_SOURCE =
  'https://www.ine.es/prodyser/espa_cifras/EEC_2026_PUBLICACION_COMPLETA.pdf#page=54';

// INE, España en cifras 2026. Population as of 2025-01-01. Areas from IGN in the same table.
export const SPAIN_REGION_PROFILES: Partial<Record<string, RegionProfile>> = {
  'ES-ANDALUCIA': { seat: 'Sevilla', population: 8_676_713, areaKm2: 87_628 },
  'ES-ARAGON': { seat: 'Zaragoza', population: 1_364_621, areaKm2: 47_740 },
  'ES-PRINCIPADO_DE_ASTU': { seat: 'Oviedo', population: 1_015_128, areaKm2: 10_606 },
  'ES-ISLAS_BALEARES': { seat: 'Palma', population: 1_249_844, areaKm2: 4_992 },
  'ES-ISLAS_CANARIAS': { seat: 'Las Palmas de Gran Canaria y Santa Cruz de Tenerife', population: 2_258_866, areaKm2: 7_446 },
  'ES-CANTABRIA': { seat: 'Santander', population: 593_623, areaKm2: 5_330 },
  'ES-CASTILLA_Y_LEON': { seat: 'Valladolid', population: 2_401_221, areaKm2: 94_218 },
  'ES-CASTILLA_LA_MANCHA': { seat: 'Toledo', population: 2_126_378, areaKm2: 79_447 },
  'ES-CATALUNA': { seat: 'Barcelona', population: 8_124_126, areaKm2: 32_112 },
  'ES-COMUNIDAD_VALENCIA': { seat: 'Valencia', population: 5_425_182, areaKm2: 23_266 },
  'ES-EXTREMADURA': { seat: 'Mérida', population: 1_053_345, areaKm2: 41_634 },
  'ES-GALICIA': { seat: 'Santiago de Compostela', population: 2_714_741, areaKm2: 29_584 },
  'ES-COMUNIDAD_DE_MADRI': { seat: 'Madrid', population: 7_113_886, areaKm2: 8_027 },
  'ES-REGION_DE_MURCIA': { seat: 'Murcia', population: 1_586_989, areaKm2: 11_316 },
  'ES-NAVARRA': { seat: 'Pamplona', population: 683_854, areaKm2: 10_392 },
  'ES-PAIS_VASCO': { seat: 'Vitoria-Gasteiz', population: 2_242_343, areaKm2: 7_234 },
  'ES-LA_RIOJA': { seat: 'Logroño', population: 326_803, areaKm2: 5_045 },
  'ES-CE': { seat: 'Ceuta', population: 83_567, areaKm2: 20 },
  'ES-ML': { seat: 'Melilla', population: 87_067, areaKm2: 14 },
};

// Published land-area references for features reduced to points in the base atlas. See docs/mapa.md.
export const SMALL_ISLAND_AREAS_KM2: Partial<Record<string, number>> = {
  'IN-LD': 32.69,
  'IO-TERRITORIO_BRITANI': 60,
  'TV-TUVALU': 26,
  'MV-26': 21.6,
  'CN-ISLAS_PARACELSO': 7.75,
  'N036-ISLAS_DEL_MAR_DEL_': 3,
  'TK-TOKELAU': 12,
  'N608-ISLAS_SPRATLY': 2,
  'BS-BI': 11 * 2.589988,
};
