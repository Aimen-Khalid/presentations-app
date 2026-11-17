// Saves a deck into this folder when running `npm run dev`: the deck as JSON in
// src/app/data/decks/, and any uploaded pictures under public/. The deployed
// site uses the Netlify function in netlify/functions/save-deck.mts instead,
// which commits the same files to GitHub. Both check requests with the same
// validator. Local only: in production every method here answers 404.
import { promises as fs, existsSync } from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { NextResponse } from 'next/server';
import { validateSaveRequest, deckPath, deckFileContents } from '../../../editor/validate';
import { isLocal } from '../paths';

export const dynamic = 'force-dynamic';

function repoRoot(): string | undefined {
  for (const candidate of [process.cwd()]) {
    if (existsSync(path.join(candidate, 'src/app/types/presentation.ts'))) return candidate;
  }
  return undefined;
}

export async function GET() {
  if (!isLocal()) return NextResponse.json({ canWrite: false }, { status: 404 });
  return NextResponse.json({ canWrite: !!repoRoot() });
}

export async function POST(request: Request) {
  if (!isLocal()) return NextResponse.json({ error: 'Not available here.' }, { status: 404 });
  const root = repoRoot();
  if (!root) return NextResponse.json({ error: 'Start the dev server from the repo folder to save.' }, { status: 500 });

  const parsed = validateSaveRequest(await request.json().catch(() => undefined));
  if ('error' in parsed) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const { deck, previousSlug, files } = parsed;

  const updatedAt = new Date().toISOString();
  const target = path.join(root, deckPath(deck.slug));
  await fs.mkdir(path.dirname(target), { recursive: true });
  await fs.writeFile(target, deckFileContents(deck, updatedAt), 'utf8');

  for (const file of files) {
    const dest = path.join(root, file.path);
    await fs.mkdir(path.dirname(dest), { recursive: true });
    await fs.writeFile(dest, Buffer.from(file.base64, 'base64'));
  }

  if (previousSlug && previousSlug !== deck.slug) {
    await fs.rm(path.join(root, deckPath(previousSlug)), { force: true });
  }

  execFileSync(process.execPath, [path.join(root, 'scripts/gen-decks.mjs')]);
  return NextResponse.json({ ok: true, updatedAt, url: `/${deck.slug}/` });
}
