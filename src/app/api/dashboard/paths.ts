// Finding this app's own folders from inside a route handler.
//
// The working directory differs between running through Nx at the workspace root
// and running the app on its own, so both shapes are tried rather than assumed.
import { existsSync } from 'fs';
import path from 'path';

const CANDIDATES = [
  'apps/presentations/src/app',
  'src/app',
];

export function appDir(): string | undefined {
  for (const rel of CANDIDATES) {
    const full = path.join(process.cwd(), rel);
    if (existsSync(path.join(full, 'types', 'presentation.ts'))) return full;
  }
  return undefined;
}

export function publicDir(): string | undefined {
  for (const rel of ['apps/presentations/public', 'public']) {
    const full = path.join(process.cwd(), rel);
    if (existsSync(full)) return full;
  }
  return undefined;
}

/** These routes exist to write into the repo, which only makes sense locally. */
export function isLocal(): boolean {
  return process.env.NODE_ENV !== 'production';
}
