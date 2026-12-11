import { ES } from '../resources/spainPower';
import { MAP_CITIES } from '../geography';
import { SPAIN_PROVINCIAL_CAPITALS } from '../spainCities';
import type { BusinessPlace, Company } from './types';

type CompanyReference = Pick<Company, 'id' | 'name' | 'mark' | 'activityId' | 'headquarters' | 'shares' | 'facilityIds' | 'sources' | 'publicShare' | 'cooperative'>;
const place = (regionId: string, locality: string, lon: number, lat: number): BusinessPlace => ({ regionId, locality, lon, lat });

// Name, location and representative activity are references. Shares and initial ownership are scenario parameters.
const SPAIN: readonly CompanyReference[] = [
  { id: 'inditex', name: 'Inditex', mark: 'ITX', activityId: 'textil', headquarters: place(ES.galicia, 'Arteixo', -8.503, 43.317),
    shares: { [ES.galicia]: .32, [ES.cataluna]: .09, [ES.valencia]: .09 }, facilityIds: [], publicShare: 0,
    sources: ['https://www.inditex.com/itxcomweb/es/en/info/contact-us'] },
  { id: 'mercadona', name: 'Mercadona', mark: 'M', activityId: 'minorista', headquarters: place(ES.valencia, 'Tavernes Blanques', -.367, 39.507),
    shares: { [ES.valencia]: .22, [ES.madrid]: .10, [ES.andalucia]: .09, [ES.cataluna]: .06 }, facilityIds: [], publicShare: 0,
    sources: ['https://info.mercadona.es/document/es/memoria-anual-2023.pdf#page=97'] },
  { id: 'repsol', name: 'Repsol', mark: 'R', activityId: 'refino', headquarters: place(ES.madrid, 'Madrid', -3.684, 40.400),
    shares: { [ES.paisVasco]: .29, [ES.galicia]: .32, [ES.cataluna]: .30, [ES.murcia]: .32, [ES.mancha]: .32 },
    facilityIds: ['petronor', 'a-coruna-refino', 'tarragona-refino', 'cartagena-refino', 'puertollano-refino'], publicShare: 0,
    sources: ['https://www.repsol.com/es/conocenos/donde-trabajamos/sedes-repsol/index.cshtml', 'https://www.repsol.com/es/conocenos/nuestra-actividad/industrial/refino/index.cshtml'] },
  { id: 'iberdrola', name: 'Iberdrola', mark: 'IB', activityId: 'hidroelectrica', headquarters: place(ES.paisVasco, 'Bilbao', -2.936, 43.269),
    shares: { [ES.leon]: .32, [ES.extremadura]: .32 }, facilityIds: ['aldeadavila-i', 'alcantara'], publicShare: 0,
    sources: ['https://www.iberdrola.com/conocenos/donde-estamos/sede-corporativa', 'https://www.iberdrola.com/conocenos/generacion-electrica-power/energia-hidroelectrica/central-hidroelectrica-presa-aldeadavila'] },
  { id: 'telefonica', name: 'Telefónica', mark: 'TEF', activityId: 'operadores-telecom', headquarters: place(ES.madrid, 'Madrid', -3.664, 40.515),
    shares: { [ES.madrid]: .28, [ES.cataluna]: .09, [ES.andalucia]: .10 }, facilityIds: [], publicShare: .1,
    sources: ['https://www.telefonica.com/es/contacto/'] },
  { id: 'seat', name: 'SEAT', mark: 'SEAT', activityId: 'automocion', headquarters: place(ES.cataluna, 'Martorell', 1.923, 41.493),
    shares: { [ES.cataluna]: .31 }, facilityIds: [], publicShare: 0,
    sources: ['https://www.seat-cupra-mediacenter.es/instalaciones-seat-sa'] },
  { id: 'navantia', name: 'Navantia', mark: 'NAV', activityId: 'naval', headquarters: place(ES.madrid, 'Madrid', -3.683, 40.439),
    shares: { [ES.galicia]: .31, [ES.andalucia]: .28, [ES.murcia]: .23 }, facilityIds: [], publicShare: 1,
    sources: ['https://www.navantia.es/es/aviso-legal/', 'https://www.navantia.es/es/quienes-somos/capacidades/'] },
  { id: 'acerinox', name: 'Acerinox', mark: 'ACX', activityId: 'siderurgia', headquarters: place(ES.madrid, 'Madrid', -3.719, 40.481),
    shares: { [ES.andalucia]: .30 }, facilityIds: [], publicShare: 0,
    sources: ['https://www.acerinox.com/es/contacto/'] },
  { id: 'ebro-foods', name: 'Ebro Foods', mark: 'EBRO', activityId: 'alimentacion', headquarters: place(ES.madrid, 'Madrid', -3.688, 40.436),
    shares: { [ES.madrid]: .15, [ES.andalucia]: .13, [ES.valencia]: .11 }, facilityIds: [], publicShare: 0,
    sources: ['https://www.ebrofoods.es/informacion-de-interes/aviso-legal/', 'https://www.ebrofoods.es/negocios-e-innovacion/nuestras-companias/'] },
  { id: 'grifols', name: 'Grifols', mark: 'GRF', activityId: 'farmacia-avanzada', headquarters: place(ES.cataluna, 'Sant Cugat del Vallès', 2.071, 41.466),
    shares: { [ES.cataluna]: .31 }, facilityIds: [], publicShare: 0,
    sources: ['https://www.grifols.com/es/contacto'] },
  { id: 'amadeus', name: 'Amadeus', mark: 'AMS', activityId: 'software', headquarters: place(ES.madrid, 'Madrid', -3.690, 40.450),
    shares: { [ES.madrid]: .22 }, facilityIds: [], publicShare: 0,
    sources: ['https://amadeus.com/en/careers/locations/madrid'] },
  { id: 'indra', name: 'Indra', mark: 'IDR', activityId: 'tecnologia-defensa', headquarters: place(ES.madrid, 'Alcobendas', -3.628, 40.533),
    shares: { [ES.madrid]: .31, [ES.andalucia]: .11 }, facilityIds: [], publicShare: .28,
    sources: ['https://www.indragroup.com/es/oficinas-indra', 'https://www.indragroup.com/es/noticias/indra-group-activa-ecosistema-defensa-espanol-responder-plan-industrial-ministerio-defensa'] },
  { id: 'melia', name: 'Meliá', mark: 'MEL', activityId: 'alojamiento', headquarters: place(ES.baleares, 'Palma', 2.651, 39.586),
    shares: { [ES.baleares]: .24, [ES.canarias]: .10, [ES.andalucia]: .07 }, facilityIds: [], publicShare: 0,
    sources: ['https://www.meliahotelsinternational.com/es/shareholdersAndInvestors/LegalDocs/Estatutos%20Sociales%20MHI%202020_Esp_5.pdf#page=4'] },
  { id: 'cosentino', name: 'Cosentino', mark: 'COS', activityId: 'ceramica', headquarters: place(ES.andalucia, 'Cantoria', -2.191, 37.354),
    shares: { [ES.andalucia]: .28 }, facilityIds: [], publicShare: 0,
    sources: ['https://assetstools.cosentino.com/api/v1/bynder/doc/2D03C0D2-CD7F-40E0-A7E82FD151A35630/iso-50001-energia.pdf?dl=iso-50001-energia.pdf#page=1'] },
  { id: 'dcoop', name: 'Dcoop', mark: 'DCO', activityId: 'aceitunas', headquarters: place(ES.andalucia, 'Antequera', -4.558, 37.037),
    shares: { [ES.andalucia]: .24, [ES.mancha]: .10, [ES.extremadura]: .05 }, facilityIds: [], publicShare: 0, cooperative: true,
    sources: ['https://www.dcoop.es/contacto', 'https://www.dcoop.es/informacion-corporativa/areas-de-actividad/socios/aceitunas'] },
];

