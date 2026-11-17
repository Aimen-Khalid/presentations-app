// The one list of decks. Both the picker page and the deck page read it from
// here.
//
// Decks are JSON files in ./decks/, one per deck, picked up automatically (see
// scripts/gen-decks.mjs). Developer mode saves into that folder. TypeScript decks
// still work: add them to handWrittenDecks. If two decks share a slug, the JSON
// one wins, so saving a TypeScript deck from developer mode takes it over.
import type { Presentation } from '../types/presentation';
import { jsonDecks } from './decks.generated';
import { dashboardDecks } from './dashboard-decks';

export const handWrittenDecks: Presentation[] = [];

function byNewest(a: Presentation, b: Presentation): number {
  return (b.updatedAt ?? '').localeCompare(a.updatedAt ?? '');
}

const seen = new Set<string>();
export const presentations: Presentation[] = [...jsonDecks].sort(byNewest)
  .concat(dashboardDecks, handWrittenDecks)
  .filter(p => (seen.has(p.slug) ? false : (seen.add(p.slug), true)));

/** True for decks the dashboard wrote, which it may overwrite in place. */
export function isDashboardDeck(slug: string): boolean {
  return dashboardDecks.some(d => d.slug === slug) || jsonDecks.some(d => d.slug === slug);
}
