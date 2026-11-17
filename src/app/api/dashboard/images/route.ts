// The pictures and clips already in this deck's public folder, so the dashboard
// can offer them rather than making you remember paths.
//
// Local only. On the deployed site this answers 404 and the picture fields fall
// back to being plain text boxes.
import { promises as fs } from 'fs';
import path from 'path';
import { NextResponse } from 'next/server';
import { publicDir, isLocal } from '../paths';

export const dynamic = 'force-dynamic';

const SHOWN = /\.(png|jpe?g|gif|webp|svg|avif|mp4|webm|mov)$/i;
const SKIP = new Set(['node_modules', '.git']);

async function walk(dir: string, base: string, out: string[], depth = 0): Promise<void> {
  if (depth > 6 || out.length > 2000) return;
  let entries;
  try {
    entries = await fs.readdir(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const entry of entries) {
    if (entry.name.startsWith('.') || SKIP.has(entry.name)) continue;
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) await walk(full, base, out, depth + 1);
    else if (SHOWN.test(entry.name)) out.push(`/${path.relative(base, full).split(path.sep).join('/')}`);
  }
}

export async function GET() {
  if (!isLocal()) return NextResponse.json({ error: 'Not available here.' }, { status: 404 });

  const dir = publicDir();
  if (!dir) return NextResponse.json({ files: [] });

  const files: string[] = [];
  await walk(dir, dir, files);
  files.sort();
  return NextResponse.json({ files });
}
