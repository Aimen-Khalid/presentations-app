import React from 'react';
import type { Direction } from '../types/presentation';
import Reveal from './Reveal';
import { renderText } from '../utils/renderText';

interface Props {
  source: string;
  text?: string;
  items?: Array<{ term?: string; text: string }>;
  direction: Direction;
  slideStart: number;
}

// A passage quoted verbatim from another document — attributed at the top so the
// audience knows they are reading someone else's words, not the speaker's summary.
export default function QuoteBlock({ source, text, items, direction, slideStart }: Props) {
  return (
    <Reveal stepNum={slideStart} direction={direction}>
      <figure className="doc-quote">
        <figcaption className="doc-quote-source">{source}</figcaption>
        {text && <blockquote className="doc-quote-text">{renderText(text)}</blockquote>}
        {items && items.length > 0 && (
          <ul className="doc-quote-items">
            {items.map((item, i) => (
              <li key={i}>
                {item.term && <span className="doc-quote-term">{item.term}</span>}
                {renderText(item.text)}
              </li>
            ))}
          </ul>
        )}
      </figure>
    </Reveal>
  );
}
