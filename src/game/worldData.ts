import {
  DiplomaticBloc,
  GameState,
  GeopoliticalRegion,
  LeaderProfile,
  Nation,
  PlayerPoliticalRole,
  ScenarioDefinition,
} from './types';
import {
  buildLeaderFromParty,
  createInitialPoliticalState,
  INCUMBENT_RULING_PARTY_ID,
} from './politics';
import {
  createOpeningNewsEvents,
  START_MINUTES_OF_DAY,
} from './simulation';
import { createCivicState } from './legislation';
import { getNationContinentId } from './geography';
import { withForeignLeaders } from './foreignLeaders';

/** While core systems are being built, gameplay is focused exclusively on Spain ("724") */
export const LOCKED_PLAYABLE_NATION_ID = '724';

export const SCENARIOS: ScenarioDefinition[] = [
  {
    id: 'multipolar-2026',
    name: '2026: Orden Multipolar',
    startDate: '2026-01-01',
    subtitle: 'Reequilibrio de bloques, rutas comerciales y soberanía tecnológica',
    briefing:
      'Las cadenas globales se reconfiguran entre bloques rivales mientras las potencias medias ganan peso decisivo en energía, semiconductores y diplomacia regional.',
    globalTension: 46,
    featuredNationIds: ['724', '840', '156', '076', '276', '484', '356', '392'],
    initialModifiers: {},
  },
  {
    id: 'energy-shock-2026',
    name: '2026: Crisis Energética Global',
    startDate: '2026-07-01',
    subtitle: 'Escasez de suministros, inflación alta y disputa por corredores marítimos',
    briefing:
      'Un bloqueo simultáneo en rutas estratégicas dispara el coste de la energía y presiona la estabilidad social. Solo las naciones con diplomacia ágil y reforma industrial prosperarán.',
    globalTension: 68,
    featuredNationIds: ['724', '250', '682', '032', '840', '156', '792', '504'],
    initialModifiers: {
      inflationOffset: 2.4,
      stabilityOffset: -8,
    },
  },
  {
    id: 'quantum-2030',
    name: '2030: Frontera Cuántica',
    startDate: '2030-01-01',
    subtitle: 'Carrera por la IA soberana, órbita baja y federaciones continentales',
    briefing:
      'La automatización industrial y los recursos orbitales redibujan el poder nacional. Nuevas alianzas federales compiten por liderar la segunda mitad del siglo XXI.',
    globalTension: 54,
    featuredNationIds: ['724', '410', '840', '156', '356', '276', '076', '826'],
    initialModifiers: {
      techOffset: 8,
    },
  },
];

interface RawNationSeed {
  id: string;
  name: string;
  capital: string;
  region: GeopoliticalRegion;
  bloc: DiplomaticBloc;
  ideology: string;
  gdp: number;
  population: number;
  stability: number;
  military: number;
  technology: number;
  prestige: number;
  traits: string[];
  color?: string;
}

const REGION_PALETTE: Record<GeopoliticalRegion, string[]> = {
  'Europa Occidental': ['#3b6c94', '#4d7ea8', '#5b6fa3', '#3d7d7a', '#6a5f8e', '#4b86a8'],
  'Europa Oriental': ['#6f597d', '#875c6e', '#5d6d85', '#7b6855', '#51756b', '#8c5e58'],
  'América del Norte': ['#2f6690', '#3a7ca5', '#4c806a'],
  'América Latina': ['#3b8569', '#5a8f5e', '#447f8c', '#8a7a47', '#6c8549', '#3f728f'],
  'Oriente Medio': ['#9c7b43', '#8c6443', '#7a6f47', '#a67f51', '#7d594b'],
  'África del Norte': ['#a38552', '#8f7248', '#7c8254', '#9c6e4b'],
  'África Subsahariana': ['#5d8052', '#7a7d48', '#8a6845', '#4b7a6b', '#6d784e', '#916e4c'],
  'Asia Oriental': ['#9e4c4c', '#507294', '#856548', '#687f5a', '#7c5373'],
  'Asia Meridional': ['#b07a45', '#5c8264', '#876351', '#6b7e54'],
  'Sudeste Asiático': ['#4b857e', '#6f8754', '#8c754b', '#52738f', '#7e6378'],
  'Asia Central': ['#737558', '#85714e', '#5d7a72', '#786259'],
  'Oceanía': ['#3f7c85', '#4d8774', '#5b7294'],
};

