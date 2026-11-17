'use client';
// The form for whichever slide is selected. Built entirely from the slide type's
// field description, so this file never needs to know what a pipeline is.
import { useState } from 'react';
import { FieldInput } from './fields/inputs';
import { specFor, BASE_FIELDS } from './fields';
import type { EditorSlide } from './deckFile';

interface Props {
  slide: EditorSlide | undefined;
  index: number;
  stepCount: number;
  onChange: (next: EditorSlide) => void;
  images: string[];
}

export default function SlideForm({ slide, index, stepCount, onChange, images }: Props) {
  const [showAdvanced, setShowAdvanced] = useState(false);

  if (!slide) {
    return (
      <div className="dash-form dash-form--empty">
        <p>Pick a slide on the left, or add one, and its settings appear here.</p>
      </div>
    );
  }

  const spec = specFor(slide.type);
  if (!spec) {
    return (
      <div className="dash-form dash-form--empty">
        <p>This slide is of type <code>{slide.type}</code>, which the dashboard does not know how to edit yet. It still renders in the preview, and saving the deck leaves it alone.</p>
      </div>
    );
  }

  const handle = (next: Record<string, unknown>) => onChange({ ...next, type: slide.type } as EditorSlide);

  return (
    <div className="dash-form">
      <div className="dash-form-head">
        <h2 className="dash-form-title">{spec.label}</h2>
        <p className="dash-form-blurb">{spec.blurb}</p>
        <p className="dash-form-meta">
          Slide {index + 1} · {stepCount === 1 ? 'one click' : `${stepCount} clicks`}
        </p>
      </div>

      {spec.fields.map(field => (
        <FieldInput key={field.key} field={field} value={slide} onChange={handle} images={images} />
      ))}

      <div className="dash-advanced">
        <button type="button" className="dash-advanced-toggle" onClick={() => setShowAdvanced(v => !v)}>
          {showAdvanced ? '▾' : '▸'} Rarely needed settings
        </button>
        {showAdvanced && (
          <div className="dash-advanced-body">
            {BASE_FIELDS.map(field => (
              <FieldInput key={field.key} field={field} value={slide} onChange={handle} images={images} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
