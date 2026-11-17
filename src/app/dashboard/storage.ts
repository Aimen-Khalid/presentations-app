// Autosave for decks in progress.
//
// IndexedDB rather than localStorage, because a deck can carry long code blocks
// and a lot of prose and localStorage caps out around 5 MB. Every read and write
// swallows its own errors: a private window, cleared site data or a browser set
// to block storage must leave the dashboard usable rather than blank.
//
// Adapted from the same pattern in experimental-design-builder. Copied rather
// than shared, because each app here deploys on its own.
import type { Presentation } from '../types/presentation';

const DB_NAME = 'presentation-dashboard';
const STORE = 'drafts';
const VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
    // If another tab holds the database open, `open` fires neither success nor
    // error, it just hangs. Reject so the caller falls back instead of waiting.
    req.onblocked = () => reject(new Error('IndexedDB open blocked'));
  });
}

export async function get<T>(key: string): Promise<T | undefined> {
  try {
    const db = await openDb();
    return await new Promise<T | undefined>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readonly');
      const req = tx.objectStore(STORE).get(key);
      req.onsuccess = () => resolve(req.result as T | undefined);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return undefined;
  }
}

export async function set<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).put(value, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Nothing to do. The deck stays in memory for this session.
  }
}

export async function del(key: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.objectStore(STORE).delete(key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Same as above.
  }
}

export interface Draft {
  deck: Presentation;
  savedAt: string;
}

const draftKey = (slug: string) => `draft:${slug}`;
const INDEX_KEY = 'draft-index';
const LAST_KEY = 'last-opened';

export async function saveDraft(deck: Presentation): Promise<void> {
  if (!deck.slug) return;
  await set<Draft>(draftKey(deck.slug), { deck, savedAt: new Date().toISOString() });
  const index = (await get<string[]>(INDEX_KEY)) ?? [];
  if (!index.includes(deck.slug)) await set(INDEX_KEY, [...index, deck.slug]);
  await set(LAST_KEY, deck.slug);
}

export async function loadDraft(slug: string): Promise<Draft | undefined> {
  return get<Draft>(draftKey(slug));
}

export async function listDrafts(): Promise<Array<{ slug: string; title: string; savedAt: string }>> {
  const index = (await get<string[]>(INDEX_KEY)) ?? [];
  const rows = await Promise.all(index.map(async slug => {
    const d = await get<Draft>(draftKey(slug));
    return d ? { slug, title: d.deck.title || slug, savedAt: d.savedAt } : undefined;
  }));
  return rows.filter((r): r is { slug: string; title: string; savedAt: string } => !!r)
    .sort((a, b) => b.savedAt.localeCompare(a.savedAt));
}

export async function deleteDraft(slug: string): Promise<void> {
  await del(draftKey(slug));
  const index = (await get<string[]>(INDEX_KEY)) ?? [];
  await set(INDEX_KEY, index.filter(s => s !== slug));
}

export async function lastOpenedSlug(): Promise<string | undefined> {
  return get<string>(LAST_KEY);
}

/** Renaming the slug moves the draft, so the old key stops shadowing the new one. */
export async function renameDraft(oldSlug: string, deck: Presentation): Promise<void> {
  if (oldSlug && oldSlug !== deck.slug) await deleteDraft(oldSlug);
  await saveDraft(deck);
}