/** Detailed real-world profiles for major and key regional geopolitical actors */
const DETAILED_NATIONS: RawNationSeed[] = [
  { id: '724', name: 'España', capital: 'Madrid', region: 'Europa Occidental', bloc: 'OTAN / UE', ideology: 'Democracia Parlamentaria', gdp: 1750, population: 48.6, stability: 76, military: 66, technology: 78, prestige: 76, traits: ['Puente Euro-Latinoamericano', 'Energías Renovables', 'Turismo y Logística'], color: '#b57c38' },
  { id: '840', name: 'Estados Unidos', capital: 'Washington D. C.', region: 'América del Norte', bloc: 'OTAN', ideology: 'República Federal', gdp: 29200, population: 336.0, stability: 72, military: 98, technology: 96, prestige: 94, traits: ['Superpotencia Naval', 'Líder en IA y Semiconductores', 'Reserva Monetaria Global'], color: '#356996' },
  { id: '156', name: 'China', capital: 'Pekín', region: 'Asia Oriental', bloc: 'BRICS+', ideology: 'República Popular', gdp: 18900, population: 1408.0, stability: 78, military: 92, technology: 92, prestige: 88, traits: ['Fábrica Global', 'Tierras Raras', 'Infraestructura Estratégica'], color: '#a84444' },
  { id: '276', name: 'Alemania', capital: 'Berlín', region: 'Europa Occidental', bloc: 'OTAN / UE', ideology: 'República Federal', gdp: 4650, population: 84.4, stability: 79, military: 70, technology: 89, prestige: 84, traits: ['Motor Industrial Europeo', 'Ingeniería de Precisión', 'Superávit Exportador'], color: '#5b6878' },
  { id: '250', name: 'Francia', capital: 'París', region: 'Europa Occidental', bloc: 'OTAN / UE', ideology: 'República Semipresidencial', gdp: 3180, population: 68.2, stability: 71, military: 83, technology: 87, prestige: 86, traits: ['Potencia Nuclear', 'Industria Aeroespacial', 'Proyección Diplomática'], color: '#3f5f9e' },
  { id: '826', name: 'Reino Unido', capital: 'Londres', region: 'Europa Occidental', bloc: 'OTAN', ideology: 'Monarquía Parlamentaria', gdp: 3560, population: 68.3, stability: 74, military: 82, technology: 88, prestige: 85, traits: ['Centro Financiero Global', 'Potencia Nuclear Naval', 'Inteligencia Estratégica'], color: '#8f475a' },
  { id: '380', name: 'Italia', capital: 'Roma', region: 'Europa Occidental', bloc: 'OTAN / UE', ideology: 'República Parlamentaria', gdp: 2360, population: 58.9, stability: 71, military: 72, technology: 80, prestige: 79, traits: ['Manufactura Avanzada', 'Control del Mediterráneo', 'Patrimonio Cultural'], color: '#458062' },
  { id: '620', name: 'Portugal', capital: 'Lisboa', region: 'Europa Occidental', bloc: 'OTAN / UE', ideology: 'República Semipresidencial', gdp: 305, population: 10.6, stability: 81, military: 48, technology: 73, prestige: 68, traits: ['Corredor Atlántico', 'Energía Eólica Marina', 'Vínculos Lusófonos'], color: '#397358' },
  { id: '616', name: 'Polonia', capital: 'Varsovia', region: 'Europa Oriental', bloc: 'OTAN / UE', ideology: 'República Parlamentaria', gdp: 880, population: 36.7, stability: 76, military: 76, technology: 75, prestige: 70, traits: ['Bastión Oriental', 'Crecimiento Industrial', 'Modernización Militar'], color: '#9c5260' },
  { id: '804', name: 'Ucrania', capital: 'Kiev', region: 'Europa Oriental', bloc: 'No Alineados', ideology: 'República Semipresidencial', gdp: 195, population: 36.5, stability: 52, military: 75, technology: 68, prestige: 72, traits: ['Granero de Europa', 'Industria de Drones', 'Resiliencia Nacional'], color: '#4c7fb0' },
  { id: '643', name: 'Rusia', capital: 'Moscú', region: 'Europa Oriental', bloc: 'BRICS+', ideology: 'República Federal Presidencial', gdp: 2150, population: 143.5, stability: 65, military: 90, technology: 76, prestige: 73, traits: ['Reservas Energéticas Masivas', 'Arsenal Nuclear', 'Ruta del Ártico'], color: '#426b57' },
  { id: '792', name: 'Turquía', capital: 'Ankara', region: 'Oriente Medio', bloc: 'OTAN', ideology: 'República Presidencial', gdp: 1240, population: 85.4, stability: 63, military: 80, technology: 72, prestige: 74, traits: ['Control de los Estrechos', 'Industria de Defensa', 'Puente Euroasiático'], color: '#a34a43' },
  { id: '076', name: 'Brasil', capital: 'Brasilia', region: 'América Latina', bloc: 'BRICS+', ideology: 'República Federal', gdp: 2320, population: 212.5, stability: 70, military: 71, technology: 70, prestige: 78, traits: ['Potencia Agroalimentaria', 'Amazonia y Biocombustibles', 'Liderazgo Sudamericano'], color: '#3d875c' },
  { id: '484', name: 'México', capital: 'Ciudad de México', region: 'América Latina', bloc: 'CELAC', ideology: 'República Federal', gdp: 1890, population: 130.0, stability: 67, military: 62, technology: 69, prestige: 74, traits: ['Manufactura Nearshoring', 'Puente Norte-Sur', 'Recursos Energéticos'], color: '#3b7d64' },
  { id: '032', name: 'Argentina', capital: 'Buenos Aires', region: 'América Latina', bloc: 'CELAC', ideology: 'República Federal', gdp: 640, population: 46.7, stability: 61, military: 56, technology: 67, prestige: 69, traits: ['Triángulo del Litio', 'Vaca Muerta', 'Exportador Agroindustrial'], color: '#4d88ab' },
  { id: '170', name: 'Colombia', capital: 'Bogotá', region: 'América Latina', bloc: 'CELAC', ideology: 'República Presidencial', gdp: 390, population: 52.3, stability: 65, military: 60, technology: 62, prestige: 63, traits: ['Dos Océanos', 'Biodiversidad Estratégica', 'Minería y Café'], color: '#9e8842' },
  { id: '152', name: 'Chile', capital: 'Santiago', region: 'América Latina', bloc: 'CELAC', ideology: 'República Presidencial', gdp: 350, population: 19.7, stability: 76, military: 59, technology: 71, prestige: 68, traits: ['Cobre y Litio', 'Hidrógeno Verde', 'Estabilidad Financiera'], color: '#4d6f9e' },
  { id: '604', name: 'Perú', capital: 'Lima', region: 'América Latina', bloc: 'CELAC', ideology: 'República Presidencial', gdp: 280, population: 34.4, stability: 60, military: 54, technology: 59, prestige: 61, traits: ['Minería de Cobre', 'Puerto del Pacífico', 'Patrimonio Andino'], color: '#94524d' },
  { id: '862', name: 'Venezuela', capital: 'Caracas', region: 'América Latina', bloc: 'CELAC', ideology: 'República Bolivariana', gdp: 115, population: 28.4, stability: 44, military: 55, technology: 48, prestige: 46, traits: ['Mayores Reservas Petroleras', 'Arco Minero', 'Posición Caribeña'], color: '#8f6c43' },
  { id: '124', name: 'Canadá', capital: 'Ottawa', region: 'América del Norte', bloc: 'OTAN', ideology: 'Monarquía Parlamentaria Federal', gdp: 2240, population: 41.2, stability: 84, military: 68, technology: 86, prestige: 82, traits: ['Minerales Críticos', 'Energía Hidroeléctrica', 'Frontera Ártica'], color: '#995252' },
  { id: '356', name: 'India', capital: 'Nueva Delhi', region: 'Asia Meridional', bloc: 'BRICS+', ideology: 'República Parlamentaria Federal', gdp: 4180, population: 1445.0, stability: 73, military: 87, technology: 81, prestige: 82, traits: ['Bono Demográfico', 'Potencia Software y Espacial', 'Océano Índico'], color: '#b57b3d' },
  { id: '392', name: 'Japón', capital: 'Tokio', region: 'Asia Oriental', bloc: 'No Alineados', ideology: 'Monarquía Constitucional', gdp: 4250, population: 123.5, stability: 85, military: 79, technology: 94, prestige: 87, traits: ['Robótica y Alta Tecnología', 'Flota Moderna', 'Ahorro Institucional'], color: '#9c5c6b' },
  { id: '410', name: 'Corea del Sur', capital: 'Seúl', region: 'Asia Oriental', bloc: 'No Alineados', ideology: 'República Presidencial', gdp: 1840, population: 51.6, stability: 80, military: 81, technology: 95, prestige: 83, traits: ['Semiconductores Avanzados', 'Astilleros Navales', 'Poder Cultural'], color: '#4b7a9e' },
  { id: '408', name: 'Corea del Norte', capital: 'Pionyang', region: 'Asia Oriental', bloc: 'No Alineados', ideology: 'Estado Unipartidista', gdp: 32, population: 26.2, stability: 62, military: 76, technology: 52, prestige: 34, traits: ['Disuasión Nuclear', 'Economía Militarizada', 'Aislamiento'], color: '#784848' },
  { id: '158', name: 'Taiwán', capital: 'Taipéi', region: 'Asia Oriental', bloc: 'No Alineados', ideology: 'República Democrática', gdp: 820, population: 23.4, stability: 81, military: 73, technology: 96, prestige: 75, traits: ['Fundición de Microchips', 'Escudo de Silicio', 'Comercio Marítimo'], color: '#458585' },
  { id: '036', name: 'Australia', capital: 'Canberra', region: 'Oceanía', bloc: 'No Alineados', ideology: 'Monarquía Parlamentaria Federal', gdp: 1810, population: 27.1, stability: 86, military: 74, technology: 86, prestige: 80, traits: ['Litio y Hierro', 'Alianza Indo-Pacífico', 'Estabilidad Institucional'], color: '#448279' },
  { id: '360', name: 'Indonesia', capital: 'Yakarta', region: 'Sudeste Asiático', bloc: 'ASEAN', ideology: 'República Presidencial', gdp: 1490, population: 281.0, stability: 74, military: 70, technology: 66, prestige: 73, traits: ['Níquel y Baterías', 'Archipiélago Estratégico', 'Líder ASEAN'], color: '#9c5a4f' },
  { id: '704', name: 'Vietnam', capital: 'Hanói', region: 'Sudeste Asiático', bloc: 'ASEAN', ideology: 'República Socialista', gdp: 490, population: 100.5, stability: 79, military: 68, technology: 67, prestige: 67, traits: ['Polo Electrónico', 'Crecimiento Acelerado', 'Mar de China Meridional'], color: '#8f5946' },
  { id: '682', name: 'Arabia Saudita', capital: 'Riad', region: 'Oriente Medio', bloc: 'Liga Árabe', ideology: 'Monarquía Absoluta', gdp: 1180, population: 37.0, stability: 75, military: 78, technology: 73, prestige: 78, traits: ['Líder Energético OPEP', 'Fondos Soberanos', 'Transformación Visión 2030'], color: '#3b7a57' },
  { id: '784', name: 'Emiratos Árabes Unidos', capital: 'Abu Dabi', region: 'Oriente Medio', bloc: 'BRICS+', ideology: 'Federación de Emiratos', gdp: 560, population: 10.2, stability: 86, military: 71, technology: 83, prestige: 79, traits: ['Hub Financiero y Logístico', 'Inversión en IA', 'Diplomacia Ágil'], color: '#7b8049' },
  { id: '364', name: 'Irán', capital: 'Teherán', region: 'Oriente Medio', bloc: 'BRICS+', ideology: 'República Islámica', gdp: 440, population: 89.5, stability: 56, military: 77, technology: 66, prestige: 59, traits: ['Estrecho de Ormuz', 'Reservas de Gas', 'Red Regional'], color: '#6b7852' },
  { id: '376', name: 'Israel', capital: 'Jerusalén', region: 'Oriente Medio', bloc: 'No Alineados', ideology: 'República Parlamentaria', gdp: 545, population: 9.9, stability: 62, military: 85, technology: 93, prestige: 68, traits: ['Ciberseguridad y Defensa', 'Ecosistema Tecnológico', 'Disuasión Regional'], color: '#496f9c' },
  { id: '818', name: 'Egipto', capital: 'El Cairo', region: 'África del Norte', bloc: 'BRICS+', ideology: 'República Presidencial', gdp: 410, population: 114.0, stability: 63, military: 76, technology: 60, prestige: 71, traits: ['Canal de Suez', 'Peso Demográfico Árabe', 'Patrimonio Milenario'], color: '#a1814a' },
  { id: '504', name: 'Marruecos', capital: 'Rabat', region: 'África del Norte', bloc: 'Liga Árabe', ideology: 'Monarquía Constitucional', gdp: 160, population: 38.0, stability: 73, military: 64, technology: 61, prestige: 66, traits: ['Fosfatos Globales', 'Industria Automotriz', 'Estrecho de Gibraltar'], color: '#995347' },
  { id: '012', name: 'Argelia', capital: 'Argel', region: 'África del Norte', bloc: 'Liga Árabe', ideology: 'República Semipresidencial', gdp: 265, population: 46.2, stability: 66, military: 68, technology: 56, prestige: 62, traits: ['Gas Natural hacia Europa', 'Extensión Sahariana', 'Autonomía Energética'], color: '#467d5e' },
  { id: '710', name: 'Sudáfrica', capital: 'Pretoria', region: 'África Subsahariana', bloc: 'BRICS+', ideology: 'República Parlamentaria', gdp: 415, population: 61.5, stability: 62, military: 64, technology: 67, prestige: 71, traits: ['Platino y Oro', 'Ruta del Cabo', 'Diplomacia Africana'], color: '#4f825b' },
  { id: '566', name: 'Nigeria', capital: 'Abuya', region: 'África Subsahariana', bloc: 'Unión Africana', ideology: 'República Federal', gdp: 430, population: 229.0, stability: 56, military: 64, technology: 56, prestige: 66, traits: ['Gigante Demográfico', 'Petróleo y Fintech', 'Liderazgo en África Occidental'], color: '#397856' },
  { id: '231', name: 'Etiopía', capital: 'Adís Abeba', region: 'África Subsahariana', bloc: 'BRICS+', ideology: 'República Parlamentaria Federal', gdp: 185, population: 129.0, stability: 54, military: 63, technology: 51, prestige: 63, traits: ['Sede de la Unión Africana', 'Energía Hidroeléctrica', 'Cuerno de África'], color: '#787d43' },
  { id: '586', name: 'Pakistán', capital: 'Islamabad', region: 'Asia Meridional', bloc: 'No Alineados', ideology: 'República Federal Islámica', gdp: 385, population: 245.0, stability: 54, military: 78, technology: 59, prestige: 60, traits: ['Potencia Nuclear', 'Corredor Económico', 'Posición Estratégica'], color: '#447857' },
  { id: '398', name: 'Kazajistán', capital: 'Astaná', region: 'Asia Central', bloc: 'No Alineados', ideology: 'República Presidencial', gdp: 295, population: 20.1, stability: 73, military: 61, technology: 64, prestige: 64, traits: ['Uranio y Petróleo', 'Corredor Transcaspio', 'Equilibrio Euroasiático'], color: '#488294' },
  { id: '752', name: 'Suecia', capital: 'Estocolmo', region: 'Europa Occidental', bloc: 'OTAN / UE', ideology: 'Monarquía Parlamentaria', gdp: 635, population: 10.6, stability: 86, military: 70, technology: 92, prestige: 82, traits: ['Industria Aeronáutica', 'Innovación Verde', 'Control del Báltico'], color: '#3f76a3' },
  { id: '578', name: 'Noruega', capital: 'Oslo', region: 'Europa Occidental', bloc: 'OTAN', ideology: 'Monarquía Parlamentaria', gdp: 515, population: 5.6, stability: 90, military: 65, technology: 89, prestige: 81, traits: ['Fondo Soberano Gigante', 'Gas y Energía Limpia', 'Ártico Europeo'], color: '#8f4d57' },
  { id: '528', name: 'Países Bajos', capital: 'Ámsterdam', region: 'Europa Occidental', bloc: 'OTAN / UE', ideology: 'Monarquía Parlamentaria', gdp: 1180, population: 18.0, stability: 83, military: 67, technology: 93, prestige: 81, traits: ['Litografía de Chips', 'Puerto de Róterdam', 'Agroindustria Avanzada'], color: '#b0723c' },
  { id: '756', name: 'Suiza', capital: 'Berna', region: 'Europa Occidental', bloc: 'No Alineados', ideology: 'Confederación Democrática', gdp: 930, population: 8.9, stability: 92, military: 62, technology: 93, prestige: 84, traits: ['Banca y Neutralidad', 'Farmacéutica', 'Mediación Diplomática'], color: '#994848' },
  { id: '300', name: 'Grecia', capital: 'Atenas', region: 'Europa Occidental', bloc: 'OTAN / UE', ideology: 'República Parlamentaria', gdp: 255, population: 10.3, stability: 73, military: 67, technology: 71, prestige: 70, traits: ['Flota Mercante Global', 'Mar Egeo', 'Turismo y Energía'], color: '#497ca8' },
];

