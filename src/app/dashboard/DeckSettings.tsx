'use client';
// The deck's own details, across the top. The slug is the one that matters: it
// becomes the address, so it is checked as you type rather than at save time.
import type { EditorDeck } from './deckFile';

interface Props {
  deck: EditorDeck;
  onChange: (next: EditorDeck) => void;
  slugProblem?: string;
}

export const SLUG_RULE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export function slugProblemFor(slug: string, takenSlugs: string[]): string | undefined {
  if (!slug) return 'Give the deck a slug. It becomes the last part of its address.';
  if (!SLUG_RULE.test(slug)) return 'Lowercase letters, numbers and single hyphens only. No spaces, capitals or dots.';
  if (takenSlugs.includes(slug)) return 'A deck with this slug already exists, so saving would clash with it.';
  return undefined;
}

export default function DeckSettings({ deck, onChange, slugProblem }: Props) {
  const set = (key: keyof EditorDeck, value: unknown) => onChange({ ...deck, [key]: value });

  return (
    <div className="dash-settings">
      <div className="dash-settings-row">
        <label className="dash-field dash-field--inline">
          <span className="dash-label">Title</span>
          <input className="dash-input" type="text" value={deck.title} onChange={e => set('title', e.target.value)} />
        </label>

        <label className="dash-field dash-field--inline dash-field--slug">
          <span className="dash-label">Address</span>
          <span className="dash-slug-wrap">
            <span className="dash-slug-prefix">/</span>
            <input
              className={`dash-input${slugProblem ? ' dash-input--bad' : ''}`}
              type="text"
              value={deck.slug}
              onChange={e => set('slug', e.target.value)}
            />
          </span>
        </label>

        <label className="dash-field dash-field--inline dash-field--tiny">
          <span className="dash-label">Emoji</span>
          <input className="dash-input dash-input--emoji" type="text" value={deck.emoji} onChange={e => set('emoji', e.target.value)} />
        </label>

        <label className="dash-field dash-field--inline dash-field--tiny">
          <span className="dash-label">Theme</span>
          <select className="dash-input" value={deck.theme ?? 'cream'} onChange={e => set('theme', e.target.value)}>
            <option value="cream">Cream</option>
            <option value="dark">Dark</option>
          </select>
        </label>
      </div>

      <div className="dash-settings-row">
        <label className="dash-field dash-field--inline">
          <span className="dash-label">Label above the title</span>
          <input className="dash-input" type="text" value={deck.tag} onChange={e => set('tag', e.target.value)} />
        </label>

        <label className="dash-field dash-field--inline dash-field--wide">
          <span className="dash-label">Description on the card</span>
          <input className="dash-input" type="text" value={deck.description} onChange={e => set('description', e.target.value)} />
        </label>

        <label className="dash-field dash-field--inline dash-field--tiny">
          <span className="dash-label">Author</span>
          <input className="dash-input" type="text" value={deck.author} onChange={e => set('author', e.target.value)} />
        </label>
      </div>

      {slugProblem && <p className="dash-problem">{slugProblem}</p>}
    </div>
  );
}
