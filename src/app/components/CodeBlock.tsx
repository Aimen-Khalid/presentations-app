import React from 'react';
import type { Direction } from '../types/presentation';
import Reveal from './Reveal';
import { renderText } from '../utils/renderText';

interface Props {
  code: string;
  filename?: string;
  note?: string;
  annotations?: string[];
  direction: Direction;
  slideStart: number;
}

// Shows a file as a file. Used for the toy schema and the blank templates —
// the point is that the audience sees something small enough to read at a glance.
export default function CodeBlock({ code, filename, note, annotations, direction, slideStart }: Props) {
  return (
    <Reveal stepNum={slideStart} direction={direction}>
      <div className="code-block">
        {filename && (
          <div className="code-block-head">
            <span className="code-block-dot" />
            <span className="code-block-name">{filename}</span>
          </div>
        )}
        <pre className="code-block-body"><code>{code}</code></pre>
        {annotations && annotations.length > 0 && (
          <ul className="code-block-annotations">
            {annotations.map((a, i) => <li key={i}>{renderText(a)}</li>)}
          </ul>
        )}
      </div>
      {/* Same inline markup as every other slide type — **bold**, `code`. */}
      {note && <div className="code-block-note">{renderText(note)}</div>}
    </Reveal>
  );
}
