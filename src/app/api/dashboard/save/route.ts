// Writes a deck from the dashboard into the repo as a real deck file, ready to
// commit. Local only: on the deployed site every method here answers 404, so the
// published dashboard can save to your browser and to a file but not to the repo.
import { promises as fs } from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import type { Presentation } from '../../../types/presentation';
import { deckToTypeScript, camelCase } from '../../../dashboard/deckFile';
import { appDir, isLocal } from '../paths';

export const dynamic = 'force-dynamic';

const SLUG_RULE = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const GENERATED = 'dashboard-decks.ts';

/** Lets the dashboard know whether the save button is worth showing. */
export async function GET() {
  if (!isLocal()) return NextResponse.json({ canWrite: false }, { status: 404 });
  return NextResponse.json({ canWrite: !!appDir() });
}

export async function POST(request: Request) {
  if (!isLocal()) return NextResponse.json({ error: 'Not available here.' }, { status: 404 });

  const dir = appDir();
  if (!dir) {
    return NextResponse.json(
      { error: 'Could not find the app folder from the dev server. Start the server from the prototypes folder.' },
      { status: 500 },
    );
  }

  let body: { deck?: Presentation };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'That request was not readable.' }, { status: 400 });
  }

  const deck = body.deck;
  if (!deck || typeof deck !== 'object') return NextResponse.json({ error: 'No deck was sent.' }, { status: 400 });
  if (typeof deck.slug !== 'string' || !SLUG_RULE.test(deck.slug)) {
    return NextResponse.json(
      { error: 'The address needs to be lowercase letters, numbers and single hyphens only.' },
      { status: 400 },
    );
  }
  if (!Array.isArray(deck.slides) || deck.slides.length === 0) {
    return NextResponse.json({ error: 'A deck needs at least one slide before it can be saved.' }, { status: 400 });
  }

  const dataDir = path.join(dir, 'data');
  const target = path.join(dataDir, `${deck.slug}.ts`);
  const registryPath = path.join(dataDir, GENERATED);

  const registry = await fs.readFile(registryPath, 'utf8').catch(() => '');
  const alreadyOurs = registry.includes(`from './${deck.slug}'`);

  // A deck written by hand is never overwritten. The dashboard keeps you off this
  // path by checking the address as you type; this is the backstop behind it.
  const exists = await fs.access(target).then(() => true, () => false);
  if (exists && !alreadyOurs) {
    return NextResponse.json(
      {
        error: `There is already a deck file called ${deck.slug}.ts that was not written by the dashboard. Pick a different address so that deck is left alone.`,
      },
      { status: 409 },
    );
  }

  await fs.writeFile(target, deckToTypeScript(deck), 'utf8');

  if (!alreadyOurs) {
    await fs.writeFile(registryPath, addToRegistry(registry, deck.slug), 'utf8');
  }

  return NextResponse.json({
    ok: true,
    file: path.relative(process.cwd(), target),
    url: `/${deck.slug}`,
    registered: !alreadyOurs,
  });
}

/** Adds one import and one array entry to the generated registry file. */
function addToRegistry(current: string, slug: string): string {
  const name = camelCase(slug);
  const header = `// Decks created through the dashboard at /dashboard.
//
// This file is written by the dashboard's save button and should not be edited
// by hand: the next save overwrites it. Hand-written decks go in index.ts.
import type { Presentation } from '../types/presentation';
`;

  const existing = [...current.matchAll(/^import \{ (\w+) \} from '\.\/([a-z0-9-]+)';$/gm)]
    .map(m => ({ name: m[1], slug: m[2] }));
  const all = [...existing.filter(e => e.slug !== slug), { name, slug }];

  const imports = all.map(e => `import { ${e.name} } from './${e.slug}';`).join('\n');
  const list = all.map(e => `  ${e.name},`).join('\n');

  return `${header}${imports}

export const dashboardDecks: Presentation[] = [
${list}
];
`;
}
