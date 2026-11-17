'use client';

import React, { useState } from 'react';
import type { DockedFile } from '../hooks/useDockedFiles';

interface Props {
  files: DockedFile[];
  visible: string[];
  onToggle: (filename: string) => void;
  onClear: () => void;
}

// Corner button for calling files back onto the screen after a section has moved
// past them — useful when a question sends you back to the schema. Everything here
// swallows clicks so using the menu never advances the deck.
export default function FilePicker({ files, visible, onToggle, onClear }: Props) {
  const [open, setOpen] = useState(false);
  const shown = new Set(visible);

  return (
    <div className="file-picker" onClick={e => e.stopPropagation()}>
      <button
        className={`file-picker-button${open ? ' file-picker-button--open' : ''}`}
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
      >
        📄 Files{shown.size > 0 ? ` · ${shown.size}` : ''}
      </button>
      {open && (
        <div className="file-picker-menu" role="group" aria-label="Files to show">
          <div className="file-picker-menu-head">
            <span>Show files</span>
            {shown.size > 0 && (
              <button className="file-picker-clear" onClick={onClear}>Hide all</button>
            )}
          </div>
          {files.map(file => (
            <button
              key={file.filename}
              className={`file-picker-item${shown.has(file.filename) ? ' file-picker-item--on' : ''}`}
              onClick={() => onToggle(file.filename)}
              aria-pressed={shown.has(file.filename)}
            >
              <span className="file-picker-check">{shown.has(file.filename) ? '✓' : ''}</span>
              <span className="file-picker-name">{file.filename}</span>
              <span className="file-picker-side">{file.side}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
