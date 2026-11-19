'use client';

import { Component, Fragment, useState, useEffect, useMemo, useRef, type ReactNode } from 'react';
import Link from 'next/link';
import type { DockSpec, Presentation } from '../types/presentation';
import { computeSlideStarts, totalSteps, computeNextStep } from '../types/presentation';
import SlideRenderer from './SlideRenderer';
import DockRail from './DockRail';
import FilePicker from './FilePicker';
import { useDockedFiles } from '../hooks/useDockedFiles';
import { copyText } from '../utils/copyText';
import { specFor } from '../dashboard/fields';
import { assetUrl } from '../utils/assetUrl';

interface Props {
  presentation: Presentation;
  /**
   * Which step to open on. The dashboard preview uses it to land on the slide
   * being edited; a real deck leaves it alone and starts at the beginning.
   */
  startStep?: number;
  /** Developer mode. When set, every element is shown and can be picked and moved. */
  editing?: ShellEditing;
  /** Stable keys for the slides while editing, so inserting one does not remount the rest. */
  slideKeys?: string[];
  /** Shows the developer-mode button and the E shortcut. */
  onToggleEdit?: () => void;
}

export interface ShellEditing {
  selected: number | null;
  onSelect: (i: number) => void;
  /** Ask to add an element so it lands at this position. */
  onInsert: (at: number) => void;
  onMove: (from: number, to: number) => void;
  onDuplicate: (i: number) => void;
  onRemove: (i: number) => void;
  /** Where the next added element will go, to mark it on the page. */
  insertAt?: number | null;
}

const TYPING_TARGETS = new Set(['INPUT', 'TEXTAREA', 'SELECT']);
function isTyping(e: KeyboardEvent): boolean {
  const t = e.target as HTMLElement | null;
  return !!t && (TYPING_TARGETS.has(t.tagName) || t.isContentEditable);
}

// Remembered across reloads so a numbering session survives a hot reload, but
// never on by default: a browser that has never toggled it starts off.
const NUMBERING_KEY = 'presentation:numbering';

