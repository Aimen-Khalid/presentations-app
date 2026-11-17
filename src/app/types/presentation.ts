export type Direction = 'up' | 'left' | 'right' | 'scale' | 'bounce';

/** The shape a three-column table takes, wherever one is rendered. */
export type TableSpec = {
  col1: string;
  col2: string;
  col3: string;
  rows: Array<{ pillar: string; missions: string; claudeCode: string }>;
};

// A file pinned to one side of the screen. It stays put while the deck scrolls
// on past it, so a schema can stay readable across several sections. Set on any
// slide: the rail appears when that slide is revealed and persists until a later
// slide replaces it (same side) or clears it.
export type DockSpec = {
  side: 'left' | 'right';
  label?: string;
  files: Array<{ filename: string; code: string }>;
};

export type SlideBase = {
  section?: string;
  dock?: DockSpec;
  dockClear?: 'left' | 'right' | 'both';
};

export type Slide = SlideBase & (
  | { type: 'intro'; eyebrow: string; titleLine1: string; titleLine2: string; version?: string; subtitle: string }
  | { type: 'ending'; eyebrow: string; title: string; subtitle: string; punchline?: string; chips: string[] }
  | { type: 'section-header'; tag: string; heading: string; subheading?: string; showDivider?: boolean; stepReveal?: boolean; direction?: Direction }
  | { type: 'chapter-header'; label?: string; heading: string; direction?: Direction }
  | { type: 'label'; text: string; direction?: Direction }
  // Several lines folded behind one summary, for a whole aside rather than a
  // single caveat.
  | { type: 'collapsible'; summary: string; items: Array<string | { icon?: string; text: string } | { table: TableSpec }>; direction?: Direction }
  // A heading inside a section, for when one section has distinct parts.
  | { type: 'subheading'; text: string; note?: string; direction?: Direction }
  | { type: 'bullet'; icon: string; text: string; direction?: Direction }
  | { type: 'bullet-sub'; text: string; direction?: Direction }
  // `collapsed` hides the text behind a summary the reader can open. For
  // caveats and qualifications that must stay on the record but should not
  // pad the reading path.
  | { type: 'bullet-sub-no'; text: string; collapsed?: string; direction?: Direction }
  | { type: 'question'; text: string; direction?: Direction }
  | { type: 'question-sub'; text: string; direction?: Direction }
  | { type: 'answer'; text: string; variant?: 'yes' | 'needs-work'; big?: boolean; icon?: string; direction?: Direction }
  | { type: 'highlight'; icon: string; text: string; collapsed?: string; direction?: Direction }
  | { type: 'cta'; text: string; direction?: Direction }
  | { type: 'milestone'; icon: string; label: string; text?: string; href?: string; direction?: Direction }
  | { type: 'demo'; text: string; href?: string; direction?: Direction }
  | { type: 'numbered-step'; number: number; icon?: string; text: string; direction?: Direction }
  | { type: 'worlds-title'; icon: string; text: string; direction?: Direction }
  | { type: 'worlds-grid'; yoursHeader: string; yoursSubLabel: string; mineHeader: string; mineSubLabel: string; yourPoints: string[]; myPoints: string[] }
  | { type: 'flow-diagram'; inputs: { icon: string; label: string }[] }
  | { type: 'strategies-reveal'; strategies: Array<{ icon: string; name: string; description: string; points: string[] }> }
  | { type: 'check'; icon: string; title: string; desc: string; badge: 'per-section' | 'whole-doc'; direction?: Direction }
  | { type: 'checks-divider'; text: string; direction?: Direction }
  | { type: 'score'; icon: string; level: 'slightly' | 'moderately' | 'very' | 'exceedingly'; text: string; direction?: Direction }
  | { type: 'demo-video'; direction?: Direction }
  | { type: 'github-hierarchy'; levels: Array<{ icon: string; label: string; description: string }> }
  // A row of model-name chips naming who supports the feature this section covers.
  // Deliberately visually distinct so it reads as a fact panel, not another point.
  | { type: 'supported-by'; models: string[]; note?: string; direction?: Direction }
  | { type: 'image'; src: string; alt: string; caption?: string; direction?: Direction }
  // Two or three images side by side, for before/after pairs and sequences
  // that only make sense compared against each other.
  | { type: 'image-row'; images: Array<{ src: string; alt: string; prompt?: string; caption?: string }>; atOnce?: boolean; maxWidth?: number; direction?: Direction }
  | { type: 'image-swap'; first: { src: string; alt: string; caption?: string }; second: { src: string; alt: string; caption?: string }; firstLabel?: string; secondLabel?: string; direction?: Direction }
  | { type: 'image-compare'; images: Array<{ src: string; alt: string; label: string }>; left?: number; right?: number; caption?: string; zoomable?: boolean; direction?: Direction }
  | { type: 'interleaved-parts'; parts: Array<{ kind: 'text' | 'image'; text?: string; src?: string; alt?: string }>; note?: string; direction?: Direction }
  | { type: 'comparison-table'; col1: string; col2: string; col3: string; collapsed?: string; rows: Array<{ pillar: string; missions: string; claudeCode: string }>; direction?: Direction }
  // A looping GIF or video, for memes and screen recordings. `volume` (0–1) plays
  // it with sound; leave it off for silent.
  | { type: 'media'; src: string; alt: string; caption?: string; maxWidth?: number; volume?: number; trimEnd?: number; speed?: number; direction?: Direction }
  // Two or more clips side by side, played together at the same rate.
  | { type: 'media-row'; items: Array<{ src: string; alt: string; caption?: string }>; caption?: string; speed?: number; volume?: number; direction?: Direction }
  // A passage lifted verbatim from another document, attributed and set apart.
  | { type: 'quote'; source: string; text?: string; items?: Array<{ term?: string; text: string }>; direction?: Direction }
  // Two-part agenda: first click shows `today`, second click adds `next`.
  | { type: 'agenda'; todayLabel: string; today: AgendaItem[]; nextLabel: string; next: AgendaItem[] }
  // Rows of cards. First click shows all of them; if `highlight` is set, the
  // second click lights those up and dims the rest.
  | { type: 'card-grid'; columns?: 2 | 3 | 4 | 5; cards: Array<{ icon?: string; logo?: string; title: string; desc?: string }>; highlight?: number[]; highlightNote?: string }
  // A term-by-term vocabulary table — one row per click.
  | { type: 'vocab-reveal'; termHeader?: string; sayHeader?: string; rows: Array<{ term: string; sayItAs: string }> }
  // A file shown as a file, not as prose.
  | { type: 'code-block'; filename?: string; code: string; note?: string; annotations?: string[]; direction?: Direction }
  // A horizontal pipeline: one stage per click, with a bar underneath marking
  // where the prototype starts existing and keeps rebuilding.
  | {
      type: 'pipeline';
      stages: PipelineStage[];
      prototypeFrom?: number;
      prototypeLabel?: string;
      /** Return path drawn above the rail — the pipeline is not one-way. */
      backLabel?: string;
      legend?: string;
    }
);

