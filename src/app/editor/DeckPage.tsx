'use client';
// A deck page with developer mode built in.
//
// Normally this just presents the deck. Press E (or the ✎ button) and the whole
// deck is laid out at once with a side panel: pick any element to edit it, add
// new ones anywhere, move or delete them, then Save. Unsaved changes are kept in
// this browser as you go. Saving commits the deck to GitHub (see saveDeck.ts),
// and the site republishes itself about a minute later.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PresentationShell, { type ShellEditing } from '../components/PresentationShell';
import EditorPanel, { type PanelTab, type SaveStatus } from './EditorPanel';
import { UploadContext } from './UploadContext';
import { saveDeck } from './saveDeck';
import { slugProblemFor } from '../dashboard/DeckSettings';
import { toEditorDeck, fromEditorDeck, type EditorDeck, type EditorSlide } from '../dashboard/deckFile';
import { specFor } from '../dashboard/fields';
import { useImageList } from '../dashboard/useImageList';
import { presentations } from '../data';
import { setAssetOverride } from '../utils/assetUrl';
import type { Presentation } from '../types/presentation';
import {
  loadEditorDraft, saveEditorDraft, deleteEditorDraft,
  loadPublished, savePublished, deletePublished, type Uploads,
} from './editorStorage';
import '../dashboard/dashboard.css';
import './editor.css';

const NEW_DRAFT_KEY = '__new';
const AUTOSAVE_MS = 600;
const MAX_UPLOAD_BYTES = 3.5 * 1024 * 1024;
const UPLOAD_TYPES: Record<string, string> = {
  'image/png': 'png', 'image/jpeg': 'jpg', 'image/gif': 'gif', 'image/webp': 'webp',
  'image/svg+xml': 'svg', 'image/avif': 'avif', 'video/mp4': 'mp4', 'video/webm': 'webm',
};
const SLUG_OK = /^[a-z0-9]+(-[a-z0-9]+)*$/;

let keyCounter = 0;
const newKey = () => `el-${++keyCounter}`;

function newSlide(type: string): EditorSlide {
  const defaults = specFor(type)?.defaults ?? {};
  return { ...structuredClone(defaults), type } as EditorSlide;
}

function blankDeck(): Presentation {
  return {
    slug: 'new-deck',
    tag: '',
    title: 'New deck',
    description: '',
    emoji: '📊',
    author: 'Aimen Khalid',
    theme: 'cream',
    slides: [newSlide('intro'), newSlide('ending')] as unknown as Presentation['slides'],
  };
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('That file could not be read.'));
    reader.readAsDataURL(file);
  });
}

function clock(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, { hour: 'numeric', minute: '2-digit', day: 'numeric', month: 'short' });
  } catch {
    return 'earlier';
  }
}

interface Session {
  deck: EditorDeck;
  keys: string[];
}

interface Props {
  /** The deck as built into the site. Absent when making a new deck. */
  built?: Presentation;
}