export const ENTERPRISE_PROFILES: Readonly<Record<string, readonly CompanyReference[] | undefined>> = { '724': SPAIN };

const SPAIN_BUSINESS_SEATS: Record<string, string> = {
  [ES.andalucia]: 'sevilla', [ES.aragon]: 'zaragoza', [ES.asturias]: 'oviedo', [ES.baleares]: 'palma',
  [ES.canarias]: 'las-palmas-de-gran-canaria', [ES.cantabria]: 'santander', [ES.cataluna]: 'barcelona',
  [ES.ceuta]: 'ceuta', [ES.extremadura]: 'merida', [ES.galicia]: 'santiago-de-compostela',
  [ES.leon]: 'valladolid', [ES.mancha]: 'toledo', [ES.madrid]: 'madrid', [ES.melilla]: 'melilla',
  [ES.murcia]: 'murcia', [ES.navarra]: 'pamplona', [ES.paisVasco]: 'vitoria-gasteiz', [ES.rioja]: 'logrono', [ES.valencia]: 'valencia',
};

export function businessSeat(nationId: string, regionId: string): BusinessPlace | undefined {
  if (nationId !== '724') return;
  const id = SPAIN_BUSINESS_SEATS[regionId];
  const city = MAP_CITIES.find(item => item.id === id);
  if (city) return place(regionId, city.name, city.lon, city.lat);
  const capital = SPAIN_PROVINCIAL_CAPITALS.find(([, key]) => key === id);
  if (capital) return place(regionId, capital[2], capital[4], capital[5]);
}
