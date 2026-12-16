import { rmSync } from 'node:fs';

// Resolve from the script so only this checkout's build is removed.
rmSync(new URL('../dist', import.meta.url), {
  recursive: true,
  force: true,
  maxRetries: 3,
});
