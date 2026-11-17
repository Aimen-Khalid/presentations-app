'use client';
// Across the very top: which deck you are on, and the three ways out of here.
import { useRef, useState } from 'react';

/** The quiet one: whether the browser copy is up to date. */
export type Autosave = 'idle' | 'saving' | 'saved';

/** The loud one: the result of something you asked for. Stays until replaced. */
export interface Notice {
  kind: 'ok' | 'info' | 'error';
  message: string;
}

interface Props {
  totalClicks: number;
  slideCount: number;
  drafts: Array<{ slug: string; title: string; savedAt: string }>;
  existing: Array<{ slug: string; title: string }>;
  canWrite: boolean;
  autosave: Autosave;
  notice?: Notice;
  onNew: () => void;
  onOpenDraft: (slug: string) => void;
  onCopyExisting: (slug: string) => void;
  onDeleteDraft: (slug: string) => void;
  onDownload: () => void;
  onUpload: (file: File) => void;
  onSaveToRepo: () => void;
}

export default function DeckToolbar(props: Props) {
  const [menu, setMenu] = useState<'none' | 'open'>('none');
  const fileInput = useRef<HTMLInputElement>(null);

  return (
    <header className="dash-toolbar">
      <div className="dash-toolbar-left">
        <h1 className="dash-brand">Deck builder</h1>
        <span className="dash-toolbar-meta">
          {props.slideCount} slides · {props.totalClicks} clicks to present
        </span>
      </div>

      <div className="dash-toolbar-right">
        <button type="button" className="dash-btn" onClick={props.onNew}>New deck</button>

        <div className="dash-menu-wrap">
          <button type="button" className="dash-btn" onClick={() => setMenu(m => (m === 'open' ? 'none' : 'open'))}>
            Open
          </button>
          {menu === 'open' && (
            <div className="dash-menu">
              <h3 className="dash-menu-title">Your drafts</h3>
              {props.drafts.length === 0 && <p className="dash-help">Nothing saved in this browser yet.</p>}
              {props.drafts.map(d => (
                <div key={d.slug} className="dash-menu-row">
                  <button type="button" className="dash-menu-item" onClick={() => { props.onOpenDraft(d.slug); setMenu('none'); }}>
                    <span>{d.title}</span>
                    <span className="dash-menu-when">{when(d.savedAt)}</span>
                  </button>
                  <button type="button" className="dash-remove" title="Forget this draft" onClick={() => props.onDeleteDraft(d.slug)}>✕</button>
                </div>
              ))}

              <h3 className="dash-menu-title">Copy an existing deck</h3>
              <p className="dash-help">Opens a copy under a new address. The original deck is left untouched.</p>
              {props.existing.map(d => (
                <button key={d.slug} type="button" className="dash-menu-item" onClick={() => { props.onCopyExisting(d.slug); setMenu('none'); }}>
                  <span>{d.title}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <button type="button" className="dash-btn" onClick={props.onDownload}>Save to a file</button>

        <button type="button" className="dash-btn" onClick={() => fileInput.current?.click()}>Open a file</button>
        <input
          ref={fileInput}
          type="file"
          accept="application/json,.json"
          className="dash-hidden-file"
          onChange={e => {
            const file = e.target.files?.[0];
            if (file) props.onUpload(file);
            e.target.value = '';
          }}
        />

        {props.canWrite && (
          <button type="button" className="dash-btn dash-btn--primary" onClick={props.onSaveToRepo}>
            Write into the repo
          </button>
        )}

        {props.notice && (
          <span className={`dash-status dash-status--${props.notice.kind}`}>{props.notice.message}</span>
        )}
        <span className="dash-status dash-status--autosave">{autosaveLabel(props.autosave)}</span>
      </div>
    </header>
  );
}

function autosaveLabel(state: Autosave): string {
  if (state === 'saving') return 'Saving…';
  if (state === 'saved') return 'Saved in this browser';
  return '';
}

function when(iso: string): string {
  const then = new Date(iso).getTime();
  const mins = Math.round((Date.now() - then) / 60000);
  if (Number.isNaN(mins)) return '';
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hours = Math.round(mins / 60);
  if (hours < 24) return `${hours} h ago`;
  return `${Math.round(hours / 24)} days ago`;
}
