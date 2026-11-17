// The one list of decks. Both the picker page and the deck page read it from
// here, so a new deck is registered in a single place.
import type { Presentation } from '../types/presentation';
import { dashboardDecks } from './dashboard-decks';
import { gettingStarted } from './getting-started';

// Written by hand, newest first. Import each deck file and add it here.
export const handWrittenDecks: Presentation[] = [
  gettingStarted,
];

// Dashboard-made decks come first, so a deck you just saved is at the top of
// the picker instead of buried under a year of older ones.
export const presentations: Presentation[] = [...dashboardDecks, ...handWrittenDecks];

/** True for decks the dashboard wrote, which it may overwrite in place. */
export function isDashboardDeck(slug: string): boolean {
  return dashboardDecks.some(d => d.slug === slug);
}
