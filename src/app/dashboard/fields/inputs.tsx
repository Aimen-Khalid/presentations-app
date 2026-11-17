'use client';
// One input per field kind. Every form in the dashboard is built out of these,
// driven by the field descriptions, so no slide type has a form of its own.
import { useContext, useState } from 'react';
import { UploadContext } from '../../editor/UploadContext';
import type { Field } from './types';
import { getAt, setAt } from './paths';
import { assetUrl } from '../../utils/assetUrl';

const COMMON_ICONS = ['•', '✅', '❌', '💡', '⚠️', '🎯', '🔑', '📌', '🚀', '🧩', '📊', '🔍', '⚡', '🏁', '👋', '🤖'];

interface Props {
  field: Field;
  value: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
  /** Picture paths found in this deck's own folder. Empty when deployed. */
  images: string[];
}

export function FieldInput({ field, value, onChange, images }: Props) {
  // Developer mode supplies this so picture fields can take an upload.
  const upload = useContext(UploadContext);
  if (field.showIf && !field.showIf(value)) return null;

  const current = getAt(value, field.key);
  const set = (v: unknown) => onChange(setAt(value, field.key, v));
  const id = `f-${field.key.replace(/\./g, '-')}`;

  const label = (
    <label className="dash-label" htmlFor={id}>
      {field.label}
      {field.required && <span className="dash-required" title="Needs filling in">needed</span>}
    </label>
  );
  const help = field.help && <p className="dash-help">{field.help}</p>;

  switch (field.kind) {
    case 'text':
      return (
        <div className="dash-field">
          {label}
          <input id={id} className="dash-input" type="text" value={String(current ?? '')} onChange={e => set(e.target.value)} />
          {help}
        </div>
      );

    case 'long':
      return (
        <div className="dash-field">
          {label}
          <textarea id={id} className="dash-input dash-textarea" rows={3} value={String(current ?? '')} onChange={e => set(e.target.value)} />
          {help}
        </div>
      );

    case 'code':
      return (
        <div className="dash-field">
          {label}
          <textarea id={id} className="dash-input dash-code" rows={8} spellCheck={false} value={String(current ?? '')} onChange={e => set(e.target.value)} />
          {help}
        </div>
      );

    case 'number':
      return (
        <div className="dash-field">
          {label}
          <input
            id={id}
            className="dash-input dash-input--narrow"
            type="number"
            min={field.min}
            max={field.max}
            step="any"
            value={current === undefined || current === null || current === '' ? '' : Number(current)}
            onChange={e => set(e.target.value === '' ? undefined : Number(e.target.value))}
          />
          {help}
        </div>
      );

    case 'toggle':
      return (
        <div className="dash-field dash-field--toggle">
          <label className="dash-toggle">
            <input type="checkbox" checked={!!current} onChange={e => set(e.target.checked)} />
            <span>{field.label}</span>
          </label>
          {help}
        </div>
      );

    case 'choice':
      return (
        <div className="dash-field">
          {label}
          <select id={id} className="dash-input" value={String(current ?? '')} onChange={e => {
            const raw = e.target.value;
            const match = field.options.find(o => String(o.value) === raw);
            set(match ? match.value : raw);
          }}>
            {field.options.map(o => <option key={String(o.value)} value={String(o.value)}>{o.label}</option>)}
          </select>
          {help}
        </div>
      );

    case 'emoji':
      return (
        <div className="dash-field">
          {label}
          <div className="dash-emoji-row">
            <input id={id} className="dash-input dash-input--emoji" type="text" value={String(current ?? '')} onChange={e => set(e.target.value)} />
            <div className="dash-emoji-palette">
              {COMMON_ICONS.map(ic => (
                <button key={ic} type="button" className="dash-emoji-chip" onClick={() => set(ic)} title={`Use ${ic}`}>{ic}</button>
              ))}
            </div>
          </div>
          {help}
        </div>
      );

    case 'image': {
      const path = String(current ?? '');
      const isPicture = /\.(png|jpe?g|gif|webp|svg|avif)$/i.test(path);
      return (
        <div className="dash-field">
          {label}
          <input id={id} className="dash-input" type="text" list="dash-image-list" placeholder="/images/example.png" value={path} onChange={e => set(e.target.value)} />
          {upload && (
            <UploadButton upload={upload} onUploaded={set} />
          )}
          {isPicture && (path.startsWith('/') || /^https?:/.test(path)) && (
            <img className="dash-thumb" src={assetUrl(path)} alt="" />
          )}
          {help}
          {!upload && images.length === 0 && <p className="dash-help">Type the path, starting with a slash. The list of files you already have only loads when the dashboard runs on your own computer.</p>}
          {upload && <p className="dash-help">Upload a file, or type a path in this repo (starting with a slash) or a full web address.</p>}
        </div>
      );
    }

    case 'imageRef': {
      const siblings = (getAt(value, field.from) as Array<{ label?: string; alt?: string }>) ?? [];
      return (
        <div className="dash-field">
          {label}
          <select id={id} className="dash-input" value={Number(current ?? 0)} onChange={e => set(Number(e.target.value))}>
            {siblings.length === 0 && <option value={0}>Add some pictures first</option>}
            {siblings.map((s, i) => (
              <option key={i} value={i}>{s.label || s.alt || `Picture ${i + 1}`}</option>
            ))}
          </select>
          {help}
        </div>
      );
    }

    case 'lines':
      return <LinesInput field={field} value={value} onChange={onChange} />;

    case 'group':
    case 'cards':
      return <GroupInput field={field} value={value} onChange={onChange} images={images} />;

    default:
      return null;
  }
}

