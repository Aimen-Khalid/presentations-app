'use client';
// The middle pane. This renders the deck through the real PresentationShell, so
// what you see is the deck itself rather than a drawing of it.
//
// The shell is keyed on the deck's shape and the selected slide, so selecting a
// slide reopens the preview on that slide. Editing wording leaves the key alone,
// which means typing does not keep yanking the preview back to the start.
import { useEffect, useMemo, useRef } from 'react';
import PresentationShell from '../components/PresentationShell';
import { computeSlideStarts } from '../types/presentation';
import { fromEditorDeck } from './deckFile';
import type { EditorDeck } from './deckFile';

interface Props {
  deck: EditorDeck;
  focusIndex: number;
}

export default function PreviewPane({ deck, focusIndex }: Props) {
  const presentation = useMemo(() => fromEditorDeck(deck), [deck]);
  const shape = useMemo(() => deck.slides.map(s => s.type).join('|'), [deck.slides]);
  const frameRef = useRef<HTMLDivElement>(null);

  const startStep = useMemo(() => {
    const starts = computeSlideStarts(presentation.slides);
    const i = Math.min(Math.max(focusIndex, 0), presentation.slides.length - 1);
    return starts[i] ?? 0;
  }, [presentation.slides, focusIndex]);

  // The shell scrolls itself with scrollIntoView, which does nothing against a
  // scrolling box that is also the containing block for the deck's fixed
  // elements. So the pane puts its own scroll position where the slide is,
  // the same way the shell does for its contents menu.
  useEffect(() => {
    const frame = frameRef.current;
    if (!frame) return;
    const id = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        const target = frame.querySelector(`[data-step="${startStep}"]`);
        if (!(target instanceof HTMLElement)) return;
        const offset = target.getBoundingClientRect().top - frame.getBoundingClientRect().top;
        const centred = offset + frame.scrollTop - Math.max(0, (frame.clientHeight - target.offsetHeight) / 2);
        frame.scrollTop = Math.max(0, centred);
      });
    });
    return () => cancelAnimationFrame(id);
  }, [startStep, shape]);

  if (presentation.slides.length === 0) {
    return (
      <div className="dash-preview dash-preview--empty">
        <p>The deck appears here as you build it.</p>
      </div>
    );
  }

  return (
    <div className="dash-preview">
      <div className="dash-preview-bar">
        <span className="dash-preview-label">Live deck, opened on slide {focusIndex + 1}</span>
        <a href={`${process.env.NEXT_PUBLIC_ASSET_PREFIX ?? ''}/${deck.slug}`} target="_blank" rel="noreferrer" className="dash-preview-link">
          Open full screen
        </a>
      </div>
      <div className="dash-preview-frame" ref={frameRef}>
        <PresentationShell
          key={`${shape}:${focusIndex}`}
          presentation={presentation}
          startStep={startStep}
        />
      </div>
    </div>
  );
}
