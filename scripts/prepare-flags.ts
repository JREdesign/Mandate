import { readFileSync, mkdirSync, writeFileSync, existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { unzipSync } from 'fflate';

const root = fileURLToPath(new URL('../', import.meta.url));
const hash = (bytes: Uint8Array) => createHash('sha256').update(bytes).digest('hex');

// Only run at Vite configuration time, never in the browser or simulation.
export function prepareFlags(): void {
  const packDir = resolve(root, 'assets/flags');
  const manifest: Record<string, string> = JSON.parse(readFileSync(resolve(packDir, 'manifest.json'), 'utf8'));
  const verified = new Map<string, Uint8Array>();
  for (const continent of ['Africa', 'America', 'Asia', 'Europa', 'Oceania']) {
    const entries = unzipSync(readFileSync(resolve(packDir, continent + '.zip')));
    for (const [name, bytes] of Object.entries(entries)) {
      if (!name.startsWith(continent + '/') || !/^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*\.svg$/.test(name) ||
          verified.has(name) || !Object.hasOwn(manifest, name) || hash(bytes) !== manifest[name]) {
        throw new Error('Invalid flag archive entry: ' + name);
      }
      verified.set(name, bytes);
    }
  }
  if (verified.size !== Object.keys(manifest).length) throw new Error('Incomplete flag library');
  for (const [name, bytes] of verified) {
    const target = resolve(root, 'public/flags', name);
    if (existsSync(target) && hash(readFileSync(target)) === manifest[name]) continue;
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, bytes);
  }
}
