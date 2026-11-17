'use client';
// Holds the deck being edited and nothing else of substance. The panes below are
// each responsible for their own corner; this file is the wiring between them.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { clicksToPresent, slideStepCount } from '../types/presentation';
import { presentations } from '../data';
import DeckToolbar, { type Autosave, type Notice } from './DeckToolbar';
import DeckSettings, { slugProblemFor } from './DeckSettings';
import DeckOutline from './DeckOutline';
import SlideForm from './SlideForm';
import PreviewPane from './PreviewPane';
import { specFor } from './fields';
import { useImageList } from './useImageList';
import {
  toEditorDeck, fromEditorDeck, downloadDeck, parseDeckFile,
  type EditorDeck, type EditorSlide,
} from './deckFile';
import {
  saveDraft, loadDraft, listDrafts, deleteDraft, lastOpenedSlug, renameDraft,
} from './storage';

const AUTOSAVE_MS = 700;

function blankDeck(): EditorDeck {
  return {
    slug: 'untitled-deck',
    tag: 'LabXchange · AI Team',
    title: 'Untitled deck',
    description: '',
    emoji: '📊',
    author: '',
    theme: 'cream',
    slides: [{ ...(specFor('intro')?.defaults ?? {}), type: 'intro' } as EditorSlide],
  };
}