export type AgendaItem = { text: string; sub?: string[] };

export type PipelineStage = {
  name: string;
  /** Sub-items listed inside the stage card. */
  items?: string[];
  /** Small caveat printed under the stage. */
  note?: string;
  /** Alternative starting points, for an entry stage. */
  entry?: string[];
  /** Which entry option is highlighted as the tested one. */
  entryTested?: string;
  /** Files this layer produces. Revealed on the second pass along the rail. */
  content?: string[];
  /** Small note printed under the files. */
  contentNote?: string;
};

// Slide types where each click advances one sub-step within the slide.
const MULTI_STEP_TYPES = new Set(['agenda', 'card-grid', 'vocab-reveal', 'pipeline', 'image-row', 'media-row', 'interleaved-parts', 'image-swap']);

// A slide of a multi-step type still walks one sub-step per click — unless it has
// been collapsed to a single step (an image-row marked atOnce, say). Checking the
// type name alone would leave the reveal stopping on a slide with nothing left to
// reveal, so every walk asks for the real count.
function isMultiStep(slide: Slide): boolean {
  return MULTI_STEP_TYPES.has(slide.type) && slideStepCount(slide) > 1;
}

export interface Presentation {
  slug: string;
  tag: string;
  title: string;
  description: string;
  emoji: string;
  author: string;
  theme?: 'cream' | 'dark';
  /** When the deck was last saved, as an ISO date. Newest decks list first. */
  updatedAt?: string;
  slides: Slide[];
}

