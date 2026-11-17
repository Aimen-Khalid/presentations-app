// Turning a deck between the three shapes it lives in: what the editor holds,
// what the renderer expects, and the TypeScript file that ends up in the repo.
//
// Two slide types need translating, because their stored shape is convenient for
// the renderer and awkward for a form. Everything else passes through untouched.
import type { Presentation, Slide, TableSpec } from '../types/presentation';
import { SLIDE_SPECS } from './fields';
import type { Field } from './fields/types';

/** A slide as the editor holds it: the real shape plus a few editing-only keys. */
export type EditorSlide = Record<string, unknown> & { type: string };
export interface EditorDeck extends Omit<Presentation, 'slides'> {
  slides: EditorSlide[];
}

// --- collapsible items -----------------------------------------------------
// Stored as a mixed array: a plain string is a paragraph, an object with `table`
// is a table, anything else is a point with an optional icon. A form cannot edit
// a union like that, so the editor tags each item with `kind`.

function collapsibleItemToEditor(item: unknown): Record<string, unknown> {
  if (typeof item === 'string') return { kind: 'paragraph', text: item };
  if (item && typeof item === 'object' && 'table' in item) {
    const t = (item as { table: TableSpec }).table;
    return { kind: 'table', col1: t.col1, col2: t.col2, col3: t.col3, rows: t.rows ?? [] };
  }
  const point = (item ?? {}) as { icon?: string; text?: string };
  return { kind: 'point', icon: point.icon ?? '', text: point.text ?? '' };
}

function collapsibleItemFromEditor(item: Record<string, unknown>): unknown {
  if (item.kind === 'paragraph') return String(item.text ?? '');
  if (item.kind === 'table') {
    return {
      table: {
        col1: String(item.col1 ?? ''),
        col2: String(item.col2 ?? ''),
        col3: String(item.col3 ?? ''),
        rows: (item.rows as TableSpec['rows']) ?? [],
      },
    };
  }
  const icon = String(item.icon ?? '').trim();
  return icon ? { icon, text: String(item.text ?? '') } : { text: String(item.text ?? '') };
}

// --- card grids ------------------------------------------------------------
// Stored as a separate list of positions. Asking someone to count cards and type
// "0, 1, 4" is a good way to get it wrong, so the editor puts the flag on the
// card itself and the positions get worked out on the way back out.

const LIT = '_lit';

function cardGridToEditor(slide: Record<string, unknown>): Record<string, unknown> {
  const highlight = new Set((slide.highlight as number[]) ?? []);
  const cards = ((slide.cards as Record<string, unknown>[]) ?? []).map((card, i) => ({
    ...card,
    [LIT]: highlight.has(i),
  }));
  const { highlight: _dropped, ...rest } = slide;
  return { ...rest, cards };
}

function cardGridFromEditor(slide: Record<string, unknown>): Record<string, unknown> {
  const cards = ((slide.cards as Record<string, unknown>[]) ?? []);
  const highlight = cards.map((c, i) => (c[LIT] ? i : -1)).filter(i => i >= 0);
  const cleaned = cards.map(card => {
    const { [LIT]: _lit, ...rest } = card;
    return rest;
  });
  const out: Record<string, unknown> = { ...slide, cards: cleaned };
  if (highlight.length) out.highlight = highlight;
  else delete out.highlight;
  return out;
}

// --- whole decks -----------------------------------------------------------

export function toEditorDeck(deck: Presentation): EditorDeck {
  return {
    ...deck,
    slides: deck.slides.map(slide => {
      const s = slide as unknown as Record<string, unknown>;
      if (s.type === 'collapsible') {
        return { ...s, type: String(s.type), items: ((s.items as unknown[]) ?? []).map(collapsibleItemToEditor) } as EditorSlide;
      }
      if (s.type === 'card-grid') return cardGridToEditor(s) as EditorSlide;
      return { ...s } as EditorSlide;
    }),
  };
}

// Which fields must survive pruning, as dotted paths with `[]` marking a step
// into a list. `image-row[].src` is required, so an unfilled picture keeps its
// empty src and the renderer gets a string rather than undefined.
function requiredPaths(fields: Field[], prefix = ''): Set<string> {
  const out = new Set<string>();
  for (const f of fields) {
    const path = prefix ? `${prefix}.${f.key}` : f.key;
    if (f.required) out.add(path);
    if (f.kind === 'group' || f.kind === 'cards') {
      for (const nested of requiredPaths(f.fields, `${path}[]`)) out.add(nested);
    }
  }
  return out;
}