/** Complete Spanish catalog of remaining ISO numeric territories in world-atlas 110m */
const OTHER_TERRITORIES: Array<
  [string, string, string, GeopoliticalRegion, DiplomaticBloc, number, number]
> = [
  ['004', 'Afganistán', 'Kabul', 'Asia Meridional', 'No Alineados', 17, 42.2],
  ['008', 'Albania', 'Tirana', 'Europa Oriental', 'OTAN', 24, 2.8],
  ['024', 'Angola', 'Luanda', 'África Subsahariana', 'Unión Africana', 110, 36.7],
  ['031', 'Azerbaiyán', 'Bakú', 'Asia Central', 'No Alineados', 78, 10.2],
  ['040', 'Austria', 'Viena', 'Europa Occidental', 'OTAN / UE', 540, 9.1],
  ['044', 'Bahamas', 'Nasáu', 'América Latina', 'CELAC', 15, 0.4],
  ['050', 'Bangladés', 'Daca', 'Asia Meridional', 'No Alineados', 460, 173.0],
  ['051', 'Armenia', 'Ereván', 'Asia Central', 'No Alineados', 26, 2.9],
  ['056', 'Bélgica', 'Bruselas', 'Europa Occidental', 'OTAN / UE', 660, 11.8],
  ['064', 'Bután', 'Timbu', 'Asia Meridional', 'No Alineados', 3.4, 0.8],
  ['068', 'Bolivia', 'Sucre', 'América Latina', 'CELAC', 48, 12.4],
  ['070', 'Bosnia y Herzegovina', 'Sarajevo', 'Europa Oriental', 'No Alineados', 29, 3.2],
  ['072', 'Botsuana', 'Gaborone', 'África Subsahariana', 'Unión Africana', 21, 2.7],
  ['084', 'Belice', 'Belmopán', 'América Latina', 'CELAC', 3.4, 0.4],
  ['090', 'Islas Salomón', 'Honiara', 'Oceanía', 'No Alineados', 1.8, 0.7],
  ['096', 'Brunéi', 'Bandar Seri Begawan', 'Sudeste Asiático', 'ASEAN', 16, 0.5],
  ['100', 'Bulgaria', 'Sofía', 'Europa Oriental', 'OTAN / UE', 108, 6.4],
  ['104', 'Birmania', 'Naipyidó', 'Sudeste Asiático', 'ASEAN', 65, 54.6],
  ['108', 'Burundi', 'Gitega', 'África Subsahariana', 'Unión Africana', 4.2, 13.4],
  ['112', 'Bielorrusia', 'Minsk', 'Europa Oriental', 'No Alineados', 74, 9.2],
  ['116', 'Camboya', 'Nom Pen', 'Sudeste Asiático', 'ASEAN', 46, 17.0],
  ['120', 'Camerún', 'Yaundé', 'África Subsahariana', 'Unión Africana', 52, 28.8],
  ['140', 'República Centroafricana', 'Bangui', 'África Subsahariana', 'Unión Africana', 2.8, 5.7],
  ['144', 'Sri Lanka', 'Colombo', 'Asia Meridional', 'No Alineados', 86, 22.0],
  ['148', 'Chad', 'Yamena', 'África Subsahariana', 'Unión Africana', 14, 18.5],
  ['178', 'República del Congo', 'Brazzaville', 'África Subsahariana', 'Unión Africana', 15, 6.1],
  ['180', 'R. D. del Congo', 'Kinsasa', 'África Subsahariana', 'Unión Africana', 74, 104.0],
  ['188', 'Costa Rica', 'San José', 'América Latina', 'CELAC', 94, 5.2],
  ['191', 'Croacia', 'Zagreb', 'Europa Oriental', 'OTAN / UE', 89, 3.9],
  ['192', 'Cuba', 'La Habana', 'América Latina', 'CELAC', 98, 11.0],
  ['196', 'Chipre', 'Nicosia', 'Europa Occidental', 'OTAN / UE', 35, 1.3],
  ['203', 'República Checa', 'Praga', 'Europa Oriental', 'OTAN / UE', 350, 10.9],
  ['204', 'Benín', 'Porto Novo', 'África Subsahariana', 'Unión Africana', 21, 13.8],
  ['208', 'Dinamarca', 'Copenhague', 'Europa Occidental', 'OTAN / UE', 420, 6.0],
  ['214', 'República Dominicana', 'Santo Domingo', 'América Latina', 'CELAC', 128, 11.4],
  ['218', 'Ecuador', 'Quito', 'América Latina', 'CELAC', 124, 18.2],
  ['222', 'El Salvador', 'San Salvador', 'América Latina', 'CELAC', 36, 6.4],
  ['226', 'Guinea Ecuatorial', 'Malabo', 'África Subsahariana', 'Unión Africana', 13, 1.7],
  ['232', 'Eritrea', 'Asmara', 'África Subsahariana', 'Unión Africana', 2.8, 3.7],
  ['233', 'Estonia', 'Tallin', 'Europa Oriental', 'OTAN / UE', 44, 1.4],
  ['238', 'Islas Malvinas', 'Stanley', 'América Latina', 'No Alineados', 0.4, 0.004],
  ['242', 'Fiyi', 'Suva', 'Oceanía', 'No Alineados', 5.8, 0.9],
  ['246', 'Finlandia', 'Helsinki', 'Europa Occidental', 'OTAN / UE', 310, 5.6],
  ['260', 'Tierras Australes', 'Port-aux-Français', 'Oceanía', 'OTAN / UE', 0.2, 0.001],
  ['262', 'Yibuti', 'Yibuti', 'África Subsahariana', 'Liga Árabe', 4.4, 1.1],
  ['266', 'Gabón', 'Libreville', 'África Subsahariana', 'Unión Africana', 22, 2.4],
  ['268', 'Georgia', 'Tiflis', 'Asia Central', 'No Alineados', 34, 3.7],
  ['270', 'Gambia', 'Banjul', 'África Subsahariana', 'Unión Africana', 2.5, 2.8],
  ['275', 'Palestina', 'Ramala', 'Oriente Medio', 'Liga Árabe', 18, 5.4],
  ['288', 'Ghana', 'Acra', 'África Subsahariana', 'Unión Africana', 78, 34.1],
  ['304', 'Groenlandia', 'Nuuk', 'América del Norte', 'OTAN', 3.5, 0.06],
  ['320', 'Guatemala', 'Ciudad de Guatemala', 'América Latina', 'CELAC', 112, 18.1],
  ['324', 'Guinea', 'Conakri', 'África Subsahariana', 'Unión Africana', 24, 14.2],
  ['328', 'Guyana', 'Georgetown', 'América Latina', 'CELAC', 26, 0.8],
  ['332', 'Haití', 'Puerto Príncipe', 'América Latina', 'CELAC', 21, 11.7],
  ['340', 'Honduras', 'Tegucigalpa', 'América Latina', 'CELAC', 36, 10.6],
  ['348', 'Hungría', 'Budapest', 'Europa Oriental', 'OTAN / UE', 225, 9.6],
  ['352', 'Islandia', 'Reikiavik', 'Europa Occidental', 'OTAN', 33, 0.4],
  ['368', 'Irak', 'Bagdad', 'Oriente Medio', 'Liga Árabe', 270, 45.5],
  ['372', 'Irlanda', 'Dublín', 'Europa Occidental', 'OTAN / UE', 575, 5.3],
  ['384', 'Costa de Marfil', 'Yamusukro', 'África Subsahariana', 'Unión Africana', 86, 29.0],
  ['388', 'Jamaica', 'Kingston', 'América Latina', 'CELAC', 20, 2.8],
  ['400', 'Jordania', 'Amán', 'Oriente Medio', 'Liga Árabe', 53, 11.4],
  ['404', 'Kenia', 'Nairobi', 'África Subsahariana', 'Unión Africana', 118, 55.4],
  ['414', 'Kuwait', 'Ciudad de Kuwait', 'Oriente Medio', 'Liga Árabe', 165, 4.4],
  ['417', 'Kirguistán', 'Biskek', 'Asia Central', 'No Alineados', 15, 7.1],
  ['418', 'Laos', 'Vientián', 'Sudeste Asiático', 'ASEAN', 16, 7.7],
  ['422', 'Líbano', 'Beirut', 'Oriente Medio', 'Liga Árabe', 22, 5.4],
  ['426', 'Lesoto', 'Maseru', 'África Subsahariana', 'Unión Africana', 2.4, 2.3],
  ['428', 'Letonia', 'Riga', 'Europa Oriental', 'OTAN / UE', 46, 1.9],
  ['430', 'Liberia', 'Monrovia', 'África Subsahariana', 'Unión Africana', 4.6, 5.4],
  ['434', 'Libia', 'Trípoli', 'África del Norte', 'Liga Árabe', 48, 6.9],
  ['440', 'Lituania', 'Vilna', 'Europa Oriental', 'OTAN / UE', 84, 2.9],
  ['442', 'Luxemburgo', 'Luxemburgo', 'Europa Occidental', 'OTAN / UE', 91, 0.7],
  ['450', 'Madagascar', 'Antananarivo', 'África Subsahariana', 'Unión Africana', 17, 30.3],
  ['454', 'Malaui', 'Lilongüe', 'África Subsahariana', 'Unión Africana', 14, 21.0],
  ['458', 'Malasia', 'Kuala Lumpur', 'Sudeste Asiático', 'ASEAN', 445, 34.4],
  ['466', 'Malí', 'Bamako', 'África Subsahariana', 'Unión Africana', 22, 23.3],
  ['478', 'Mauritania', 'Nuakchot', 'África del Norte', 'Liga Árabe', 11, 4.9],
  ['496', 'Mongolia', 'Ulán Bator', 'Asia Oriental', 'No Alineados', 22, 3.5],
  ['498', 'Moldavia', 'Chisináu', 'Europa Oriental', 'No Alineados', 18, 2.5],
  ['499', 'Montenegro', 'Podgorica', 'Europa Oriental', 'OTAN', 8.0, 0.6],
  ['508', 'Mozambique', 'Maputo', 'África Subsahariana', 'Unión Africana', 22, 33.9],
  ['512', 'Omán', 'Mascate', 'Oriente Medio', 'Liga Árabe', 112, 4.7],
  ['516', 'Namibia', 'Windhoek', 'África Subsahariana', 'Unión Africana', 13, 2.6],
  ['524', 'Nepal', 'Katmandú', 'Asia Meridional', 'No Alineados', 44, 30.9],
  ['540', 'Nueva Caledonia', 'Numea', 'Oceanía', 'OTAN / UE', 10, 0.3],
  ['548', 'Vanuatu', 'Port Vila', 'Oceanía', 'No Alineados', 1.2, 0.3],
  ['554', 'Nueva Zelanda', 'Wellington', 'Oceanía', 'No Alineados', 260, 5.3],
  ['558', 'Nicaragua', 'Managua', 'América Latina', 'CELAC', 19, 7.1],
  ['562', 'Níger', 'Niamey', 'África Subsahariana', 'Unión Africana', 18, 27.2],
  ['591', 'Panamá', 'Ciudad de Panamá', 'América Latina', 'CELAC', 88, 4.5],
  ['598', 'Papúa Nueva Guinea', 'Port Moresby', 'Oceanía', 'No Alineados', 32, 10.3],
  ['600', 'Paraguay', 'Asunción', 'América Latina', 'CELAC', 46, 6.9],
  ['608', 'Filipinas', 'Manila', 'Sudeste Asiático', 'ASEAN', 475, 117.0],
  ['624', 'Guinea-Bisáu', 'Bisáu', 'África Subsahariana', 'Unión Africana', 2.2, 2.2],
  ['626', 'Timor Oriental', 'Dili', 'Sudeste Asiático', 'ASEAN', 2.4, 1.4],
  ['630', 'Puerto Rico', 'San Juan', 'América Latina', 'OTAN', 118, 3.2],
  ['634', 'Catar', 'Doha', 'Oriente Medio', 'Liga Árabe', 235, 2.7],
  ['642', 'Rumanía', 'Bucarest', 'Europa Oriental', 'OTAN / UE', 380, 19.0],
  ['646', 'Ruanda', 'Kigali', 'África Subsahariana', 'Unión Africana', 15, 14.1],
  ['686', 'Senegal', 'Dakar', 'África Subsahariana', 'Unión Africana', 34, 18.0],
  ['688', 'Serbia', 'Belgrado', 'Europa Oriental', 'No Alineados', 84, 6.6],
  ['694', 'Sierra Leona', 'Freetown', 'África Subsahariana', 'Unión Africana', 4.5, 8.8],
  ['703', 'Eslovaquia', 'Bratislava', 'Europa Oriental', 'OTAN / UE', 142, 5.4],
  ['705', 'Eslovenia', 'Liubliana', 'Europa Oriental', 'OTAN / UE', 73, 2.1],
  ['706', 'Somalia', 'Mogadiscio', 'África Subsahariana', 'Liga Árabe', 12, 18.2],
  ['716', 'Zimbabue', 'Harare', 'África Subsahariana', 'Unión Africana', 35, 16.7],
  ['728', 'Sudán del Sur', 'Yuba', 'África Subsahariana', 'Unión Africana', 7.5, 11.1],
  ['729', 'Sudán', 'Jartum', 'África del Norte', 'Liga Árabe', 32, 48.1],
  ['732', 'Sahara Occidental', 'El Aaiún', 'África del Norte', 'Unión Africana', 1.2, 0.6],
  ['740', 'Surinam', 'Paramaribo', 'América Latina', 'CELAC', 4.2, 0.6],
  ['748', 'Esuatini', 'Mbabane', 'África Subsahariana', 'Unión Africana', 5.0, 1.2],
  ['760', 'Siria', 'Damasco', 'Oriente Medio', 'Liga Árabe', 21, 23.2],
  ['762', 'Tayikistán', 'Dusambé', 'Asia Central', 'No Alineados', 13, 10.1],
  ['764', 'Tailandia', 'Bangkok', 'Sudeste Asiático', 'ASEAN', 545, 71.8],
  ['768', 'Togo', 'Lomé', 'África Subsahariana', 'Unión Africana', 9.5, 9.1],
  ['780', 'Trinidad y Tobago', 'Puerto España', 'América Latina', 'CELAC', 29, 1.5],
  ['788', 'Túnez', 'Túnez', 'África del Norte', 'Liga Árabe', 52, 12.5],
  ['795', 'Turkmenistán', 'Asjabad', 'Asia Central', 'No Alineados', 64, 6.5],
  ['800', 'Uganda', 'Kampala', 'África Subsahariana', 'Unión Africana', 54, 48.6],
  ['807', 'Macedonia del Norte', 'Skopie', 'Europa Oriental', 'OTAN', 16, 1.8],
  ['834', 'Tanzania', 'Dodoma', 'África Subsahariana', 'Unión Africana', 84, 67.4],
  ['854', 'Burkina Faso', 'Uagadugú', 'África Subsahariana', 'Unión Africana', 21, 23.2],
  ['858', 'Uruguay', 'Montevideo', 'América Latina', 'CELAC', 82, 3.4],
  ['860', 'Uzbekistán', 'Taskent', 'Asia Central', 'No Alineados', 105, 36.4],
  ['887', 'Yemen', 'Saná', 'Oriente Medio', 'Liga Árabe', 21, 34.5],
  ['894', 'Zambia', 'Lusaka', 'África Subsahariana', 'Unión Africana', 30, 20.6],
  ['901', 'Chipre del Norte', 'Nicosia Norte', 'Oriente Medio', 'No Alineados', 4.5, 0.4],
  ['902', 'Somalilandia', 'Hargeisa', 'África Subsahariana', 'No Alineados', 3.6, 5.7],
  ['903', 'Kosovo', 'Pristina', 'Europa Oriental', 'No Alineados', 11, 1.6],
  ['904', 'Territorio del Índico', 'Flying Fish Cove', 'Oceanía', 'No Alineados', 0.2, 0.002],
  ['905', 'Glaciar de Siachen', 'Siachen', 'Asia Meridional', 'No Alineados', 0.1, 0.001],
  // Additional Natural Earth 50m islands, archipelagos and microstates
  ['016', 'Samoa Americana', 'Pago Pago', 'Oceanía', 'No Alineados', 0.9, 0.05],
  ['020', 'Andorra', 'Andorra la Vieja', 'Europa Occidental', 'No Alineados', 3.9, 0.08],
  ['028', 'Antigua y Barbuda', 'Saint John', 'América Latina', 'CELAC', 2.2, 0.1],
  ['048', 'Baréin', 'Manama', 'Oriente Medio', 'Liga Árabe', 47, 1.6],
  ['052', 'Barbados', 'Bridgetown', 'América Latina', 'CELAC', 6.8, 0.3],
  ['060', 'Bermudas', 'Hamilton', 'América del Norte', 'OTAN', 8.2, 0.06],
  ['086', 'Terr. Británico del Índico', 'Diego García', 'Asia Meridional', 'OTAN', 0.5, 0.004],
  ['092', 'Islas Vírgenes Británicas', 'Road Town', 'América Latina', 'No Alineados', 1.5, 0.03],
  ['132', 'Cabo Verde', 'Praia', 'África Subsahariana', 'Unión Africana', 2.7, 0.6],
  ['136', 'Islas Caimán', 'George Town', 'América Latina', 'No Alineados', 7.1, 0.07],
  ['174', 'Comoras', 'Moroni', 'África Subsahariana', 'Unión Africana', 1.5, 0.9],
  ['184', 'Islas Cook', 'Avarua', 'Oceanía', 'No Alineados', 0.4, 0.02],
  ['212', 'Dominica', 'Roseau', 'América Latina', 'CELAC', 0.7, 0.07],
  ['234', 'Islas Feroe', 'Tórshavn', 'Europa Occidental', 'OTAN', 3.9, 0.05],
  ['239', 'Georgias del Sur', 'King Edward Point', 'América Latina', 'No Alineados', 0.1, 0.001],
  ['248', 'Islas Åland', 'Mariehamn', 'Europa Occidental', 'OTAN / UE', 1.6, 0.03],
  ['258', 'Polinesia Francesa', 'Papeete', 'Oceanía', 'OTAN / UE', 6.4, 0.3],
  ['296', 'Kiribati', 'Tarawa', 'Oceanía', 'No Alineados', 0.3, 0.13],
  ['308', 'Granada', 'Saint George', 'América Latina', 'CELAC', 1.4, 0.12],
  ['316', 'Guam', 'Agaña', 'Oceanía', 'OTAN', 6.9, 0.17],
  ['334', 'Islas Heard y McDonald', 'Atlas Cove', 'Oceanía', 'No Alineados', 0.1, 0.001],
  ['336', 'Ciudad del Vaticano', 'Ciudad del Vaticano', 'Europa Occidental', 'No Alineados', 0.4, 0.001],
  ['344', 'Hong Kong', 'Victoria', 'Asia Oriental', 'No Alineados', 415, 7.5],
  ['438', 'Liechtenstein', 'Vaduz', 'Europa Occidental', 'No Alineados', 7.9, 0.04],
  ['446', 'Macao', 'Macao', 'Asia Oriental', 'No Alineados', 52, 0.7],
  ['462', 'Maldivas', 'Malé', 'Asia Meridional', 'No Alineados', 7.3, 0.52],
  ['470', 'Malta', 'La Valeta', 'Europa Occidental', 'OTAN / UE', 23, 0.55],
  ['480', 'Mauricio', 'Port Louis', 'África Subsahariana', 'Unión Africana', 16.5, 1.3],
  ['492', 'Mónaco', 'Mónaco', 'Europa Occidental', 'No Alineados', 9.2, 0.04],
  ['500', 'Montserrat', 'Brades', 'América Latina', 'No Alineados', 0.1, 0.005],
  ['520', 'Nauru', 'Yaren', 'Oceanía', 'No Alineados', 0.2, 0.01],
  ['531', 'Curazao', 'Willemstad', 'América Latina', 'OTAN / UE', 3.4, 0.15],
  ['533', 'Aruba', 'Oranjestad', 'América Latina', 'OTAN / UE', 4.1, 0.11],
  ['534', 'Sint Maarten', 'Philipsburg', 'América Latina', 'OTAN / UE', 1.7, 0.04],
  ['570', 'Niue', 'Alofi', 'Oceanía', 'No Alineados', 0.1, 0.002],
  ['574', 'Isla Norfolk', 'Kingston', 'Oceanía', 'No Alineados', 0.1, 0.002],
  ['580', 'Islas Marianas del Norte', 'Saipán', 'Oceanía', 'OTAN', 1.2, 0.05],
  ['583', 'Micronesia', 'Palikir', 'Oceanía', 'No Alineados', 0.5, 0.11],
  ['584', 'Islas Marshall', 'Majuro', 'Oceanía', 'No Alineados', 0.3, 0.04],
  ['585', 'Palaos', 'Ngerulmud', 'Oceanía', 'No Alineados', 0.3, 0.02],
  ['612', 'Islas Pitcairn', 'Adamstown', 'Oceanía', 'No Alineados', 0.05, 0.001],
  ['652', 'San Bartolomé', 'Gustavia', 'América Latina', 'OTAN / UE', 0.6, 0.01],
  ['654', 'Santa Elena', 'Jamestown', 'África Subsahariana', 'No Alineados', 0.1, 0.006],
  ['659', 'San Cristóbal y Nieves', 'Basseterre', 'América Latina', 'CELAC', 1.1, 0.05],
  ['660', 'Anguila', 'El Valle', 'América Latina', 'No Alineados', 0.4, 0.016],
  ['662', 'Santa Lucía', 'Castries', 'América Latina', 'CELAC', 2.6, 0.18],
  ['663', 'San Martín', 'Marigot', 'América Latina', 'OTAN / UE', 0.8, 0.03],
  ['666', 'San Pedro y Miquelón', 'San Pedro', 'América del Norte', 'OTAN / UE', 0.3, 0.006],
  ['670', 'San Vicente y las Granadinas', 'Kingstown', 'América Latina', 'CELAC', 1.1, 0.1],
  ['674', 'San Marino', 'San Marino', 'Europa Occidental', 'No Alineados', 2.0, 0.03],
  ['678', 'Santo Tomé y Príncipe', 'Santo Tomé', 'África Subsahariana', 'Unión Africana', 0.7, 0.23],
  ['690', 'Seychelles', 'Victoria', 'África Subsahariana', 'Unión Africana', 2.3, 0.12],
  ['702', 'Singapur', 'Singapur', 'Sudeste Asiático', 'ASEAN', 525, 6.0],
  ['776', 'Tonga', 'Nukualofa', 'Oceanía', 'No Alineados', 0.6, 0.1],
  ['796', 'Islas Turcas y Caicos', 'Cockburn Town', 'América Latina', 'No Alineados', 1.5, 0.05],
  ['831', 'Guernsey', 'Saint Peter Port', 'Europa Occidental', 'No Alineados', 4.2, 0.06],
  ['832', 'Jersey', 'Saint Helier', 'Europa Occidental', 'No Alineados', 6.8, 0.1],
  ['833', 'Isla de Man', 'Douglas', 'Europa Occidental', 'No Alineados', 7.4, 0.08],
  ['850', 'Islas Vírgenes EE. UU.', 'Charlotte Amalie', 'América Latina', 'OTAN', 4.7, 0.1],
  ['876', 'Wallis y Futuna', 'Mata-Utu', 'Oceanía', 'OTAN / UE', 0.2, 0.01],
  ['882', 'Samoa', 'Apia', 'Oceanía', 'No Alineados', 1.1, 0.22],
];