export function slideStepCount(slide: Slide): number {
  if (slide.type === 'worlds-grid') return 1 + slide.yourPoints.length + slide.myPoints.length;
  if (slide.type === 'flow-diagram') return 3;
  if (slide.type === 'strategies-reveal') return 1 + slide.strategies.reduce((sum, s) => sum + s.points.length, 0);
  if (slide.type === 'github-hierarchy') return slide.levels.length;
  if (slide.type === 'agenda') return 2;
  if (slide.type === 'card-grid') return slide.highlight?.length ? 2 : 1;
  if (slide.type === 'vocab-reveal') return slide.rows.length;
  // One click per image, so a before/after pair does not land at once — unless
  // the row is marked atOnce, for a set the audience has already seen the point of.
  if (slide.type === 'image-row') return slide.atOnce ? 1 : slide.images.length;
  // One click per clip, so two recordings do not start playing at the same moment.
  if (slide.type === 'media-row') return slide.items.length;
  // Two steps: the first picture, then the same frame holding the second.
  if (slide.type === 'image-swap') return 2;
  // One click per part, so the response arrives in the order the model produced it.
  if (slide.type === 'interleaved-parts') return slide.parts.length;
  // Two passes: one click per stage to lay out the rail, then one click per layer
  // (everything but the entry stage) to fill in the files each layer produces.
  if (slide.type === 'pipeline') return slide.stages.length * 2 - 1;
  return 1;
}

export function computeSlideStarts(slides: Slide[]): number[] {
  const starts: number[] = [];
  let n = 0;
  for (const s of slides) { starts.push(n); n += slideStepCount(s); }
  return starts;
}

export function totalSteps(slides: Slide[]): number {
  return slides.reduce((sum, s) => sum + slideStepCount(s), 0);
}

/**
 * How many clicks it actually takes to get through the deck, which is not the
 * same as how many reveal steps it holds: a section that arrives all at once
 * costs one click however many lines are in it. Walks the same path a presenter
 * would, so the number moves when a section's reveal setting changes.
 */
export function clicksToPresent(slides: Slide[]): number {
  if (slides.length === 0) return 0;
  const starts = computeSlideStarts(slides);
  const last = totalSteps(slides) - 1;
  let step = 0;
  let clicks = 0;
  // computeNextStep always moves forward or stays put, and the step count caps
  // the walk, so this cannot run away even on a deck shaped oddly.
  while (step < last && clicks <= last) {
    const next = computeNextStep(step, slides, starts);
    if (next <= step) break;
    step = next;
    clicks += 1;
  }
  return clicks;
}

const QA_TYPES = new Set(['question', 'question-sub', 'answer']);
const BOUNDARY_TYPES = new Set(['section-header', 'ending', 'intro', 'chapter-header']);

// Returns the step to jump to when the user clicks.
// Regular sections: jump to the last step of the whole section (everything appears at once).
// Q&A sequences (question / question-sub / answer): one slide revealed per click.
// Strategies-reveal: jump to the end of the next strategy's points, one strategy per click.
export function computeNextStep(step: number, slides: Slide[], slideStarts: number[]): number {
  // Find which slide we're currently in
  let currentIdx = 0;
  for (let i = 0; i < slides.length; i++) {
    if (slideStarts[i] <= step) currentIdx = i;
  }

  const current = slides[currentIdx];
  const currentStart = slideStarts[currentIdx];

  // If the next slide is part of a Q&A sequence, reveal only that one slide.
  if (currentIdx + 1 < slides.length && QA_TYPES.has(slides[currentIdx + 1].type)) {
    return slideStarts[currentIdx + 1];
  }

  // A slide sitting directly after intro/ending/chapter-header, before the next real
  // section-header, belongs to no section — reveal it alone on this click instead of
  // letting it get swept into the following section's all-at-once reveal.
  if (currentIdx + 1 < slides.length && current.type !== 'section-header' && BOUNDARY_TYPES.has(current.type) && !BOUNDARY_TYPES.has(slides[currentIdx + 1].type)) {
    return slideStarts[currentIdx + 1];
  }

  // Multi-step slides (agenda, card-grid, vocab-reveal) walk their own sub-steps,
  // one per click, before anything else on the deck moves. Checked ahead of the
  // stepReveal rule so these still work inside a step-revealed section.
  if (isMultiStep(current)) {
    const sub = step - currentStart;
    if (sub < slideStepCount(current) - 1) return currentStart + sub + 1;
    return continueAfter(currentIdx + 1, slides, slideStarts);
  }

  // Inside a section marked stepReveal, each click reveals just the next slide.
  if (currentIdx + 1 < slides.length && isInStepRevealSection(currentIdx, slides)) {
    return slideStarts[currentIdx + 1];
  }

  if (current.type === 'strategies-reveal') {
    const sub = step - currentStart;
    const { strategies } = current;
    const cums: number[] = [];
    let c = 0;
    for (const s of strategies) { cums.push(c); c += s.points.length; }

    // Initial state (just headers) — next click reveals all of the first strategy
    // that actually has points (strategies with none are shown immediately, no click needed).
    if (sub === 0) {
      const firstWithPoints = strategies.findIndex(s => s.points.length > 0);
      if (firstWithPoints !== -1) {
        return currentStart + cums[firstWithPoints] + strategies[firstWithPoints].points.length;
      }
    }

    // Find which strategy just finished and move to the next one that has points
    for (let s = 0; s < strategies.length; s++) {
      if (sub === cums[s] + strategies[s].points.length) {
        const nextWithPoints = strategies.findIndex((st, i) => i > s && st.points.length > 0);
        if (nextWithPoints !== -1) {
          return currentStart + cums[nextWithPoints] + strategies[nextWithPoints].points.length;
        }
        // All strategies done — carry on with whatever follows in this section.
        return continueAfter(currentIdx + 1, slides, slideStarts);
      }
    }
  }

  // Sitting on a section header whose own body has not been revealed yet — which
  // happens whenever the header was reached alone, e.g. straight out of a
  // stepReveal section. Reveal this section before moving to the next one,
  // otherwise the body gets swept into the following section's reveal.
  if (current.type === 'section-header' && currentIdx + 1 < slides.length && !BOUNDARY_TYPES.has(slides[currentIdx + 1].type)) {
    const ownBody = sectionRevealStep(currentIdx, slides, slideStarts);
    if (ownBody > step) return ownBody;
  }

  // For all other cases: jump to the reveal step of the next section
  return nextSectionRevealStep(currentIdx, slides, slideStarts);
}

