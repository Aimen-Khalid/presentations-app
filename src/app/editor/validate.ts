// Checks a save request before anything is written. Shared by the local dev
// route and the Netlify function, so both accept exactly the same thing.
// No imports on purpose: the Netlify function bundles this file on its own.

export const SLUG_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** Pictures and clips go in public/<folder>/<name>, nowhere else. */
export const UPLOAD_PATH_PATTERN =
  /^public\/[a-z0-9]+(?:-[a-z0-9]+)*\/[A-Za-z0-9][A-Za-z0-9._-]{0,100}\.(?:png|jpe?g|gif|webp|svg|avif|mp4|webm)$/;

const BASE64_PATTERN = /^[A-Za-z0-9+/]+={0,2}$/;
const MAX_DECK_CHARS = 1_500_000;
const MAX_FILES = 20;

export interface UploadFile {
  /** Repo path, e.g. public/my-deck/chart.png. */
  path: string;
  base64: string;
}

export interface SaveRequest {
  deck: Record<string, unknown> & { slug: string; slides: unknown[] };
  previousSlug?: string;
  files: UploadFile[];
}

export function validateSaveRequest(body: unknown): SaveRequest | { error: string } {
  if (!body || typeof body !== 'object') return { error: 'The save request was empty.' };
  const b = body as Record<string, unknown>;

  const deck = b.deck as Record<string, unknown> | undefined;
  if (!deck || typeof deck !== 'object' || Array.isArray(deck)) return { error: 'No deck was sent.' };
  if (typeof deck.slug !== 'string' || !SLUG_PATTERN.test(deck.slug)) {
    return { error: 'The address needs to be lowercase letters, numbers and single hyphens only.' };
  }
  if (typeof deck.title !== 'string') return { error: 'The deck needs a title.' };
  if (!Array.isArray(deck.slides) || deck.slides.length === 0) {
    return { error: 'A deck needs at least one element before it can be saved.' };
  }
  for (const slide of deck.slides) {
    if (!slide || typeof slide !== 'object' || typeof (slide as { type?: unknown }).type !== 'string') {
      return { error: 'One of the elements is not readable, so nothing was saved.' };
    }
  }
  if (JSON.stringify(deck).length > MAX_DECK_CHARS) {
    return { error: 'This deck is too large to save in one go. Move long code or text into fewer elements.' };
  }

  let previousSlug: string | undefined;
  if (b.previousSlug !== undefined && b.previousSlug !== null && b.previousSlug !== '') {
    if (typeof b.previousSlug !== 'string' || !SLUG_PATTERN.test(b.previousSlug)) {
      return { error: 'The previous address was not valid.' };
    }
    previousSlug = b.previousSlug;
  }

  const rawFiles = b.files ?? [];
  if (!Array.isArray(rawFiles)) return { error: 'The uploaded files were not readable.' };
  if (rawFiles.length > MAX_FILES) return { error: `Save at most ${MAX_FILES} new files at a time.` };
  const files: UploadFile[] = [];
  const seen = new Set<string>();
  for (const f of rawFiles) {
    const file = f as Partial<UploadFile>;
    if (typeof file?.path !== 'string' || !UPLOAD_PATH_PATTERN.test(file.path)) {
      return { error: `A file has a name that cannot be saved: ${String(file?.path ?? '')}` };
    }
    if (typeof file.base64 !== 'string' || !file.base64 || !BASE64_PATTERN.test(file.base64)) {
      return { error: `The file ${file.path} was not readable.` };
    }
    if (seen.has(file.path)) continue;
    seen.add(file.path);
    files.push({ path: file.path, base64: file.base64 });
  }

  return { deck: deck as SaveRequest['deck'], previousSlug, files };
}

/** Where a deck lives in the repo. */
export function deckPath(slug: string): string {
  return `src/app/data/decks/${slug}.json`;
}

/** The deck file exactly as it is written, with the save time stamped on. */
export function deckFileContents(deck: SaveRequest['deck'], updatedAt: string): string {
  const { updatedAt: _old, ...rest } = deck;
  // Keep the familiar fields first so the file reads well in a diff.
  const ordered: Record<string, unknown> = {};
  for (const key of ['slug', 'tag', 'title', 'description', 'emoji', 'author', 'theme']) {
    if (key in rest) ordered[key] = rest[key];
  }
  ordered.updatedAt = updatedAt;
  for (const [key, value] of Object.entries(rest)) if (!(key in ordered)) ordered[key] = value;
  return `${JSON.stringify(ordered, null, 2)}\n`;
}
