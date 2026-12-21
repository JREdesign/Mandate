export const PROPERTY_CATEGORIES = {
  inmuebles: { label: 'Inmuebles', slots: 10, depreciation: 0 },
  automoviles: { label: 'Automóviles', slots: 7, depreciation: .10 },
  embarcaciones: { label: 'Embarcaciones', slots: 4, depreciation: .07 },
  aeronaves: { label: 'Aeronaves', slots: 3, depreciation: .05 },
} as const;

export type PropertyCategory = keyof typeof PROPERTY_CATEGORIES;
export const PROPERTY_CATEGORY_IDS = Object.keys(PROPERTY_CATEGORIES) as PropertyCategory[];
export const PROPERTY_QUALITIES = ['Estándar', 'Superior', 'Lujo'] as const;
export type PropertyQuality = 0 | 1 | 2;

type Range = readonly [number, number];
interface PropertyType {
  name: string;
  category: PropertyCategory;
  price: Range;
  quality: readonly PropertyQuality[];
  area?: Range;
  age: Range;
}

/** Fictional opening prices, in whole USD, for the current Spanish scenario. */
export const PROPERTY_TYPES = {
  apartamento: { name: 'Apartamento', category: 'inmuebles', price: [90_000, 350_000], quality: [0, 1], area: [42, 110], age: [2, 55] },
  atico: { name: 'Ático', category: 'inmuebles', price: [250_000, 1_200_000], quality: [1, 2], area: [70, 235], age: [1, 35] },
  casa: { name: 'Casa', category: 'inmuebles', price: [120_000, 500_000], quality: [0, 1], area: [80, 260], age: [3, 70] },
  chale: { name: 'Chalé', category: 'inmuebles', price: [300_000, 1_500_000], quality: [1, 2], area: [140, 430], age: [1, 35] },
  mansion: { name: 'Mansión', category: 'inmuebles', price: [1_500_000, 12_000_000], quality: [2], area: [390, 1_500], age: [2, 65] },
  coche: { name: 'Automóvil convencional', category: 'automoviles', price: [15_000, 45_000], quality: [0, 1], age: [0, 10] },
  berlina: { name: 'Berlina de lujo', category: 'automoviles', price: [55_000, 180_000], quality: [1, 2], age: [0, 9] },
  deportivo: { name: 'Automóvil deportivo', category: 'automoviles', price: [90_000, 350_000], quality: [1, 2], age: [0, 8] },
  superdeportivo: { name: 'Superdeportivo', category: 'automoviles', price: [300_000, 2_500_000], quality: [2], age: [0, 8] },
  recreo: { name: 'Embarcación de recreo', category: 'embarcaciones', price: [25_000, 200_000], quality: [0, 1], age: [0, 14] },
  yate: { name: 'Yate', category: 'embarcaciones', price: [300_000, 3_000_000], quality: [1, 2], age: [0, 17] },
  granYate: { name: 'Gran yate', category: 'embarcaciones', price: [3_000_000, 30_000_000], quality: [2], age: [0, 20] },
  helicoptero: { name: 'Helicóptero privado', category: 'aeronaves', price: [500_000, 5_000_000], quality: [0, 1, 2], age: [0, 16] },
  avionLigero: { name: 'Avión privado ligero', category: 'aeronaves', price: [2_000_000, 10_000_000], quality: [0, 1], age: [0, 16] },
  avionLujo: { name: 'Avión privado de lujo', category: 'aeronaves', price: [10_000_000, 60_000_000], quality: [2], age: [0, 19] },
} satisfies Record<string, PropertyType>;

export type PropertyTypeId = keyof typeof PROPERTY_TYPES;
export const PROPERTY_TYPE_IDS = Object.keys(PROPERTY_TYPES) as PropertyTypeId[];
export const propertyType = (id: PropertyTypeId): PropertyType => PROPERTY_TYPES[id];
export const MARKET_REPLACEMENTS = 6;
export const IMMEDIATE_SALE_SHARE = .90;
export const MOBILE_RESIDUAL_SHARE = .20;
