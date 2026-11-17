// Builds the site as a plain folder of files in out/, for GitHub Pages or any
// other static host.
//
// A static build cannot contain the dashboard's two server routes (they read and
// write this repo, which only makes sense on your own machine), so the api folder
// is set aside for the length of the build and put back afterwards. A folder
// whose name starts with an underscore is ignored by the Next.js router.
import { spawnSync } from 'node:child_process';
import { existsSync, renameSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const api = path.join(root, 'src/app/api');
const parked = path.join(root, 'src/app/_api');

// A build that was interrupted leaves the folder parked. Put it back first.
if (existsSync(parked) && !existsSync(api)) renameSync(parked, api);

// Register the deck files first.
spawnSync(process.execPath, [path.join(root, 'scripts/gen-decks.mjs')], { stdio: 'inherit' });

let status = 1;
if (existsSync(api)) renameSync(api, parked);
try {
  const result = spawnSync('npx', ['next', 'build'], {
    cwd: root,
    stdio: 'inherit',
    env: { ...process.env, STATIC_EXPORT: '1' },
    shell: process.platform === 'win32',
  });
  status = result.status ?? 1;
} finally {
  if (existsSync(parked)) renameSync(parked, api);
}
process.exit(status);
