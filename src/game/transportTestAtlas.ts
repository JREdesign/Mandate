import { readFileSync } from 'node:fs';
import { buildWorldRegionsAtlas } from './regions';
import { createTransportGeography, type TransportGeography } from './transportGeography';

let geography: TransportGeography | undefined;
export function testTransportGeography() {
  const raw = (file: string) => JSON.parse(readFileSync(new URL(`../../public/${file}`, import.meta.url), 'utf8'));
  return geography ??= createTransportGeography(buildWorldRegionsAtlas(
    raw('world-regions-10m.topo.json'), raw('world-provinces-10m.json'), raw('provinces/724.topo.json'),
  ));
}
