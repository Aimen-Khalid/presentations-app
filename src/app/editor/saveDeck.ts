// Sends a deck (and any newly uploaded files) to be saved.
//
// On the deployed site that is the Netlify function at /api/save-deck, which
// commits to GitHub; the push then republishes the site. Under `npm run dev` it
// is the local route, which writes straight into this folder.
import type { Presentation } from '../types/presentation';
import type { UploadFile } from './validate';

export type SaveResult =
  | { ok: true; updatedAt: string; url: string; commit?: string }
  | { ok: false; error: string };

const MAX_REQUEST_CHARS = 5_500_000;

export async function saveDeck(
  deck: Presentation,
  options: { previousSlug?: string; files?: UploadFile[] } = {},
): Promise<SaveResult> {
  const local = process.env.NODE_ENV === 'development';
  const endpoint = local
    ? '/api/dashboard/save'
    : `${process.env.NEXT_PUBLIC_ASSET_PREFIX ?? ''}/api/save-deck`;

  const body = JSON.stringify({ deck, previousSlug: options.previousSlug, files: options.files ?? [] });
  if (body.length > MAX_REQUEST_CHARS) {
    return {
      ok: false,
      error: 'The new pictures in this save are too large to send together (about 4 MB at most). Save after each one, or use smaller files.',
    };
  }

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'same-origin',
      body,
    });
    const data = await res.json().catch(() => ({}));
    if (res.status === 401) return { ok: false, error: 'Your sign-in has expired. Reload the page, enter the password, then save again. Your changes are kept in this browser.' };
    if (!res.ok || !data.ok) return { ok: false, error: data.error ?? `The save did not go through (error ${res.status}).` };
    return { ok: true, updatedAt: data.updatedAt, url: data.url, commit: data.commit };
  } catch {
    return { ok: false, error: 'Could not reach the server to save. Check your connection; your changes are kept in this browser.' };
  }
}