/** A list of single-line strings. */
function LinesInput({ field, value, onChange }: Omit<Props, 'images'>) {
  if (field.kind !== 'lines') return null;
  const items = ((getAt(value, field.key) as string[]) ?? []);
  const write = (next: string[]) => onChange(setAt(value, field.key, next));

  return (
    <div className="dash-field">
      <span className="dash-label">{field.label}</span>
      {field.help && <p className="dash-help">{field.help}</p>}
      <ol className="dash-list">
        {items.map((item, i) => (
          <li key={i} className="dash-list-row">
            <input
              className="dash-input"
              type="text"
              value={item}
              onChange={e => write(items.map((v, j) => (j === i ? e.target.value : v)))}
            />
            <RowButtons
              onUp={i > 0 ? () => write(move(items, i, i - 1)) : undefined}
              onDown={i < items.length - 1 ? () => write(move(items, i, i + 1)) : undefined}
              onRemove={() => write(items.filter((_, j) => j !== i))}
              what={field.itemLabel}
            />
          </li>
        ))}
      </ol>
      <button type="button" className="dash-add" onClick={() => write([...items, ''])}>
        Add {field.itemLabel.toLowerCase()}
      </button>
    </div>
  );
}

/** A list of objects, each with its own fields. Nests as deep as it needs to. */
function GroupInput({ field, value, onChange, images }: Props) {
  if (field.kind !== 'group' && field.kind !== 'cards') return null;
  const items = ((getAt(value, field.key) as Record<string, unknown>[]) ?? []);
  const write = (next: Record<string, unknown>[]) => onChange(setAt(value, field.key, next));
  const [open, setOpen] = useState<number | undefined>(0);

  const blank = () => {
    const o: Record<string, unknown> = {};
    for (const f of field.fields) {
      if (f.kind === 'choice' && f.options.length) o[f.key] = f.options[0].value;
    }
    return o;
  };

  return (
    <div className="dash-field dash-group">
      <span className="dash-label">{field.label}</span>
      {field.help && <p className="dash-help">{field.help}</p>}
      {items.length === 0 && <p className="dash-empty">Nothing here yet.</p>}

      {items.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={i} className={`dash-card${isOpen ? ' dash-card--open' : ''}`}>
            <div className="dash-card-head">
              <button type="button" className="dash-card-toggle" onClick={() => setOpen(isOpen ? undefined : i)}>
                <span className="dash-card-caret">{isOpen ? '▾' : '▸'}</span>
                {field.itemLabel} {i + 1}
                <span className="dash-card-preview">{summarise(item)}</span>
              </button>
              {field.kind === 'cards' && (
                <label className="dash-toggle dash-toggle--inline" title="Lights up on the second click">
                  <input
                    type="checkbox"
                    checked={!!item._lit}
                    onChange={e => write(items.map((v, j) => (j === i ? { ...v, _lit: e.target.checked } : v)))}
                  />
                  <span>lights up</span>
                </label>
              )}
              <RowButtons
                onUp={i > 0 ? () => write(move(items, i, i - 1)) : undefined}
                onDown={i < items.length - 1 ? () => write(move(items, i, i + 1)) : undefined}
                onRemove={() => write(items.filter((_, j) => j !== i))}
                what={field.itemLabel}
              />
            </div>
            {isOpen && (
              <div className="dash-card-body">
                {field.fields.map(sub => (
                  <FieldInput
                    key={sub.key}
                    field={sub}
                    value={item}
                    images={images}
                    onChange={next => write(items.map((v, j) => (j === i ? next : v)))}
                  />
                ))}
              </div>
            )}
          </div>
        );
      })}

      <button type="button" className="dash-add" onClick={() => { write([...items, blank()]); setOpen(items.length); }}>
        Add {field.itemLabel.toLowerCase()}
      </button>
    </div>
  );
}