export function normalizeGeoId(rawId: string | number | undefined, rawName?: string): string {
  if (rawId !== undefined && rawId !== null && String(rawId).trim() !== '') {
    return String(rawId).padStart(3, '0');
  }
  const lower = (rawName || '').toLowerCase();
  if (lower.includes('cyprus')) return '901';
  if (lower.includes('somaliland')) return '902';
  if (lower.includes('kosovo')) return '903';
  if (lower.includes('indian ocean')) return '904';
  if (lower.includes('siachen')) return '905';
  return '999';
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function buildInitialNations(scenario: ScenarioDefinition): Record<string, Nation> {
  const nations: Record<string, Nation> = {};
  const inflOff = scenario.initialModifiers.inflationOffset ?? 0;
  const stabOff = scenario.initialModifiers.stabilityOffset ?? 0;
  const techOff = scenario.initialModifiers.techOffset ?? 0;

  for (const seed of DETAILED_NATIONS) {
    const palette = REGION_PALETTE[seed.region];
    const color = seed.color ?? palette[deterministicHash(seed.id) % palette.length];
    nations[seed.id] = {
      id: seed.id,
      name: seed.name,
      territoryName: seed.name,
      controllerId: seed.id,
      capital: seed.capital,
      continentId: getNationContinentId(seed.id),
      region: seed.region,
      bloc: seed.bloc,
      ideology: seed.ideology,
      color,
      gdp: seed.gdp,
      gdpGrowth: Number((1.8 + (deterministicHash(seed.id + 'g') % 26) / 10).toFixed(1)),
      treasury: Math.round(seed.gdp * 0.14),
      debtRatio: 45 + (deterministicHash(seed.id + 'd') % 55),
      inflation: Number((2.4 + (deterministicHash(seed.id + 'i') % 32) / 10 + inflOff).toFixed(1)),
      population: seed.population,
      stability: Math.max(25, Math.min(96, seed.stability + stabOff)),
      military: seed.military,
      technology: Math.min(99, seed.technology + techOff),
      prestige: seed.prestige,
      traits: seed.traits,
    };
  }

  for (const [id, name, capital, region, bloc, gdp, population] of OTHER_TERRITORIES) {
    if (nations[id]) continue;
    const h = deterministicHash(id);
    const palette = REGION_PALETTE[region];
    const gdpPerCap = population > 0 ? (gdp * 1000) / population : 10000;
    const techBase = Math.max(32, Math.min(88, Math.round(35 + Math.log10(Math.max(500, gdpPerCap)) * 12)));
    const milBase = Math.max(22, Math.min(72, Math.round(22 + Math.log10(Math.max(5, gdp)) * 14)));
    const stabBase = Math.max(38, Math.min(88, 52 + (h % 34)));
    const prestigeBase = Math.max(30, Math.min(76, Math.round(30 + Math.log10(Math.max(4, gdp)) * 13)));

    nations[id] = {
      id,
      name,
      territoryName: name,
      controllerId: id,
      capital,
      continentId: getNationContinentId(id),
      region,
      bloc,
      ideology: bloc === 'OTAN / UE' ? 'República Parlamentaria' : 'República Constitucional',
      color: palette[h % palette.length],
      gdp,
      gdpGrowth: Number((1.6 + (h % 32) / 10).toFixed(1)),
      treasury: Math.max(2, Math.round(gdp * 0.12)),
      debtRatio: 38 + (h % 48),
      inflation: Number((2.8 + (h % 40) / 10 + inflOff).toFixed(1)),
      population,
      stability: Math.max(25, Math.min(95, stabBase + stabOff)),
      military: milBase,
      technology: Math.min(96, techBase + techOff),
      prestige: prestigeBase,
      traits: ['Economía Regional', 'Comercio Exterior'],
    };
  }

  return nations;
}

export function createInitialLeader(
  scenario: ScenarioDefinition,
  partyId = INCUMBENT_RULING_PARTY_ID
): LeaderProfile {
  const politics = createInitialPoliticalState(scenario.startDate, partyId, 'gobierno', scenario);
  const rulingParty =
    politics.parties.find((p) => p.id === politics.rulingPartyId) ?? politics.parties[0];
  return buildLeaderFromParty(rulingParty, scenario, 'gobierno');
}

export function createInitialGameState(
  scenarioId = 'multipolar-2026',
  _playerNationId = LOCKED_PLAYABLE_NATION_ID,
  phase: GameState['phase'] = 'title',
  selectedPartyId = INCUMBENT_RULING_PARTY_ID,
  playerRole: PlayerPoliticalRole = 'gobierno',
  campaignSeed?: number
): GameState {
  const scenario = SCENARIOS.find((s) => s.id === scenarioId) ?? SCENARIOS[0];
  const nations = buildInitialNations(scenario);
  const safePlayerId = LOCKED_PLAYABLE_NATION_ID;
  const politics = createInitialPoliticalState(
    scenario.startDate,
    selectedPartyId,
    playerRole,
    scenario
  );
  const rulingParty =
    politics.parties.find((p) => p.id === politics.rulingPartyId) ?? politics.parties[0];
  const leader = buildLeaderFromParty(rulingParty, scenario, politics.playerRole);
  const civic = withForeignLeaders(createCivicState(politics, nations[safePlayerId], campaignSeed), scenario.startDate, nations);
  const ideology = civic.ideology.history[0];
  if (ideology) ideology.date = scenario.startDate;
  const openingNews = createOpeningNewsEvents(scenario.startDate, civic, nations);

  return {
    phase,
    scenarioId: scenario.id,
    currentDate: scenario.startDate,
    minutesOfDay: START_MINUTES_OF_DAY,
    dayCount: 1,
    playerNationId: safePlayerId,
    leader,
    politics,
    civic,
    nations,
    regionControllers: {},
    agenda: [],
    dueEventsToday: [],
    stoppedEarlyForEvent: false,
    newsFeed: openingNews,
    unreadNewsCount: 0,
  };
}
