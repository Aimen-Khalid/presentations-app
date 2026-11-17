'use client';
// The developer-mode side panel: edit the picked element, add a new one, or
// change the deck's own details. The forms are the dashboard's, built from each
// element type's field description, so every element type is editable here.
import type { ReactNode } from 'react';
import SlideForm from '../dashboard/SlideForm';
import DeckSettings from '../dashboard/DeckSettings';
import { slideTypesByGroup, specFor } from '../dashboard/fields';
import { slideStepCount, type Slide } from '../types/presentation';
import type { EditorDeck, EditorSlide } from '../dashboard/deckFile';

export type PanelTab = 'element' | 'add' | 'deck';

export type SaveStatus =
  | { kind: 'idle' }
  | { kind: 'saving' }
  | { kind: 'saved'; message: ReactNode }
  | { kind: 'error'; message: string };

interface Props {
  deck: EditorDeck;
  tab: PanelTab;
  onTab: (tab: PanelTab) => void;
  selected: number | null;
  insertAt: number;
  dirty: boolean;
  status: SaveStatus;
  slugProblem?: string;
  canUndo: boolean;
  restoredFrom?: string;
  images: string[];
  onUpdateSlide: (i: number, slide: EditorSlide) => void;
  onAdd: (type: string) => void;
  onDeckChange: (next: EditorDeck) => void;
  onSave: () => void;
  onUndo: () => void;
  onDiscard: () => void;
  onClose: () => void;
}

export default function EditorPanel(props: Props) {
  const { deck, tab, selected, status } = props;
  const slide = selected === null ? undefined : deck.slides[selected];
  const saving = status.kind === 'saving';

  return (
    <aside className="dash deck-editor" aria-label="Developer mode" onClick={e => e.stopPropagation()}>
      <header className="deck-editor-head">
        <div className="deck-editor-title">
          <strong>Developer mode</strong>
          <span className={`deck-editor-state${props.dirty ? ' deck-editor-state--dirty' : ''}`}>
            {saving ? 'Saving…' : props.dirty ? 'Unsaved changes' : 'All changes saved'}
          </span>
        </div>
        <div className="deck-editor-actions">
          <button type="button" className="dash-btn" onClick={props.onUndo} disabled={!props.canUndo} title="Undo the last add, move or delete">Undo</button>
          <button
            type="button"
            className="dash-btn dash-btn--primary"
            onClick={props.onSave}
            disabled={saving || !props.dirty || !!props.slugProblem}
            title={props.slugProblem ?? 'Save this deck and publish it'}
          >
            {saving ? 'Saving…' : 'Save'}
          </button>
          <button type="button" className="dash-btn deck-editor-close" onClick={props.onClose} title="Close the panel to preview the deck (press E to reopen)" aria-label="Close developer mode panel">✕</button>
        </div>
      </header>

      {status.kind === 'saved' && <div className="deck-editor-note deck-editor-note--ok" role="status">{status.message}</div>}
      {status.kind === 'error' && <div className="deck-editor-note deck-editor-note--error" role="alert">{status.message}</div>}
      {props.slugProblem && <div className="deck-editor-note deck-editor-note--error">{props.slugProblem} Fix it under Deck to save.</div>}
      {props.restoredFrom && (
        <div className="deck-editor-note">
          Picked up your unsaved changes from {props.restoredFrom}.{' '}
          <button type="button" className="deck-editor-link" onClick={props.onDiscard}>Discard them</button>
        </div>
      )}

      <nav className="deck-editor-tabs" role="tablist">
        <TabButton tab="element" current={tab} onTab={props.onTab}>Element</TabButton>
        <TabButton tab="add" current={tab} onTab={props.onTab}>+ Add</TabButton>
        <TabButton tab="deck" current={tab} onTab={props.onTab}>Deck</TabButton>
      </nav>

      <div className="deck-editor-body">
        {tab === 'element' && (
          slide ? (
            <SlideForm
              slide={slide}
              index={selected ?? 0}
              stepCount={slideStepCount(slide as unknown as Slide)}
              onChange={next => selected !== null && props.onUpdateSlide(selected, next)}
              images={props.images}
            />
          ) : (
            <div className="deck-editor-hint">
              <p><strong>Click any element in the deck</strong> to edit it here.</p>
              <p>Hover between two elements and click <strong>+ Add here</strong> to put a new one there, or use the <strong>+ Add</strong> tab to add one after the element you picked.</p>
              <p>Hovering an element also shows buttons to move, copy or delete it.</p>
            </div>
          )
        )}

        {tab === 'add' && (
          <div className="deck-editor-add">
            <p className="deck-editor-where">{whereText(deck, props.insertAt)}</p>
            {slideTypesByGroup().map(group => (
              <section key={group.group} className="deck-editor-group">
                <h3>{group.group}</h3>
                <div className="deck-editor-types">
                  {group.types.map(({ type, spec }) => (
                    <button key={type} type="button" className="deck-editor-type" onClick={() => props.onAdd(type)}>
                      <span className="deck-editor-type-name">{spec.label}</span>
                      <span className="deck-editor-type-blurb">{spec.blurb}</span>
                    </button>
                  ))}
                </div>
              </section>
            ))}
          </div>
        )}

        {tab === 'deck' && (
          <div className="deck-editor-deck">
            <DeckSettings deck={deck} onChange={props.onDeckChange} slugProblem={props.slugProblem} />
            <p className="dash-help">The address is the last part of the deck&apos;s link. Changing it moves the deck to a new link when you save.</p>
            <div className="deck-editor-danger">
              <button type="button" className="dash-btn" onClick={props.onDiscard} disabled={!props.dirty}>
                Discard unsaved changes
              </button>
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}

function TabButton({ tab, current, onTab, children }: { tab: PanelTab; current: PanelTab; onTab: (t: PanelTab) => void; children: ReactNode }) {
  return (
    <button
      type="button"
      role="tab"
      aria-selected={tab === current}
      className={`deck-editor-tab${tab === current ? ' deck-editor-tab--on' : ''}`}
      onClick={() => onTab(tab)}
    >
      {children}
    </button>
  );
}

function label(slide: EditorSlide | undefined): string {
  if (!slide) return '';
  const name = specFor(slide.type)?.label ?? slide.type;
  const text = ['heading', 'titleLine1', 'title', 'text', 'tag', 'summary']
    .map(k => slide[k])
    .find(v => typeof v === 'string' && v.trim()) as string | undefined;
  return text ? `${name}: “${text.length > 40 ? `${text.slice(0, 40)}…` : text}”` : name;
}

function whereText(deck: EditorDeck, at: number): string {
  if (deck.slides.length === 0) return 'The new element becomes the first in the deck.';
  if (at <= 0) return `The new element goes at the very start, before ${label(deck.slides[0])}.`;
  if (at >= deck.slides.length) return `The new element goes at the end, after ${label(deck.slides[deck.slides.length - 1])}.`;
  return `The new element goes after ${label(deck.slides[at - 1])}.`;
}
