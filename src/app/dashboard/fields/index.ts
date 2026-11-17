import type { SlideSpec } from './types';
import { TEXT_SLIDE_SPECS } from './text-slides';
import { MEDIA_SLIDE_SPECS } from './media-slides';
import { STRUCTURED_SLIDE_SPECS } from './structured-slides';

/** Every slide type the dashboard can edit, keyed by its type name. */
export const SLIDE_SPECS: Record<string, SlideSpec> = {
  ...TEXT_SLIDE_SPECS,
  ...MEDIA_SLIDE_SPECS,
  ...STRUCTURED_SLIDE_SPECS,
};

/** The order the headings appear in when adding a slide. */
export const GROUP_ORDER: SlideSpec['group'][] = [
  'Structure',
  'Text',
  'Questions',
  'Pictures and video',
  'Tables and cards',
  'Diagrams',
  'Code',
];

/** Slide types under each heading, for the add menu. */
export function slideTypesByGroup(): Array<{ group: string; types: Array<{ type: string; spec: SlideSpec }> }> {
  return GROUP_ORDER.map(group => ({
    group,
    types: Object.entries(SLIDE_SPECS)
      .filter(([, spec]) => spec.group === group)
      .map(([type, spec]) => ({ type, spec })),
  })).filter(g => g.types.length > 0);
}

export function specFor(type: string): SlideSpec | undefined {
  return SLIDE_SPECS[type];
}

export * from './types';
