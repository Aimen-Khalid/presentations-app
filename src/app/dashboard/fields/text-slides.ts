// Field descriptions for the slides that are mostly words: structure, prose,
// and question-and-answer runs.
import type { SlideSpec } from './types';
import { DIRECTION_FIELD } from './types';

export const TEXT_SLIDE_SPECS: Record<string, SlideSpec> = {
  intro: {
    label: 'Opening slide',
    group: 'Structure',
    blurb: 'The title card the deck opens on.',
    fields: [
      { kind: 'text', key: 'eyebrow', label: 'Small line above the title', required: true },
      { kind: 'text', key: 'titleLine1', label: 'Title, first line', required: true },
      { kind: 'text', key: 'titleLine2', label: 'Title, second line', required: true },
      { kind: 'text', key: 'subtitle', label: 'Subtitle', required: true },
      { kind: 'text', key: 'version', label: 'Version label', help: 'Optional, such as "v2".' },
    ],
    defaults: { eyebrow: 'Topic · LabXchange', titleLine1: 'First line,', titleLine2: 'second line.', subtitle: 'What this deck is about.' },
  },

  ending: {
    label: 'Closing slide',
    group: 'Structure',
    blurb: 'The last slide, with a row of chips.',
    fields: [
      { kind: 'text', key: 'eyebrow', label: 'Small line above the title', required: true },
      { kind: 'text', key: 'title', label: 'Title', required: true },
      { kind: 'text', key: 'subtitle', label: 'Subtitle', required: true },
      { kind: 'long', key: 'punchline', label: 'Closing line', help: 'Optional. Lands under the subtitle.' },
      { kind: 'lines', key: 'chips', label: 'Chips', itemLabel: 'Chip', help: 'Short phrases in a row at the bottom.' },
    ],
    defaults: { eyebrow: 'Thanks', title: 'Questions?', subtitle: '', chips: [] },
  },

  'section-header': {
    label: 'Section heading',
    group: 'Structure',
    blurb: 'Starts a new section. This is where you choose how clicks behave.',
    fields: [
      { kind: 'text', key: 'tag', label: 'Small label above the heading', required: true },
      { kind: 'text', key: 'heading', label: 'Heading', required: true },
      { kind: 'text', key: 'subheading', label: 'Subheading', help: 'Optional.' },
      {
        kind: 'toggle', key: 'stepReveal', label: 'Reveal this section one line per click',
        help: 'Off means one click brings the whole section in at once. On means each click adds the next line.',
      },
      { kind: 'toggle', key: 'showDivider', label: 'Draw a line above the heading' },
      DIRECTION_FIELD,
    ],
    defaults: { tag: 'Section', heading: 'Heading', stepReveal: false },
  },

  'chapter-header': {
    label: 'Chapter title',
    group: 'Structure',
    blurb: 'A bigger break than a section, for decks that come in parts.',
    fields: [
      { kind: 'text', key: 'heading', label: 'Heading', required: true },
      { kind: 'text', key: 'label', label: 'Small label above it', help: 'Optional, such as "Part two".' },
      DIRECTION_FIELD,
    ],
    defaults: { heading: 'Chapter' },
  },

  subheading: {
    label: 'Subheading',
    group: 'Structure',
    blurb: 'A heading inside a section, when one section has distinct parts.',
    fields: [
      { kind: 'text', key: 'text', label: 'Text', required: true },
      { kind: 'text', key: 'note', label: 'Note beside it', help: 'Optional.' },
      DIRECTION_FIELD,
    ],
    defaults: { text: 'Subheading' },
  },

  label: {
    label: 'Small label',
    group: 'Structure',
    blurb: 'A short line on its own, for a caption or an aside.',
    fields: [
      { kind: 'text', key: 'text', label: 'Text', required: true },
      DIRECTION_FIELD,
    ],
    defaults: { text: 'Label' },
  },

  'checks-divider': {
    label: 'Divider with words',
    group: 'Structure',
    blurb: 'A labelled line separating two runs of slides.',
    fields: [
      { kind: 'text', key: 'text', label: 'Text', required: true },
      DIRECTION_FIELD,
    ],
    defaults: { text: 'And then' },
  },

  bullet: {
    label: 'Bullet point',
    group: 'Text',
    blurb: 'The workhorse. An emoji and a line of text.',
    fields: [
      { kind: 'emoji', key: 'icon', label: 'Icon', required: true },
      { kind: 'long', key: 'text', label: 'Text', required: true },
      DIRECTION_FIELD,
    ],
    defaults: { icon: '•', text: '' },
  },

  'bullet-sub': {
    label: 'Sub-point',
    group: 'Text',
    blurb: 'Indented under the bullet above it.',
    fields: [
      { kind: 'long', key: 'text', label: 'Text', required: true },
      DIRECTION_FIELD,
    ],
    defaults: { text: '' },
  },

  'bullet-sub-no': {
    label: 'Caveat',
    group: 'Text',
    blurb: 'A qualification. Can be folded away behind a summary line.',
    fields: [
      { kind: 'long', key: 'text', label: 'Text', required: true },
      {
        kind: 'text', key: 'collapsed', label: 'Fold it behind this summary',
        help: 'Leave empty to show the text outright. Fill it in and the reader has to open it.',
      },
      DIRECTION_FIELD,
    ],
    defaults: { text: '' },
  },

  highlight: {
    label: 'Highlighted point',
    group: 'Text',
    blurb: 'A point in a box, for something that should not be skimmed past.',
    fields: [
      { kind: 'emoji', key: 'icon', label: 'Icon', required: true },
      { kind: 'long', key: 'text', label: 'Text', required: true },
      { kind: 'text', key: 'collapsed', label: 'Fold it behind this summary', help: 'Optional.' },
      DIRECTION_FIELD,
    ],
    defaults: { icon: '💡', text: '' },
  },

  collapsible: {
    label: 'Folded aside',
    group: 'Text',
    blurb: 'Several lines, and even a table, folded behind one summary.',
    fields: [
      { kind: 'text', key: 'summary', label: 'Summary line', required: true, help: 'What the reader clicks to open it.' },
      {
        kind: 'group', key: 'items', label: 'What is inside', itemLabel: 'Item',
        fields: [
          {
            kind: 'choice', key: 'kind', label: 'Kind', options: [
              { value: 'paragraph', label: 'A paragraph' },
              { value: 'point', label: 'A point with an icon' },
              { value: 'table', label: 'A three-column table' },
            ],
          },
          { kind: 'long', key: 'text', label: 'Text', showIf: v => v.kind !== 'table' },
          { kind: 'emoji', key: 'icon', label: 'Icon', showIf: v => v.kind === 'point' },
          { kind: 'text', key: 'col1', label: 'First column heading', showIf: v => v.kind === 'table' },
          { kind: 'text', key: 'col2', label: 'Second column heading', showIf: v => v.kind === 'table' },
          { kind: 'text', key: 'col3', label: 'Third column heading', showIf: v => v.kind === 'table' },
          {
            kind: 'group', key: 'rows', label: 'Rows', itemLabel: 'Row', showIf: v => v.kind === 'table',
            fields: [
              { kind: 'text', key: 'pillar', label: 'First column' },
              { kind: 'long', key: 'missions', label: 'Second column' },
              { kind: 'long', key: 'claudeCode', label: 'Third column' },
            ],
          },
        ],
      },
      DIRECTION_FIELD,
    ],
    defaults: { summary: 'More on this', items: [] },
  },

  cta: {
    label: 'Call to action',
    group: 'Text',
    blurb: 'A line asking the audience to go and do something.',
    fields: [
      { kind: 'long', key: 'text', label: 'Text', required: true },
      DIRECTION_FIELD,
    ],
    defaults: { text: '' },
  },

  milestone: {
    label: 'Milestone',
    group: 'Text',
    blurb: 'A labelled step, optionally linking somewhere.',
    fields: [
      { kind: 'emoji', key: 'icon', label: 'Icon', required: true },
      { kind: 'text', key: 'label', label: 'Label', required: true },
      { kind: 'long', key: 'text', label: 'Text', help: 'Optional.' },
      { kind: 'text', key: 'href', label: 'Link', help: 'Optional.' },
      DIRECTION_FIELD,
    ],
    defaults: { icon: '🏁', label: '' },
  },

  demo: {
    label: 'Demo cue',
    group: 'Text',
    blurb: 'A reminder to switch to a live demo, optionally with a link.',
    fields: [
      { kind: 'long', key: 'text', label: 'Text', required: true },
      { kind: 'text', key: 'href', label: 'Link', help: 'Optional.' },
      DIRECTION_FIELD,
    ],
    defaults: { text: 'Demo' },
  },

  'numbered-step': {
    label: 'Numbered step',
    group: 'Text',
    blurb: 'One step in a sequence you number yourself.',
    fields: [
      { kind: 'number', key: 'number', label: 'Number', required: true, min: 1 },
      { kind: 'long', key: 'text', label: 'Text', required: true },
      { kind: 'emoji', key: 'icon', label: 'Icon', help: 'Optional.' },
      DIRECTION_FIELD,
    ],
    defaults: { number: 1, text: '' },
  },

  'worlds-title': {
    label: 'Comparison title',
    group: 'Text',
    blurb: 'The heading that introduces a two-column comparison.',
    fields: [
      { kind: 'emoji', key: 'icon', label: 'Icon', required: true },
      { kind: 'text', key: 'text', label: 'Text', required: true },
      DIRECTION_FIELD,
    ],
    defaults: { icon: '⚖️', text: '' },
  },

  check: {
    label: 'Check',
    group: 'Text',
    blurb: 'A named check with a description and a scope badge.',
    fields: [
      { kind: 'emoji', key: 'icon', label: 'Icon', required: true },
      { kind: 'text', key: 'title', label: 'Title', required: true },
      { kind: 'long', key: 'desc', label: 'Description', required: true },
      {
        kind: 'choice', key: 'badge', label: 'Scope', options: [
          { value: 'per-section', label: 'Per section' },
          { value: 'whole-doc', label: 'Whole document' },
        ],
      },
      DIRECTION_FIELD,
    ],
    defaults: { icon: '✅', title: '', desc: '', badge: 'per-section' },
  },

  score: {
    label: 'Score',
    group: 'Text',
    blurb: 'A rating on a four-point scale.',
    fields: [
      { kind: 'emoji', key: 'icon', label: 'Icon', required: true },
      {
        kind: 'choice', key: 'level', label: 'Level', options: [
          { value: 'slightly', label: 'Slightly' },
          { value: 'moderately', label: 'Moderately' },
          { value: 'very', label: 'Very' },
          { value: 'exceedingly', label: 'Exceedingly' },
        ],
      },
      { kind: 'long', key: 'text', label: 'Text', required: true },
      DIRECTION_FIELD,
    ],
    defaults: { icon: '📊', level: 'moderately', text: '' },
  },

  'supported-by': {
    label: 'Who supports it',
    group: 'Text',
    blurb: 'A row of model-name chips, set apart as a panel of fact.',
    fields: [
      { kind: 'lines', key: 'models', label: 'Models', itemLabel: 'Model' },
      { kind: 'text', key: 'note', label: 'Note underneath', help: 'Optional.' },
      DIRECTION_FIELD,
    ],
    defaults: { models: [] },
  },

  quote: {
    label: 'Quotation',
    group: 'Text',
    blurb: 'A passage lifted from somewhere else, attributed.',
    fields: [
      { kind: 'text', key: 'source', label: 'Where it is from', required: true },
      { kind: 'long', key: 'text', label: 'The passage', help: 'Use this for a single block of text.' },
      {
        kind: 'group', key: 'items', label: 'Or a list of quoted points', itemLabel: 'Point',
        help: 'Use instead of the passage above when the quote is a list.',
        fields: [
          { kind: 'text', key: 'term', label: 'Term', help: 'Optional.' },
          { kind: 'long', key: 'text', label: 'Text', required: true },
        ],
      },
      DIRECTION_FIELD,
    ],
    defaults: { source: '' },
  },

  question: {
    label: 'Question',
    group: 'Questions',
    blurb: 'Revealed on its own click, so the room can answer first.',
    fields: [
      { kind: 'long', key: 'text', label: 'Text', required: true },
      DIRECTION_FIELD,
    ],
    defaults: { text: '' },
  },

  'question-sub': {
    label: 'Follow-up question',
    group: 'Questions',
    blurb: 'Indented under the question above.',
    fields: [
      { kind: 'long', key: 'text', label: 'Text', required: true },
      DIRECTION_FIELD,
    ],
    defaults: { text: '' },
  },

  answer: {
    label: 'Answer',
    group: 'Questions',
    blurb: 'The reply to the question above it.',
    fields: [
      { kind: 'long', key: 'text', label: 'Text', required: true },
      {
        kind: 'choice', key: 'variant', label: 'Tone', options: [
          { value: '', label: 'Plain' },
          { value: 'yes', label: 'A clear yes' },
          { value: 'needs-work', label: 'Yes, but it needs work' },
        ],
      },
      { kind: 'toggle', key: 'big', label: 'Set it large' },
      { kind: 'emoji', key: 'icon', label: 'Icon', help: 'Optional.' },
      DIRECTION_FIELD,
    ],
    defaults: { text: '' },
  },
};