function RowButtons({ onUp, onDown, onRemove, what }: { onUp?: () => void; onDown?: () => void; onRemove: () => void; what: string }) {
  return (
    <span className="dash-row-buttons">
      <button type="button" onClick={onUp} disabled={!onUp} title={`Move this ${what.toLowerCase()} up`}>↑</button>
      <button type="button" onClick={onDown} disabled={!onDown} title={`Move this ${what.toLowerCase()} down`}>↓</button>
      <button type="button" className="dash-remove" onClick={onRemove} title={`Remove this ${what.toLowerCase()}`}>✕</button>
    </span>
  );
}

function move<T>(arr: T[], from: number, to: number): T[] {
  const next = [...arr];
  const [item] = next.splice(from, 1);
  next.splice(to, 0, item);
  return next;
}

/** The first bit of text in an item, so a collapsed row is still recognisable. */
function summarise(item: Record<string, unknown>): string {
  for (const key of ['title', 'name', 'text', 'label', 'term', 'pillar', 'filename', 'summary', 'alt', 'src']) {
    const v = item[key];
    if (typeof v === 'string' && v.trim()) return v.length > 44 ? `${v.slice(0, 44)}…` : v;
  }
  return '';
}

function UploadButton({ upload, onUploaded }: { upload: (file: File) => Promise<string>; onUploaded: (path: string) => void }) {
  const [state, setState] = useState<{ busy: boolean; error?: string }>({ busy: false });
  return (
    <div className="dash-upload-row">
      <label className={`dash-btn dash-btn--small${state.busy ? ' dash-btn--busy' : ''}`}>
        {state.busy ? 'Adding…' : 'Upload a file'}
        <input
          type="file"
          accept="image/png,image/jpeg,image/gif,image/webp,image/svg+xml,image/avif,video/mp4,video/webm"
          hidden
          onChange={async e => {
            const file = e.target.files?.[0];
            e.target.value = '';
            if (!file) return;
            setState({ busy: true });
            try {
              onUploaded(await upload(file));
              setState({ busy: false });
            } catch (err) {
              setState({ busy: false, error: err instanceof Error ? err.message : 'That file could not be added.' });
            }
          }}
        />
      </label>
      {state.error && <span className="dash-problem">{state.error}</span>}
    </div>
  );
}