const REQUIRED_BY_TYPE = new Map<string, Set<string>>();
function requiredFor(type: string): Set<string> {
  let found = REQUIRED_BY_TYPE.get(type);
  if (!found) {
    found = requiredPaths(SLIDE_SPECS[type]?.fields ?? []);
    REQUIRED_BY_TYPE.set(type, found);
  }
  return found;
}

/**
 * Drop what was never filled in, so the saved file carries only real content.
 *
 * Two things are deliberately kept. A required field keeps its empty string, and
 * every list keeps its empty self, because the renderer reads both without
 * checking: dropping them turns a half-finished slide into a crash rather than
 * an unfinished slide.
 */
function prune(value: unknown, path: string, required: Set<string>): unknown {
  if (Array.isArray(value)) {
    return value
      .map(item => prune(item, `${path}[]`, required))
      .filter(v => v !== undefined);
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const childPath = path ? `${path}.${k}` : k;
      const cleaned = prune(v, childPath, required);
      if (cleaned !== undefined) out[k] = cleaned;
    }
    return Object.keys(out).length ? out : undefined;
  }
  if (value === null || value === undefined) return undefined;
  if (value === '') return required.has(path) ? '' : undefined;
  // An unticked box means the setting is off, which is the same as absent.
  if (value === false) return undefined;
  return value;
}

export function fromEditorDeck(deck: EditorDeck): Presentation {
  const slides = deck.slides.map(slide => {
    let s: Record<string, unknown> = { ...slide };
    if (s.type === 'collapsible') {
      s = { ...s, items: ((s.items as Record<string, unknown>[]) ?? []).map(collapsibleItemFromEditor) };
    }
    if (s.type === 'card-grid') s = cardGridFromEditor(s);
    // `type` survives pruning even when everything else on the slide is empty,
    // so a half-finished slide still renders as itself rather than vanishing.
    const pruned = (prune(s, '', requiredFor(String(s.type))) as Record<string, unknown>) ?? {};
    return { ...pruned, type: s.type } as unknown as Slide;
  });
  const meta = (prune({ ...deck, slides: undefined }, '', new Set()) as Record<string, unknown>) ?? {};
  return { ...meta, slides } as unknown as Presentation;
}

// --- the file that goes into the repo --------------------------------------

/** `image-generation-apis` becomes `imageGenerationApis`. */
export function camelCase(slug: string): string {
  const parts = slug.split(/[^a-zA-Z0-9]+/).filter(Boolean);
  if (!parts.length) return 'deck';
  const [first, ...rest] = parts;
  const name = first.toLowerCase() + rest.map(p => p[0].toUpperCase() + p.slice(1).toLowerCase()).join('');
  // An identifier cannot start with a digit.
  return /^[0-9]/.test(name) ? `deck${name[0].toUpperCase()}${name.slice(1)}` : name;
}

export function deckToTypeScript(deck: Presentation): string {
  const name = camelCase(deck.slug);
  const body = JSON.stringify(deck, null, 2);
  return `// Written by the dashboard at /dashboard on ${new Date().toISOString().slice(0, 10)}.
//
// Safe to edit by hand, but opening this deck in the dashboard and saving it
// again will rewrite the file and drop any comments you add here.
import type { Presentation } from '../types/presentation';

export const ${name}: Presentation = ${body};
`;
}

// --- the file you download -------------------------------------------------

export function downloadDeck(deck: Presentation): void {
  const blob = new Blob([JSON.stringify(deck, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${deck.slug || 'deck'}.json`;
  a.click();
  URL.revokeObjectURL(url);
}

/** Checks an uploaded file really is a deck before it replaces what you have. */
export function parseDeckFile(text: string): { deck: Presentation } | { error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { error: 'That file is not readable as a deck. It should be a .json file saved from this dashboard.' };
  }
  if (!parsed || typeof parsed !== 'object') return { error: 'That file does not contain a deck.' };
  const d = parsed as Partial<Presentation>;
  if (typeof d.slug !== 'string' || !d.slug) return { error: 'That deck has no slug, so it cannot be opened.' };
  if (!Array.isArray(d.slides)) return { error: 'That deck has no slides in it.' };
  return {
    deck: {
      slug: d.slug,
      tag: d.tag ?? '',
      title: d.title ?? d.slug,
      description: d.description ?? '',
      emoji: d.emoji ?? '📊',
      author: d.author ?? '',
      theme: d.theme,
      slides: d.slides,
    },
  };
}
