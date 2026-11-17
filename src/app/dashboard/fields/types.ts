// How a slide type's inputs are described.
//
// Every form in the dashboard is rendered from one of these descriptions rather
// than written by hand, so a slide type that gains a field needs one line here
// instead of a new component. `group` nests, which is what covers the awkward
// slides: pipeline stages holding their own lists, strategies holding points,
// agenda entries holding sub-lines.

export type FieldKind =
  | 'text'      // one line
  | 'long'      // a paragraph
  | 'code'      // monospace, keeps its line breaks
  | 'number'
  | 'toggle'
  | 'choice'    // a fixed set of values
  | 'emoji'
  | 'image'     // a path under public/, with a browser when running locally
  | 'lines'     // a list of single-line strings
  | 'group'     // a list of objects, each with its own fields
  | 'cards'     // like group, plus the per-card "lights up" toggle
  | 'imageRef'; // pick one of this slide's own images by its label

export interface FieldBase {
  key: string;
  label: string;
  /** Shown under the input. Say what the field does, in plain words. */
  help?: string;
  required?: boolean;
  /** Hide the field unless this is true of the object being edited. */
  showIf?: (value: Record<string, unknown>) => boolean;
}

export type Field =
  | (FieldBase & { kind: 'text' | 'long' | 'code' | 'emoji' | 'image' })
  | (FieldBase & { kind: 'number'; min?: number; max?: number })
  | (FieldBase & { kind: 'toggle' })
  | (FieldBase & { kind: 'choice'; options: Array<{ value: string | number; label: string }> })
  | (FieldBase & { kind: 'lines'; itemLabel: string })
  | (FieldBase & { kind: 'group' | 'cards'; itemLabel: string; fields: Field[] })
  | (FieldBase & { kind: 'imageRef'; from: string });

/** Everything the dashboard needs to know about one slide type. */
export interface SlideSpec {
  /** What this slide is called in the picker, in plain words. */
  label: string;
  /** Which heading it sits under in the "add a slide" menu. */
  group: 'Structure' | 'Text' | 'Questions' | 'Pictures and video' | 'Tables and cards' | 'Diagrams' | 'Code';
  /** One line on when to reach for it. */
  blurb: string;
  fields: Field[];
  /** A new slide of this type starts out like this. */
  defaults: Record<string, unknown>;
}

/** The entrance animation, offered on most slides. */
export const DIRECTION_FIELD: Field = {
  kind: 'choice',
  key: 'direction',
  label: 'How it arrives',
  help: 'Leave on "slide up" unless you want this one to stand out.',
  options: [
    { value: 'up', label: 'Slides up (default)' },
    { value: 'left', label: 'From the left' },
    { value: 'right', label: 'From the right' },
    { value: 'scale', label: 'Grows in' },
    { value: 'bounce', label: 'Bounces in' },
  ],
};

/** Fields every slide carries, shown in an "advanced" drawer rather than inline. */
export const BASE_FIELDS: Field[] = [
  {
    kind: 'text',
    key: 'section',
    label: 'Section name',
    help: 'Optional. Used for the progress rail, not shown on the slide.',
  },
  {
    kind: 'group',
    key: 'dock',
    label: 'Pin a file beside the deck',
    itemLabel: 'Pinned rail',
    help: 'Rare. The file stays on screen while later slides scroll past it.',
    fields: [
      {
        kind: 'choice', key: 'side', label: 'Which side', options: [
          { value: 'left', label: 'Left' },
          { value: 'right', label: 'Right' },
        ],
      },
      { kind: 'text', key: 'label', label: 'Rail heading' },
      {
        kind: 'group', key: 'files', label: 'Files on the rail', itemLabel: 'File', fields: [
          { kind: 'text', key: 'filename', label: 'File name', required: true },
          { kind: 'code', key: 'code', label: 'Contents', required: true },
        ],
      },
    ],
  },
  {
    kind: 'choice',
    key: 'dockClear',
    label: 'Clear a pinned file',
    help: 'Removes a rail pinned by an earlier slide.',
    options: [
      { value: '', label: 'Leave pinned files alone' },
      { value: 'left', label: 'Clear the left rail' },
      { value: 'right', label: 'Clear the right rail' },
      { value: 'both', label: 'Clear both rails' },
    ],
  },
];
