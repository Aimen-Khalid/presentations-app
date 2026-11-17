'use client';
// The deck as a list, on the left. Sections are headings; everything under one
// is indented beneath it, so the shape of the talk is visible at a glance.
import { useState } from 'react';
import { slideTypesByGroup, specFor } from './fields';
import type { EditorSlide } from './deckFile';

interface Props {
  slides: EditorSlide[];
  selected: number;
  onSelect: (i: number) => void;
  onAdd: (type: string, at: number) => void;
  onRemove: (i: number) => void;
  onMove: (from: number, to: number) => void;
  onDuplicate: (i: number) => void;
}

const BOUNDARIES = new Set(['section-header', 'chapter-header', 'intro', 'ending']);

export default function DeckOutline({ slides, selected, onSelect, onAdd, onRemove, onMove, onDuplicate }: Props) {
  const [adding, setAdding] = useState(false);
  const [dragging, setDragging] = useState<number | undefined>(undefined);

  return (
    <div className="dash-outline">
      <div className="dash-outline-head">
        <h2 className="dash-pane-title">The deck</h2>
        <span className="dash-count">{slides.length} slides</span>
      </div>

      <ol className="dash-slides">
        {slides.map((slide, i) => {
          const spec = specFor(slide.type);
          const isBoundary = BOUNDARIES.has(slide.type);
          const stepRevealed = slide.type === 'section-header' && !!slide.stepReveal;
          return (
            <li
              key={i}
              draggable
              onDragStart={() => setDragging(i)}
              onDragEnd={() => setDragging(undefined)}
              onDragOver={e => e.preventDefault()}
              onDrop={() => {
                if (dragging !== undefined && dragging !== i) onMove(dragging, i);
                setDragging(undefined);
              }}
              className={[
                'dash-slide',
                isBoundary ? 'dash-slide--boundary' : '',
                selected === i ? 'dash-slide--selected' : '',
                dragging === i ? 'dash-slide--dragging' : '',
              ].join(' ')}
            >
              <button type="button" className="dash-slide-main" onClick={() => onSelect(i)}>
                <span className="dash-slide-type">{spec?.label ?? slide.type}</span>
                <span className="dash-slide-text">{preview(slide)}</span>
                {stepRevealed && <span className="dash-slide-badge" title="This section reveals one line per click">one line per click</span>}
              </button>
              <span className="dash-slide-actions">
                <button type="button" onClick={() => onDuplicate(i)} title="Make a copy of this slide">⧉</button>
                <button type="button" className="dash-remove" onClick={() => onRemove(i)} title="Delete this slide">✕</button>
              </span>
            </li>
          );
        })}
      </ol>

      {slides.length === 0 && <p className="dash-empty">No slides yet. Add an opening slide to begin.</p>}

      <div className="dash-add-area">
        <button type="button" className="dash-add dash-add--big" onClick={() => setAdding(v => !v)}>
          {adding ? 'Close' : 'Add a slide'}
        </button>
        {adding && (
          <div className="dash-add-menu">
            <p className="dash-help">Added after the slide you have selected.</p>
            {slideTypesByGroup().map(({ group, types }) => (
              <div key={group} className="dash-add-group">
                <h3 className="dash-add-group-title">{group}</h3>
                {types.map(({ type, spec }) => (
                  <button
                    key={type}
                    type="button"
                    className="dash-add-option"
                    onClick={() => { onAdd(type, selected + 1); setAdding(false); }}
                  >
                    <span className="dash-add-option-name">{spec.label}</span>
                    <span className="dash-add-option-blurb">{spec.blurb}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

/** Whatever text the slide carries, so the outline reads like the talk. */
function preview(slide: EditorSlide): string {
  for (const key of ['heading', 'titleLine1', 'title', 'text', 'summary', 'label', 'col1', 'todayLabel', 'filename', 'alt', 'source', 'yoursHeader']) {
    const v = slide[key];
    if (typeof v === 'string' && v.trim()) return v.length > 52 ? `${v.slice(0, 52)}…` : v;
  }
  return '';
}