export default function DashboardShell() {
  const [deck, setDeck] = useState<EditorDeck>(blankDeck);
  const [selected, setSelected] = useState(0);
  const [autosave, setAutosave] = useState<Autosave>('idle');
  const [notice, setNotice] = useState<Notice | undefined>(undefined);
  const [drafts, setDrafts] = useState<Array<{ slug: string; title: string; savedAt: string }>>([]);
  const [canWrite, setCanWrite] = useState(false);
  const [ready, setReady] = useState(false);
  const previousSlug = useRef<string>('');
  const images = useImageList();

  // Slugs already used by decks in the repo. Saving over one of those is what we
  // are keeping you away from, so the address box warns while you type.
  const takenSlugs = useMemo(() => presentations.map(p => p.slug), []);
  const slugProblem = slugProblemFor(deck.slug, takenSlugs.filter(s => s !== previousSlug.current));

  const refreshDrafts = useCallback(() => { listDrafts().then(setDrafts); }, []);

  // Pick up where you left off.
  useEffect(() => {
    let live = true;
    (async () => {
      const slug = await lastOpenedSlug();
      const draft = slug ? await loadDraft(slug) : undefined;
      if (live && draft) {
        setDeck(toEditorDeck(draft.deck));
        previousSlug.current = draft.deck.slug;
      }
      if (live) {
        setReady(true);
        refreshDrafts();
      }
    })();
    fetch('/api/dashboard/save')
      .then(r => (r.ok ? r.json() : { canWrite: false }))
      .then(d => { if (live) setCanWrite(!!d.canWrite); })
      .catch(() => { /* Deployed. The save-to-repo button stays hidden. */ });
    return () => { live = false; };
  }, [refreshDrafts]);

  // Autosave, once typing settles.
  useEffect(() => {
    if (!ready) return;
    setAutosave('saving');
    const timer = setTimeout(async () => {
      const presentation = fromEditorDeck(deck);
      await renameDraft(previousSlug.current, presentation);
      previousSlug.current = presentation.slug;
      setAutosave('saved');
      refreshDrafts();
    }, AUTOSAVE_MS);
    return () => clearTimeout(timer);
  }, [deck, ready, refreshDrafts]);

  const slides = deck.slides;
  const totalClicks = useMemo(() => clicksToPresent(fromEditorDeck(deck).slides), [deck]);

  const selectedStepCount = useMemo(() => {
    const real = fromEditorDeck(deck);
    const slide = real.slides[selected];
    return slide ? slideStepCount(slide) : 1;
  }, [deck, selected]);

  // --- editing ---
  const writeSlides = (next: EditorSlide[]) => setDeck(d => ({ ...d, slides: next }));

  const addSlide = (type: string, at: number) => {
    const spec = specFor(type);
    const slide = { ...(spec?.defaults ?? {}), type } as EditorSlide;
    const index = Math.min(Math.max(at, 0), slides.length);
    writeSlides([...slides.slice(0, index), slide, ...slides.slice(index)]);
    setSelected(index);
  };

  const removeSlide = (i: number) => {
    writeSlides(slides.filter((_, j) => j !== i));
    setSelected(s => Math.max(0, Math.min(s, slides.length - 2)));
  };

  const duplicateSlide = (i: number) => {
    const copy = JSON.parse(JSON.stringify(slides[i])) as EditorSlide;
    writeSlides([...slides.slice(0, i + 1), copy, ...slides.slice(i + 1)]);
    setSelected(i + 1);
  };

  const moveSlide = (from: number, to: number) => {
    const next = [...slides];
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    writeSlides(next);
    setSelected(to);
  };

  const updateSlide = (next: EditorSlide) => writeSlides(slides.map((s, j) => (j === selected ? next : s)));

  // --- opening and saving ---
  const startNew = () => {
    previousSlug.current = '';
    setDeck(blankDeck());
    setSelected(0);
    setNotice({ kind: 'info', message: 'Started a new deck' });
  };

  const openDraft = async (slug: string) => {
    const draft = await loadDraft(slug);
    if (!draft) return setNotice({ kind: 'error', message: 'That draft could not be found' });
    previousSlug.current = draft.deck.slug;
    setDeck(toEditorDeck(draft.deck));
    setSelected(0);
    setNotice({ kind: 'info', message: `Opened ${draft.deck.title}` });
  };

  const copyExisting = (slug: string) => {
    const found = presentations.find(p => p.slug === slug);
    if (!found) return;
    const copy = toEditorDeck(found);
    previousSlug.current = '';
    setDeck({ ...copy, slug: `${found.slug}-copy`, title: `${found.title} (copy)` });
    setSelected(0);
    setNotice({ kind: 'info', message: 'Opened a copy. The original deck is untouched.' });
  };

  const upload = async (file: File) => {
    const text = await file.text();
    const result = parseDeckFile(text);
    if ('error' in result) return setNotice({ kind: 'error', message: result.error });
    previousSlug.current = '';
    setDeck(toEditorDeck(result.deck));
    setSelected(0);
    setNotice({ kind: 'info', message: `Opened ${result.deck.title} from a file` });
  };

  const saveToRepo = async () => {
    if (slugProblem) return setNotice({ kind: 'error', message: slugProblem });
    setNotice({ kind: 'info', message: 'Writing into the repo…' });
    try {
      const res = await fetch('/api/dashboard/save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ deck: fromEditorDeck(deck) }),
      });
      const data = await res.json();
      if (!res.ok) return setNotice({ kind: 'error', message: data.error ?? 'That did not save.' });
      setNotice({ kind: 'ok', message: `Written to ${data.file} and live at /${deck.slug}.` });
    } catch {
      setNotice({ kind: 'error', message: 'Could not reach the dev server to save.' });
    }
  };

  return (
    <div className="dash">
      <DeckToolbar
        slideCount={slides.length}
        totalClicks={totalClicks}
        drafts={drafts}
        existing={presentations.map(p => ({ slug: p.slug, title: p.title }))}
        canWrite={canWrite}
        autosave={autosave}
        notice={notice}
        onNew={startNew}
        onOpenDraft={openDraft}
        onCopyExisting={copyExisting}
        onDeleteDraft={slug => { deleteDraft(slug).then(refreshDrafts); }}
        onDownload={() => downloadDeck(fromEditorDeck(deck))}
        onUpload={upload}
        onSaveToRepo={saveToRepo}
      />

      <DeckSettings deck={deck} onChange={setDeck} slugProblem={slugProblem} />

      <div className="dash-panes">
        <aside className="dash-pane dash-pane--outline">
          <DeckOutline
            slides={slides}
            selected={selected}
            onSelect={setSelected}
            onAdd={addSlide}
            onRemove={removeSlide}
            onMove={moveSlide}
            onDuplicate={duplicateSlide}
          />
        </aside>

        <main className="dash-pane dash-pane--preview">
          <PreviewPane deck={deck} focusIndex={selected} />
        </main>

        <aside className="dash-pane dash-pane--form">
          <SlideForm
            slide={slides[selected]}
            index={selected}
            stepCount={selectedStepCount}
            onChange={updateSlide}
            images={images}
          />
        </aside>
      </div>

      <datalist id="dash-image-list">
        {images.map(f => <option key={f} value={f} />)}
      </datalist>
    </div>
  );
}