export default function DeckPage({ built }: Props) {
  const isNew = !built;
  const [shown, setShown] = useState<Presentation>(() => built ?? blankDeck());
  const [session, setSession] = useState<Session | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  const [tab, setTab] = useState<PanelTab>('element');
  const [selected, setSelected] = useState<number | null>(null);
  const [insertAt, setInsertAt] = useState<number | null>(null);
  const [uploads, setUploads] = useState<Uploads>({});
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<SaveStatus>({ kind: 'idle' });
  const [history, setHistory] = useState<Session[]>([]);
  const [restoredFrom, setRestoredFrom] = useState<string | undefined>();
  const [publishing, setPublishing] = useState(false);
  const [waitingDraft, setWaitingDraft] = useState(false);
  const [savedSlug, setSavedSlug] = useState<string | undefined>(built?.slug);
  const images = useImageList();

  const draftKey = savedSlug ?? NEW_DRAFT_KEY;
  const sessionRef = useRef(session);
  sessionRef.current = session;

  // A save from the last minute that the live site has not caught up with yet.
  useEffect(() => {
    if (!built) return;
    let live = true;
    loadPublished(built.slug).then(pub => {
      if (!live || !pub) return;
      if ((pub.deck.updatedAt ?? '') > (built.updatedAt ?? '')) {
        for (const [path, url] of Object.entries(pub.uploads)) setAssetOverride(path, url);
        setShown(pub.deck);
        setPublishing(true);
      } else {
        deletePublished(built.slug);
      }
    });
    loadEditorDraft(built.slug).then(d => { if (live && d) setWaitingDraft(true); });
    return () => { live = false; };
  }, [built]);

  const startSession = useCallback(async () => {
    const draft = await loadEditorDraft(draftKey);
    const base = draft?.deck ?? shown;
    if (draft) {
      for (const [path, url] of Object.entries(draft.uploads)) setAssetOverride(path, url);
      setUploads(draft.uploads);
      setRestoredFrom(clock(draft.savedAt));
      setDirty(true);
    }
    const deck = toEditorDeck(base);
    setSession({ deck, keys: deck.slides.map(newKey) });
    setHistory([]);
    setWaitingDraft(false);
  }, [draftKey, shown]);

  const toggleEdit = useCallback(() => {
    if (panelOpen) {
      setPanelOpen(false);
      return;
    }
    if (!sessionRef.current) startSession();
    setPanelOpen(true);
  }, [panelOpen, startSession]);

  // A new deck opens straight into developer mode, as does ?edit in the address.
  useEffect(() => {
    if (isNew || new URLSearchParams(window.location.search).has('edit')) {
      startSession();
      setPanelOpen(true);
    }
    // Once, on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep unsaved work in this browser as you go.
  useEffect(() => {
    if (!session || !dirty) return;
    const timer = window.setTimeout(() => {
      saveEditorDraft(draftKey, {
        deck: fromEditorDeck(session.deck),
        uploads,
        savedSlug,
        savedAt: new Date().toISOString(),
      });
    }, AUTOSAVE_MS);
    return () => window.clearTimeout(timer);
  }, [session, uploads, dirty, draftKey, savedSlug]);

  // Leaving with unsaved changes is safe (they are kept here), but say so.
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const change = useCallback((next: Session, remember: boolean) => {
    if (remember && sessionRef.current) setHistory(h => [...h.slice(-49), sessionRef.current as Session]);
    setSession(next);
    setDirty(true);
    setStatus(s => (s.kind === 'saved' ? { kind: 'idle' } : s));
  }, []);

  const editing: ShellEditing | undefined = session && panelOpen ? {
    selected,
    insertAt: tab === 'add' ? (insertAt ?? session.deck.slides.length) : null,
    onSelect: i => { setSelected(i); setTab('element'); },
    onInsert: at => { setInsertAt(at); setTab('add'); },
    onMove: (from, to) => {
      if (to < 0 || to >= session.deck.slides.length) return;
      const slides = [...session.deck.slides];
      const keys = [...session.keys];
      const [s] = slides.splice(from, 1);
      const [k] = keys.splice(from, 1);
      slides.splice(to, 0, s);
      keys.splice(to, 0, k);
      change({ deck: { ...session.deck, slides }, keys }, true);
      setSelected(to);
    },
    onDuplicate: i => {
      const slides = [...session.deck.slides];
      const keys = [...session.keys];
      slides.splice(i + 1, 0, structuredClone(slides[i]));
      keys.splice(i + 1, 0, newKey());
      change({ deck: { ...session.deck, slides }, keys }, true);
      setSelected(i + 1);
      setTab('element');
    },
    onRemove: i => {
      const slides = session.deck.slides.filter((_, j) => j !== i);
      const keys = session.keys.filter((_, j) => j !== i);
      change({ deck: { ...session.deck, slides }, keys }, true);
      setSelected(null);
    },
  } : undefined;

  const addElement = (type: string) => {
    if (!session) return;
    const at = Math.min(insertAt ?? (selected !== null ? selected + 1 : session.deck.slides.length), session.deck.slides.length);
    const slides = [...session.deck.slides];
    const keys = [...session.keys];
    slides.splice(at, 0, newSlide(type));
    keys.splice(at, 0, newKey());
    change({ deck: { ...session.deck, slides }, keys }, true);
    setSelected(at);
    setInsertAt(null);
    setTab('element');
    // Bring the new element into view once it has rendered.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      document.querySelector(`[data-slide-index="${at}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }));
  };

  const upload = useCallback(async (file: File): Promise<string> => {
    const ext = UPLOAD_TYPES[file.type];
    if (!ext) throw new Error('Use a PNG, JPG, GIF, WebP, SVG or AVIF picture, or an MP4 or WebM clip.');
    if (file.size > MAX_UPLOAD_BYTES) throw new Error('That file is over 3.5 MB. Use a smaller or compressed copy.');
    const slug = sessionRef.current?.deck.slug ?? '';
    const folder = SLUG_OK.test(slug) ? slug : 'uploads';
    const stem = file.name.replace(/\.[^.]+$/, '').toLowerCase()
      .replace(/[^a-z0-9._-]+/g, '-').replace(/^[^a-z0-9]+|-+$/g, '').slice(0, 60) || 'file';
    let path = `/${folder}/${stem}.${ext}`;
    for (let n = 2; uploads[path]; n++) path = `/${folder}/${stem}-${n}.${ext}`;
    const dataUrl = await readAsDataUrl(file);
    setAssetOverride(path, dataUrl);
    setUploads(u => ({ ...u, [path]: dataUrl }));
    setDirty(true);
    return path;
  }, [uploads]);

  const takenSlugs = useMemo(
    () => presentations.map(p => p.slug).filter(s => s !== savedSlug),
    [savedSlug],
  );
  const slugProblem = session ? slugProblemFor(session.deck.slug, takenSlugs) : undefined;

  const save = async () => {
    if (!session || slugProblem) return;
    setStatus({ kind: 'saving' });
    const deck = fromEditorDeck(session.deck);
    const text = JSON.stringify(deck);
    const used = Object.entries(uploads).filter(([path]) => text.includes(JSON.stringify(path)));
    const files = used.map(([path, dataUrl]) => ({ path: `public${path}`, base64: dataUrl.slice(dataUrl.indexOf(',') + 1) }));

    const result = await saveDeck(deck, { previousSlug: savedSlug, files });
    if (!result.ok) {
      setStatus({ kind: 'error', message: result.error });
      return;
    }

    const saved: Presentation = { ...deck, updatedAt: result.updatedAt };
    const local = process.env.NODE_ENV === 'development';
    if (!local) await savePublished(saved.slug, { deck: saved, uploads: Object.fromEntries(used), savedAt: result.updatedAt });
    if (savedSlug && savedSlug !== saved.slug) await deletePublished(savedSlug);
    await deleteEditorDraft(draftKey);
    if (draftKey !== saved.slug) await deleteEditorDraft(saved.slug);

    const moved = savedSlug !== saved.slug;
    setSavedSlug(saved.slug);
    setShown(saved);
    setUploads({});
    setDirty(false);
    setRestoredFrom(undefined);
    const href = `${process.env.NEXT_PUBLIC_ASSET_PREFIX ?? ''}${result.url}`;
    setStatus({
      kind: 'saved',
      message: (
        <>
          {local ? 'Saved into your repo folder.' : 'Saved and committed to GitHub. The live site updates in about a minute.'}
          {moved && <> The deck lives at <a href={href}>{result.url}</a>{local ? '' : ' once that finishes'}.</>}
        </>
      ),
    });
  };

  const undo = () => {
    const previous = history[history.length - 1];
    if (!previous) return;
    setHistory(h => h.slice(0, -1));
    setSession(previous);
    setSelected(null);
    setDirty(true);
  };

  const discard = async () => {
    await deleteEditorDraft(draftKey);
    const deck = toEditorDeck(shown);
    setSession({ deck, keys: deck.slides.map(newKey) });
    setUploads({});
    setHistory([]);
    setSelected(null);
    setDirty(false);
    setRestoredFrom(undefined);
    setStatus({ kind: 'idle' });
  };

  const presentation = useMemo(() => (session ? fromEditorDeck(session.deck) : shown), [session, shown]);

  return (
    <UploadContext.Provider value={upload}>
      <PresentationShell
        presentation={presentation}
        editing={editing}
        slideKeys={session?.keys}
        onToggleEdit={toggleEdit}
      />

      {session && panelOpen && (
        <EditorPanel
          deck={session.deck}
          tab={tab}
          onTab={t => { setTab(t); if (t !== 'add') setInsertAt(null); }}
          selected={selected}
          insertAt={insertAt ?? (selected !== null ? selected + 1 : session.deck.slides.length)}
          dirty={dirty}
          status={status}
          slugProblem={slugProblem}
          canUndo={history.length > 0}
          restoredFrom={restoredFrom}
          images={images}
          onUpdateSlide={(i, slide) => {
            const slides = [...session.deck.slides];
            slides[i] = slide;
            change({ ...session, deck: { ...session.deck, slides } }, false);
          }}
          onAdd={addElement}
          onDeckChange={next => change({ ...session, deck: { ...next, slides: session.deck.slides } }, false)}
          onSave={save}
          onUndo={undo}
          onDiscard={discard}
          onClose={() => setPanelOpen(false)}
        />
      )}

      {!panelOpen && (dirty || waitingDraft) && (
        <div className="edit-pill" role="status">
          <span>{dirty ? 'You have unsaved changes to this deck.' : 'You left unsaved changes to this deck.'}</span>
          <button type="button" onClick={toggleEdit}>Keep editing</button>
        </div>
      )}
      {!panelOpen && !dirty && !waitingDraft && publishing && (
        <div className="edit-pill edit-pill--quiet" role="status">
          <span>Showing your latest save. Everyone else sees it once publishing finishes, in about a minute.</span>
        </div>
      )}
      <datalist id="dash-image-list">
        {images.map(f => <option key={f} value={f} />)}
      </datalist>
    </UploadContext.Provider>
  );
}
