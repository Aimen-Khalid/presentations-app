import { useMemo } from 'react';
import type { Slide } from '../types/presentation';

export type DockedFile = {
  filename: string;
  code: string;
  side: 'left' | 'right';
  label?: string;
};

export type DockedFilesState = {
  /** Every file introduced so far, in the order it first appeared. */
  library: DockedFile[];
  byName: Map<string, DockedFile>;
  /** Which files the slides themselves want on screen right now, sorted. */
  autoVisible: string[];
};

// Derives the file state by folding over everything revealed so far, so it is a
// pure function of the current step — no drift, and it survives re-renders.
// `library` keeps files after they are cleared, which is what lets the picker
// bring them back later.
export function useDockedFiles(slides: Slide[], slideStarts: number[], step: number): DockedFilesState {
  return useMemo(() => {
    const library: DockedFile[] = [];
    const byName = new Map<string, DockedFile>();
    const active: Record<'left' | 'right', string[]> = { left: [], right: [] };

    for (let i = 0; i < slides.length; i++) {
      if (slideStarts[i] > step) break;
      const { dock, dockClear } = slides[i];

      if (dockClear === 'both') { active.left = []; active.right = []; }
      else if (dockClear) active[dockClear] = [];

      if (dock) {
        const names: string[] = [];
        for (const file of dock.files) {
          const entry: DockedFile = { ...file, side: dock.side, label: dock.label };
          const existing = byName.get(file.filename);
          if (existing) Object.assign(existing, entry);
          else { byName.set(file.filename, entry); library.push(entry); }
          names.push(file.filename);
        }
        active[dock.side] = names;
      }
    }

    return { library, byName, autoVisible: [...active.left, ...active.right].sort() };
  }, [slides, slideStarts, step]);
}
