import React from 'react';
import Reveal from './Reveal';
import { assetUrl } from '../utils/assetUrl';

interface Card {
  icon?: string;
  /** Path to a product logo, used instead of `icon` when both are present. */
  logo?: string;
  title: string;
  desc?: string;
}

interface Props {
  cards: Card[];
  columns?: 2 | 3 | 4 | 5;
  highlight?: number[];
  highlightNote?: string;
  slideStart: number;
  step: number;
}

// Rows of cards. The first click brings the whole grid in; if `highlight` is set,
// the next click lights those cards and dims the rest — for "the system has all
// of these parts, but today we're only touching these".
export default function CardGrid({ cards, columns = 3, highlight, highlightNote, slideStart, step }: Props) {
  const highlighting = highlight?.length ? step - slideStart >= 1 : false;
  const lit = new Set(highlight ?? []);

  return (
    <Reveal stepNum={slideStart} direction="up">
      <div className={`card-grid card-grid--${columns}`}>
        {cards.map((card, i) => {
          const state = !highlighting ? '' : lit.has(i) ? ' card-grid-card--lit' : ' card-grid-card--dim';
          return (
            <div key={i} className={`card-grid-card${state}`}>
              {card.logo
                ? <span className="card-grid-logo"><img src={assetUrl(card.logo)} alt="" /></span>
                : card.icon && <span className="card-grid-icon">{card.icon}</span>}
              <div className="card-grid-title">{card.title}</div>
              {card.desc && <div className="card-grid-desc">{card.desc}</div>}
            </div>
          );
        })}
      </div>
      {highlighting && highlightNote && (
        <Reveal stepNum={slideStart + 1} direction="up">
          <div className="card-grid-note">{highlightNote}</div>
        </Reveal>
      )}
    </Reveal>
  );
}