// Where to land once a multi-step slide has finished walking its own sub-steps.
// If the section still has slides left, reveal those rather than skipping ahead.
function continueAfter(idx: number, slides: Slide[], slideStarts: number[]): number {
  if (idx >= slides.length) return totalSteps(slides) - 1;
  if (BOUNDARY_TYPES.has(slides[idx].type)) return sectionRevealStep(idx, slides, slideStarts);
  if (isInStepRevealSection(idx, slides)) return slideStarts[idx];

  let revealStep = slideStarts[idx];
  for (let i = idx; i < slides.length; i++) {
    const t = slides[i].type;
    if (i > idx && (BOUNDARY_TYPES.has(t) || QA_TYPES.has(t))) break;
    if (isMultiStep(slides[i]) || t === 'strategies-reveal') return slideStarts[i];
    revealStep = slideStarts[i] + slideStepCount(slides[i]) - 1;
  }
  return revealStep;
}

function isInStepRevealSection(idx: number, slides: Slide[]): boolean {
  for (let i = idx; i >= 0; i--) {
    const slide = slides[i];
    if (slide.type === 'section-header') return !!slide.stepReveal;
    if (slide.type === 'ending' || slide.type === 'intro' || slide.type === 'chapter-header') return false;
  }
  return false;
}

function nextSectionRevealStep(currentIdx: number, slides: Slide[], slideStarts: number[]): number {
  for (let i = currentIdx + 1; i < slides.length; i++) {
    if (BOUNDARY_TYPES.has(slides[i].type)) {
      return sectionRevealStep(i, slides, slideStarts);
    }
  }
  return totalSteps(slides) - 1;
}

function sectionRevealStep(sectionIdx: number, slides: Slide[], slideStarts: number[]): number {
  const header = slides[sectionIdx];
  if (header.type === 'chapter-header') {
    return slideStarts[sectionIdx]; // reveal just the chapter title; the section beneath it reveals on the next click
  }
  if (header.type === 'section-header' && header.stepReveal) {
    return slideStarts[sectionIdx] + slideStepCount(header) - 1; // reveal just the header
  }

  let revealStep = slideStarts[sectionIdx];
  for (let i = sectionIdx; i < slides.length; i++) {
    const slide = slides[i];
    const t = slide.type;
    if (i > sectionIdx && BOUNDARY_TYPES.has(t)) break;
    if (t === 'strategies-reveal' || isMultiStep(slides[i])) {
      revealStep = slideStarts[i]; // Show the first sub-step only; clicks handle the rest
      break;
    }
    if (QA_TYPES.has(t)) break; // Q&A sequence — clicks reveal one slide at a time
    revealStep = slideStarts[i] + slideStepCount(slide) - 1;
  }
  return revealStep;
}
