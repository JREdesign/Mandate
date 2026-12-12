import { legalEnding } from './data/legalForms';

export const MAX_ATTEMPTS = 24;
export type NameStats = { invalid: number; collisions: number; exhausted: number };

export function nameKey(value: string) {
  return value.trim().replace(legalEnding, '').normalize('NFKD').toLowerCase()
    .replace(/[\p{M}\p{P}\p{Z}\s]/gu, '');
}

export function nameRegistry(names: Iterable<string> = []) {
  const registry = new Set<string>();
  for (const name of names) registry.add(nameKey(name));
  return registry;
}

const excluded = nameRegistry([
  'Pedro Sánchez', 'Pedro Sánchez Pérez-Castejón', 'Mariano Rajoy', 'José María Aznar', 'Isabel Díaz Ayuso',
  'José Luis Rodríguez Zapatero', 'Alberto Núñez Feijóo', 'Felipe González', 'Pablo Iglesias', 'Santiago Abascal',
  'Donald Trump', 'Joe Biden', 'Elon Musk', 'Vladímir Putin', 'Xi Jinping', 'Kim Jong-un', 'Taylor Swift', 'Naoki Yoshida', 'John Smith', 'Michael Jordan', 'Jackie Chan', 'Li Na', 'Yao Ming',
  'Banco Santander', 'El Corte Inglés', 'Grupo Planeta', 'Correos', 'Mapfre', 'Renfe', 'Aena', 'Endesa',
  'Naturgy', 'Iberia', 'Seat', 'Zara', 'Mango', 'BBVA', 'Santander', 'Grupo Prisa', 'Airbus', 'Nokia',
  'Apple', 'Microsoft', 'Google', 'Sony', 'Amazon', 'Tesla', 'Meta', 'Samsung', 'Nvidia', 'Oracle', 'Intel',
  'OpenAI', 'Toyota', 'Volkswagen', 'Huawei', 'Siemens', 'Bosch', 'Tata', 'Nestlé', 'Coca-Cola', 'Meta Platforms',
  'ONU', 'OTAN', 'Unesco', 'Unicef', 'Cruz Roja', 'Amnistía Internacional', 'Banco Mundial',
]);
const stopWords = new Set(['de', 'da', 'do', 'del', 'la', 'y', 'e', 'dos', 'van', 'der', 'den', 'el', 'the', 'of']);
const offensive = /(?:mierda|puta|polla|coño|joder|gilipollas|nazi|hitler|fuck|shit|cunt|hostia)/iu;
const awkwardBrands = new Set([
  'maria', 'ferror', 'viajar', 'logia', 'mario', 'vendar', 'porno', 'pene', 'culo', 'sexo', 'ano', 'monos', 'solos',
  'rotos', 'teror', 'terror', 'mareo', 'robos', 'roban', 'robon', 'robar', 'robleo', 'mentos', 'pixar', 'lumix',
  'terex', 'nutria', 'bebia', 'novio', 'novia', 'maton', 'carcel', 'mentia', 'polio', 'indio', 'india', 'error',
  'micron', 'manix', 'silvia', 'follar', 'matar', 'pinga', 'polla', 'sonos', 'cobros', 'dong', 'agria', 'matos',
]);

export function validName(name: string, business = false) {
  if (name.length < 3 || name.length > (business ? 44 : 60) || name.trim() !== name || /\s{2}|·|\d|undefined|null/iu.test(name)) return false;
  const key = nameKey(name);
  if (!key || excluded.has(key) || offensive.test(name) || (business && legalEnding.test(name))) return false;
  const words = name.split(' ').map(nameKey).filter(word => word && !stopWords.has(word));
  if (business && (words.some(word => awkwardBrands.has(word) || excluded.has(word))
    || words.some((word, i) => word.length >= 4 && words.slice(i + 1).some(other => other.startsWith(word.slice(0, 4)))))) return false;
  return words.some(word => /^\p{L}/u.test(word)) && (!business || new Set(words).size === words.length) && !/(.)\1\1/iu.test(name);
}

export function monogram(name: string) {
  return name.split(/\s+/).filter(word => !stopWords.has(word.toLowerCase()) && /^\p{L}/u.test(word))
    .map(word => word[0]).join('').toUpperCase().slice(0, 3);
}

/** Only accepted names are registered. People may share a valid name after exhausting a small family pool. */
export function chooseName<T extends { name: string }>(
  candidate: (attempt: number) => T, registry: Set<string> | undefined, business: boolean, stats?: NameStats,
): T | undefined {
  let homonym: T | undefined;
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const item = candidate(attempt);
    if (!validName(item.name, business)) {
      if (stats) stats.invalid++;
      continue;
    }
    const key = nameKey(item.name);
    if (!registry?.has(key)) {
      registry?.add(key);
      return item;
    }
    if (stats) stats.collisions++;
    if (!business) homonym = item;
  }
  if (stats) stats.exhausted++;
  return homonym;
}