export default function PresentationShell({ presentation, startStep = 0, editing, slideKeys, onToggleEdit }: Props) {
  const { slides } = presentation;
  const slideStarts = computeSlideStarts(slides);
  const TOTAL = totalSteps(slides);

  const [step, setStep] = useState(startStep);
  // Developer mode shows the whole deck at once, whatever has been clicked so far.
  const viewStep = editing ? Math.max(0, TOTAL - 1) : step;
  const toggleEditRef = useRef(onToggleEdit);
  toggleEditRef.current = onToggleEdit;

  // Deep links. The URL carries the step as #s<n>, so a link can point at one
  // specific claim rather than at the top of a 280-step deck.
  //
  // Two entry points, both needed: on mount (a link opened in a fresh tab), and
  // on hashchange (the hash edited in the address bar of a tab that already has
  // the deck open — that fires no navigation, so without this the deck would
  // sit still until you pressed Enter a second time and the browser reloaded).
  // replaceState below never fires hashchange, so our own updates cannot loop.
  const hashReadRef = useRef(false);
  useEffect(() => {
    hashReadRef.current = true;
    const timers: number[] = [];

    const goToHash = () => {
      const m = /^#s(\d+)$/.exec(window.location.hash);
      if (!m) return;
      // Clamp: deck edits move step numbers, and a stale link should still land
      // somewhere rather than blowing up.
      const target = Math.min(Math.max(0, Number(m[1])), TOTAL - 1);
      skipScrollRef.current = true;
      setStep(target);

      // Everything above the target has to lay out before its position is
      // known, and images settling afterwards move it again. So land on it,
      // then correct twice as the page finishes.
      //
      // scrollTop rather than scrollIntoView: scrollIntoView does nothing on
      // this page, and html carries scroll-behavior: smooth, which would
      // otherwise animate a 28,000px jump.
      const land = () => {
        const el = document.querySelector(`[data-step="${target}"]`);
        if (!el) return;
        const root = document.documentElement;
        const rect = el.getBoundingClientRect();
        const top = rect.top + root.scrollTop - Math.max(0, (window.innerHeight - rect.height) / 2);
        const prev = root.style.scrollBehavior;
        root.style.scrollBehavior = 'auto';
        root.scrollTop = Math.max(0, top);
        root.style.scrollBehavior = prev;
      };
      requestAnimationFrame(() => requestAnimationFrame(land));
      timers.push(window.setTimeout(land, 250), window.setTimeout(land, 900));
      window.addEventListener('load', land, { once: true });
    };

    goToHash();
    window.addEventListener('hashchange', goToHash);
    return () => {
      window.removeEventListener('hashchange', goToHash);
      timers.forEach(window.clearTimeout);
    };
    // TOTAL is fixed for a given deck, so this runs exactly once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep the hash in step. replaceState, not pushState: clicking through the
  // deck should not fill the back button with 280 entries.
  useEffect(() => {
    if (!hashReadRef.current) return;
    const hash = step === 0 ? ' ' : `#s${step}`;
    if (window.location.hash !== hash.trim()) {
      window.history.replaceState(null, '', step === 0 ? window.location.pathname + window.location.search : hash);
    }
  }, [step]);


  // Every image in the deck, in deck order — so the lightbox can step through
  // the whole set rather than only the slides revealed so far.
  // Paths here stay unprefixed: `advance` matches a rendered src against them
  // with endsWith, and every consumer adds the asset prefix at render time.
  const gallery = useMemo(() => {
    const out: { src: string; alt: string; caption?: string }[] = [];
    for (const slide of slides) {
      if (slide.type === 'image') out.push({ src: slide.src, alt: slide.alt, caption: slide.caption });
      if (slide.type === 'image-row') for (const im of slide.images) out.push({ src: im.src, alt: im.alt, caption: im.caption });
    }
    return out;
  }, [slides]);

  // Clicking a slide image opens it full size instead of advancing. Handled here
  // rather than on the image itself: the whole deck is one click target, so the
  // image click has to be intercepted before it counts as "next".
  const [zoomIndex, setZoomIndex] = useState<number | null>(null);
  const zoomed = zoomIndex === null ? null : gallery[zoomIndex] ?? null;

  const stepZoom = (delta: number) =>
    setZoomIndex(i => (i === null || gallery.length === 0 ? i : (i + delta + gallery.length) % gallery.length));

  const advance = (e: React.MouseEvent) => {
    if (editing) return;
    const img = (e.target as HTMLElement)?.closest?.('.slide-image') as HTMLImageElement | null;
    if (img) {
      const attr = img.getAttribute('src') ?? '';
      const found = gallery.findIndex(g => attr.endsWith(g.src));
      setZoomIndex(found === -1 ? null : found);
      return;
    }
    const selection = window.getSelection();
    if (selection && selection.toString().length > 0) return;
    setStep(s => Math.min(computeNextStep(s, slides, slideStarts), TOTAL - 1));
  };

  // Reveal-all jumps the step counter to the end so every slide is on screen at
  // once, for skipping ahead to a later section without clicking through the
  // whole deck. It deliberately leaves the scroll position alone — you stay
  // where you were and scroll to whatever you were looking for.
  const skipScrollRef = useRef(false);
  const atEnd = step >= TOTAL - 1;
  const toggleRevealAll = () => {
    if (atEnd) {
      setStep(0);
      return;
    }
    skipScrollRef.current = true;
    setStep(TOTAL - 1);
  };

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setZoomIndex(null);
      if (e.key === 'ArrowRight') { e.preventDefault(); stepZoom(1); }
      if (e.key === 'ArrowLeft')  { e.preventDefault(); stepZoom(-1); }
    };
    window.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [zoomed, gallery.length]);

  // Numbering mode — an authoring aid. Every top-level slide shows its index in
  // the deck's `slides` array, so a card can be referred to as "142" rather than
  // by quoting its text. Off unless asked for; see numbering.css for the rest.
  //
  // The index, not the step: multi-step slides eat several steps each, so only
  // the index maps back to a position in the data file.
  const [numbering, setNumbering] = useState(false);

  // Read after mount rather than in the initial state, so the server-rendered
  // markup and the first client render agree.
  useEffect(() => {
    try {
      if (window.localStorage.getItem(NUMBERING_KEY) === '1') setNumbering(true);
    } catch { /* storage blocked — stay off */ }
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem(NUMBERING_KEY, numbering ? '1' : '0');
    } catch { /* storage blocked — nothing to remember */ }
  }, [numbering]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      // Typing in a form (developer mode, the dashboard) must not drive the deck.
      if (isTyping(e)) return;
      if ((e.key === 'e' || e.key === 'E') && !e.metaKey && !e.ctrlKey && toggleEditRef.current) {
        toggleEditRef.current();
        return;
      }
      if (e.key === 'Escape') setMenuOpen(false);
      else if ((e.key === 'c' || e.key === 'C') && !e.metaKey && !e.ctrlKey) setMenuOpen(o => !o);
      else if ((e.key === 'n' || e.key === 'N') && !e.metaKey && !e.ctrlKey) setNumbering(v => !v);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const [darkMode, setDarkMode] = useState(presentation.theme !== 'cream');
  // Follow the deck's theme when it changes, which developer mode can do.
  useEffect(() => { setDarkMode(presentation.theme !== 'cream'); }, [presentation.theme]);

  useEffect(() => {
    if (darkMode) {
      document.body.classList.add('theme-dark');
      return () => { document.body.classList.remove('theme-dark'); };
    }
  }, [darkMode]);

  useEffect(() => {
    if (skipScrollRef.current || editing) {
      skipScrollRef.current = false;
      return;
    }
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const el = document.querySelector(`[data-step="${step}"]`);
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    });
  }, [step]);

  const progress = Math.round((viewStep / Math.max(1, TOTAL - 1)) * 100);

  // Every section start, so the progress bar can be dragged to jump straight to
  // one. Snapping to these means you always land on a section boundary rather
  // than halfway through a half-revealed section.
  const markers = useMemo(() => {
    const out: { step: number; label: string; pct: number; kind: 'edge' | 'chapter' | 'section'; sub?: string }[] = [];
    slides.forEach((slide, i) => {
      let label: string | null = null;
      let kind: 'edge' | 'chapter' | 'section' = 'section';
      let sub: string | undefined;
      if (slide.type === 'intro') { label = 'Start'; kind = 'edge'; }
      else if (slide.type === 'chapter-header') { label = slide.heading; kind = 'chapter'; }
      else if (slide.type === 'section-header') { label = slide.tag || slide.heading; sub = slide.tag ? slide.heading : undefined; }
      else if (slide.type === 'ending') { label = 'End'; kind = 'edge'; }
      if (label === null) return;
      out.push({ step: slideStarts[i], label, pct: (slideStarts[i] / (TOTAL - 1)) * 100, kind, sub });
    });
    return out;
  }, [slides, slideStarts, TOTAL]);

  // Contents overlay. At nearly 300 steps and 39 sections, scrubbing is not
  // enough on its own — you need to be able to see the whole shape and pick.
  const [menuOpen, setMenuOpen] = useState(false);

  // Copying the address bar works too, but nobody thinks to. A button makes the
  // deep link a feature rather than a thing you have to notice.
  const [copied, setCopied] = useState(false);
  const copyLink = async () => {
    const url = window.location.origin + window.location.pathname + (step === 0 ? '' : `#s${step}`);
    if (!(await copyText(url))) return;
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  const jumpTo = (target: number) => {
    skipScrollRef.current = true;
    setStep(target);
    setMenuOpen(false);
    requestAnimationFrame(() => {
      const el = document.querySelector('[data-step="' + target + '"]');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });
  };

  const trackRef = useRef<HTMLDivElement | null>(null);
  const [scrubbing, setScrubbing] = useState(false);
  const [scrubLabel, setScrubLabel] = useState<{ label: string; pct: number } | null>(null);

  // Pick the section start nearest the pointer, so a rough drag still lands
  // somewhere sensible.
  const markerAt = (clientX: number) => {
    const rect = trackRef.current?.getBoundingClientRect();
    if (!rect || markers.length === 0) return null;
    const pct = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width)) * 100;
    return markers.reduce((best, m) => (Math.abs(m.pct - pct) < Math.abs(best.pct - pct) ? m : best), markers[0]);
  };

  const scrubTo = (clientX: number, skipScroll: boolean) => {
    const m = markerAt(clientX);
    if (!m) return;
    if (skipScroll) skipScrollRef.current = true;
    setScrubLabel({ label: m.label, pct: m.pct });
    setStep(m.step);
  };

  useEffect(() => {
    if (!scrubbing) return;
    const move = (e: PointerEvent) => scrubTo(e.clientX, true);
    const up = (e: PointerEvent) => {
      scrubTo(e.clientX, true);
      setScrubbing(false);
      setScrubLabel(null);
      // Jump to wherever the drag ended, once, rather than on every move.
      requestAnimationFrame(() => {
        const el = document.querySelector('[data-step="' + (markerAt(e.clientX)?.step ?? 0) + '"]');
        if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      });
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    return () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
    };
  }, [scrubbing, markers]);

  const currentSection = useMemo(() => {
    let section: string | undefined;
    for (let i = 0; i < slides.length; i++) {
      if (slideStarts[i] > step) break;
      if (slides[i].section) section = slides[i].section;
    }
    return section;
  }, [slides, slideStarts, step]);

  // The slides propose which files should be on screen; the picker can override.
  // Reaching a section that docks or clears files resets to that section's choice,
  // so a manual override never silently outlives the section it was made in.
  const { library, byName, autoVisible } = useDockedFiles(slides, slideStarts, viewStep);
  const [visible, setVisible] = useState<string[]>([]);
  const autoKey = autoVisible.join('|');
  useEffect(() => { setVisible(autoVisible); }, [autoKey]);

  const toggleFile = (filename: string) =>
    setVisible(v => v.includes(filename) ? v.filter(n => n !== filename) : [...v, filename]);

  const docks = useMemo(() => {
    const order = new Map(library.map((f, i) => [f.filename, i]));
    const sides: { left?: DockSpec; right?: DockSpec } = {};
    for (const name of [...visible].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0))) {
      const file = byName.get(name);
      if (!file) continue;
      const rail = sides[file.side] ??= { side: file.side, label: file.label, files: [] };
      rail.files.push({ filename: file.filename, code: file.code });
    }
    return sides;
  }, [visible, byName, library]);

  const rootClasses = [
    'presentation',
    docks.left ? 'presentation--dock-left' : '',
    docks.right ? 'presentation--dock-right' : '',
    numbering ? 'presentation--numbering' : '',
    editing ? 'presentation--editing' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={rootClasses} onClick={advance}>
      {docks.left && <DockRail spec={docks.left} />}
      {docks.right && <DockRail spec={docks.right} />}
      {library.length > 0 && (
        <FilePicker
          files={library}
          visible={visible}
          onToggle={toggleFile}
          onClear={() => setVisible([])}
        />
      )}
      <Link href="/" className="back-link" onClick={e => e.stopPropagation()}>← All presentations</Link>
      {/* Icon-only until hovered or focused, so they sit out of the way of the
          slide behind them. The label is always in the DOM for screen readers. */}
      <div className="corner-controls">
        {onToggleEdit && (
          <button
            className={`corner-btn${editing ? ' corner-btn--open' : ''}`}
            onClick={e => { e.stopPropagation(); onToggleEdit(); }}
            aria-pressed={!!editing}
            aria-label={editing ? 'Leave developer mode' : 'Open developer mode to edit this deck'}
            title="Add, edit and rearrange elements (press E)"
          >
            <span className="corner-icon" aria-hidden="true">✎</span>
            <span className="corner-label">{editing ? 'Editing' : 'Edit'}</span>
          </button>
        )}
        <button
          className="corner-btn"
          onClick={e => { e.stopPropagation(); setMenuOpen(o => !o); }}
          aria-label="Open the contents menu"
          title="Jump to a section (press C)"
        >
          <span className="corner-icon" aria-hidden="true">☰</span>
          <span className="corner-label">Contents</span>
        </button>
        <button
          className="corner-btn"
          onClick={e => { e.stopPropagation(); toggleRevealAll(); }}
          aria-label={atEnd ? 'Collapse back to the first slide' : 'Reveal every slide at once'}
          title={atEnd ? 'Collapse back to the start' : 'Show every slide at once, then scroll to the part you want'}
        >
          <span className="corner-icon" aria-hidden="true">{atEnd ? '↺' : '⤓'}</span>
          <span className="corner-label">{atEnd ? 'Back to start' : 'Reveal all'}</span>
        </button>
        <button
          // While it says "Copied" the label stays out, so the confirmation is
          // readable without the pointer parked on the button.
          className={`corner-btn${copied ? ' corner-btn--open' : ''}`}
          onClick={e => { e.stopPropagation(); copyLink(); }}
          aria-label="Copy a link to this exact slide"
          title="Copy a link that opens the deck at this slide"
        >
          <span className="corner-icon" aria-hidden="true">{copied ? '\u2713' : '\u{1F517}'}</span>
          <span className="corner-label">{copied ? 'Copied' : 'Link'}</span>
        </button>
        <button
          className="corner-btn"
          onClick={e => { e.stopPropagation(); setDarkMode(d => !d); }}
          aria-label={darkMode ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          <span className="corner-icon" aria-hidden="true">{darkMode ? '☀️' : '🌙'}</span>
          <span className="corner-label">{darkMode ? 'Light' : 'Dark'}</span>
        </button>
        <button
          className={`corner-btn${numbering ? ' corner-btn--open' : ''}`}
          onClick={e => { e.stopPropagation(); setNumbering(v => !v); }}
          aria-pressed={numbering}
          aria-label={numbering ? 'Hide element numbers' : 'Show element numbers'}
          title="Number every slide and card, for referring to one by number (press N)"
        >
          <span className="corner-icon" aria-hidden="true">#</span>
          <span className="corner-label">{numbering ? 'Numbers on' : 'Numbers'}</span>
        </button>
      </div>
      {menuOpen && (
        <div className="toc-backdrop" onClick={e => { e.stopPropagation(); setMenuOpen(false); }}>
          <nav className="toc-panel" onClick={e => e.stopPropagation()} aria-label="Contents">
            <div className="toc-head">
              <span className="toc-title">Contents</span>
              <button className="toc-close" onClick={() => setMenuOpen(false)} aria-label="Close contents">✕</button>
            </div>
            <ol className="toc-list">
              {markers.map(m => {
                const active = step >= m.step;
                return (
                  <li key={m.step} className={`toc-item toc-item--${m.kind}${active ? ' toc-item--seen' : ''}`}>
                    <button className="toc-link" onClick={() => jumpTo(m.step)}>
                      <span className="toc-label">{m.label}</span>
                      {m.sub && <span className="toc-sub">{m.sub}</span>}
                      <span className="toc-pct">{Math.round(m.pct)}%</span>
                    </button>
                  </li>
                );
              })}
            </ol>
          </nav>
        </div>
      )}
      {currentSection && (
        <div className="section-corner-tag" key={currentSection}>{currentSection}</div>
      )}

      <div
        className={`progress-bar-track${scrubbing ? ' progress-bar-track--scrubbing' : ''}`}
        ref={trackRef}
        role="slider"
        aria-label="Jump to a section"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        onClick={e => e.stopPropagation()}
        onPointerDown={e => { e.stopPropagation(); setScrubbing(true); scrubTo(e.clientX, true); }}
      >
        <div className="progress-bar-fill" style={{ width: `${progress}%` }} />
        {markers.map((m, i) => (
          <span key={i} className="progress-bar-tick" style={{ left: `${m.pct}%` }} />
        ))}
        {scrubLabel && (
          <span className="progress-bar-scrub-label" style={{ left: `${scrubLabel.pct}%` }}>
            {scrubLabel.label}
          </span>
        )}
      </div>

      {zoomed && (
        <div
          className="lightbox"
          role="dialog"
          aria-modal="true"
          aria-label={zoomed.alt || 'Enlarged image'}
          onClick={e => { e.stopPropagation(); setZoomIndex(null); }}
        >
          <button
            className="lightbox-close"
            onClick={e => { e.stopPropagation(); setZoomIndex(null); }}
            aria-label="Close enlarged image"
          >
            ✕
          </button>

          {gallery.length > 1 && (
            <button
              className="lightbox-nav lightbox-nav--prev"
              onClick={e => { e.stopPropagation(); stepZoom(-1); }}
              aria-label="Previous image"
            >
              ‹
            </button>
          )}

          <figure className="lightbox-figure" onClick={e => e.stopPropagation()}>
            <img className="lightbox-image" src={assetUrl(zoomed.src)} alt={zoomed.alt} />
            {(zoomed.caption || gallery.length > 1) && (
              <figcaption className="lightbox-caption">
                {zoomed.caption && <span>{zoomed.caption}</span>}
                {gallery.length > 1 && (
                  <span className="lightbox-counter">{(zoomIndex ?? 0) + 1} / {gallery.length}</span>
                )}
              </figcaption>
            )}
          </figure>

          {gallery.length > 1 && (
            <button
              className="lightbox-nav lightbox-nav--next"
              onClick={e => { e.stopPropagation(); stepZoom(1); }}
              aria-label="Next image"
            >
              ›
            </button>
          )}

          {gallery.length > 1 && (
            <div className="lightbox-strip" onClick={e => e.stopPropagation()}>
              {gallery.map((g, i) => (
                <button
                  key={g.src + i}
                  className={`lightbox-thumb${i === zoomIndex ? ' lightbox-thumb--current' : ''}`}
                  onClick={() => setZoomIndex(i)}
                  aria-label={`Show image ${i + 1}: ${g.alt}`}
                  aria-current={i === zoomIndex}
                  ref={i === zoomIndex ? (el => el?.scrollIntoView({ block: 'nearest', inline: 'center' })) : undefined}
                >
                  <img src={assetUrl(g.src)} alt="" loading="lazy" />
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="content-wrap">
        {editing && slides.length === 0 && (
          <div className="edit-empty">
            <p>This deck has no elements yet.</p>
            <button type="button" className="edit-empty-add" onClick={e => { e.stopPropagation(); editing.onInsert(0); }}>
              + Add the first element
            </button>
          </div>
        )}
        {slides.map((slide, i) => {
          const slideStart = slideStarts[i];
          if (viewStep < slideStart) return null;
          const selected = editing?.selected === i;
          return (
            <Fragment key={slideKeys?.[i] ?? i}>
            {editing && <InsertBar at={i} editing={editing} />}
            {/* Wrapped whether or not numbering is on. The wrapper is
                display:contents while off, so it costs the normal deck nothing,
                and leaving it mounted means toggling the mode does not remount
                every slide and replay all the reveal animations. */}
            <div
              className={`slide-number-wrap${editing ? ' slide-edit' : ''}${selected ? ' slide-edit--selected' : ''}`}
              data-slide-index={i}
              style={{ '--slide-n': `"${i}"` } as React.CSSProperties}
              onClick={editing ? (e => { e.stopPropagation(); editing.onSelect(i); }) : undefined}
            >
              {editing && (
                <div className="slide-edit-bar" onClick={e => e.stopPropagation()}>
                  <span className="slide-edit-name">{specFor(slide.type)?.label ?? slide.type}</span>
                  <button type="button" title="Edit this element" onClick={() => editing.onSelect(i)}>✎</button>
                  <button type="button" title="Move up" disabled={i === 0} onClick={() => editing.onMove(i, i - 1)}>↑</button>
                  <button type="button" title="Move down" disabled={i === slides.length - 1} onClick={() => editing.onMove(i, i + 1)}>↓</button>
                  <button type="button" title="Duplicate" onClick={() => editing.onDuplicate(i)}>⧉</button>
                  <button type="button" title="Delete" className="slide-edit-delete" onClick={() => editing.onRemove(i)}>✕</button>
                </div>
              )}
              <button
                className="slide-number"
                onClick={e => { e.stopPropagation(); copyText(String(i)); }}
                tabIndex={numbering ? 0 : -1}
                aria-hidden={!numbering}
                title={`Slide ${i} — ${slide.type}. Click to copy the number.`}
              >
                {i}
              </button>
              <SlideBoundary slide={slide} editing={!!editing}>
                <SlideRenderer slide={slide} slideStart={slideStart} step={viewStep} />
              </SlideBoundary>
            </div>
            {editing && i === slides.length - 1 && <InsertBar at={i + 1} editing={editing} />}
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

/** The + between two elements in developer mode. */
function InsertBar({ at, editing }: { at: number; editing: ShellEditing }) {
  const active = editing.insertAt === at;
  return (
    <div className={`edit-insert${active ? ' edit-insert--active' : ''}`} onClick={e => e.stopPropagation()}>
      <button type="button" onClick={() => editing.onInsert(at)} title="Add an element here">
        <span aria-hidden="true">+</span>
        <span className="edit-insert-label">{active ? 'New element goes here' : 'Add here'}</span>
      </button>
    </div>
  );
}

/**
 * Keeps one broken element from blanking the whole deck. Mostly matters in
 * developer mode, where an element can be half filled in; the deck itself shows
 * nothing for it rather than crashing.
 */
class SlideBoundary extends Component<{ slide: unknown; editing: boolean; children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidUpdate(prev: { slide: unknown }) {
    if (prev.slide !== this.props.slide && this.state.failed) this.setState({ failed: false });
  }
  render() {
    if (!this.state.failed) return this.props.children;
    return this.props.editing
      ? <div className="slide-broken">This element is missing something it needs to show. Fill in its fields in the panel.</div>
      : null;
  }
}
