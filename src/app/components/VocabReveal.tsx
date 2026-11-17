import React from 'react';
import Reveal from './Reveal';

interface Props {
  rows: Array<{ term: string; sayItAs: string }>;
  termHeader?: string;
  sayHeader?: string;
  slideStart: number;
  step: number;
}

// One term per click. The order is the teaching: each term should only need the
// one before it, so revealing them together would give the game away.
export default function VocabReveal({ rows, termHeader = 'Term', sayHeader = 'Say it as', slideStart, step }: Props) {
  const shown = step - slideStart + 1;

  return (
    <div className="vocab-table">
      <div className="vocab-row vocab-row--head">
        <div className="vocab-term">{termHeader}</div>
        <div className="vocab-say">{sayHeader}</div>
      </div>
      {rows.map((row, i) =>
        i < shown ? (
          <Reveal key={i} stepNum={slideStart + i} direction="left">
            <div className="vocab-row">
              <div className="vocab-term">{row.term}</div>
              <div className="vocab-say">{row.sayItAs}</div>
            </div>
          </Reveal>
        ) : null
      )}
    </div>
  );
}
