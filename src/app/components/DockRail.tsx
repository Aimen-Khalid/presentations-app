import React from 'react';
import type { DockSpec } from '../types/presentation';

interface Props {
  spec: DockSpec;
}

// A file pinned to the side of the screen. Fixed position, so it holds still while
// the deck scrolls past it — that stillness is the whole point: the schema stays
// readable across the sections that talk about it.
// Clicks are swallowed so the presenter can scroll or select inside the file
// without advancing the deck.
export default function DockRail({ spec }: Props) {
  return (
    <aside
      className={`dock-rail dock-rail--${spec.side}`}
      onClick={e => e.stopPropagation()}
    >
      {spec.label && <div className="dock-rail-label">{spec.label}</div>}
      {spec.files.map((file, i) => (
        <div key={i} className="code-block dock-rail-file">
          <div className="code-block-head">
            <span className="code-block-dot" />
            <span className="code-block-name">{file.filename}</span>
          </div>
          <pre className="code-block-body"><code>{file.code}</code></pre>
        </div>
      ))}
    </aside>
  );
}
