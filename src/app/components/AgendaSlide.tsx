import React from 'react';
import type { AgendaItem } from '../types/presentation';
import Reveal from './Reveal';

interface Props {
  todayLabel: string;
  today: AgendaItem[];
  nextLabel: string;
  next: AgendaItem[];
  slideStart: number;
  step: number;
}

function AgendaColumn({ label, items, accent }: { label: string; items: AgendaItem[]; accent: 'now' | 'later' }) {
  return (
    <div className={`agenda-col agenda-col--${accent}`}>
      <div className="agenda-col-label">{label}</div>
      <ol className="agenda-list">
        {items.map((item, i) => (
          <li key={i} className="agenda-item">
            <span className="agenda-item-text">{item.text}</span>
            {item.sub && (
              <ul className="agenda-sublist">
                {item.sub.map((s, j) => <li key={j}>{s}</li>)}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </div>
  );
}

// Today's agenda lands on the first click; the next-session column on the second.
export default function AgendaSlide({ todayLabel, today, nextLabel, next, slideStart, step }: Props) {
  const showNext = step - slideStart >= 1;

  return (
    <div className="agenda-wrap">
      <Reveal stepNum={slideStart} direction="left">
        <AgendaColumn label={todayLabel} items={today} accent="now" />
      </Reveal>
      {showNext && (
        <Reveal stepNum={slideStart + 1} direction="right">
          <AgendaColumn label={nextLabel} items={next} accent="later" />
        </Reveal>
      )}
    </div>
  );
}
