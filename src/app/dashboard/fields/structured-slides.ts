// Field descriptions for the slides built out of rows, cards and diagrams.
import type { SlideSpec } from './types';
import { DIRECTION_FIELD } from './types';

export const STRUCTURED_SLIDE_SPECS: Record<string, SlideSpec> = {
  'comparison-table': {
    label: 'Three-column table',
    group: 'Tables and cards',
    blurb: 'Column headings and rows. Can be folded behind a summary.',
    fields: [
      { kind: 'text', key: 'col1', label: 'First column heading', required: true },
      { kind: 'text', key: 'col2', label: 'Second column heading', required: true },
      { kind: 'text', key: 'col3', label: 'Third column heading', required: true },
      {
        kind: 'group', key: 'rows', label: 'Rows', itemLabel: 'Row',
        fields: [
          { kind: 'text', key: 'pillar', label: 'First column', required: true },
          { kind: 'long', key: 'missions', label: 'Second column' },
          { kind: 'long', key: 'claudeCode', label: 'Third column' },
        ],
      },
      { kind: 'text', key: 'collapsed', label: 'Fold the table behind this summary', help: 'Optional.' },
      DIRECTION_FIELD,
    ],
    defaults: { col1: '', col2: '', col3: '', rows: [] },
  },

  'vocab-reveal': {
    label: 'Vocabulary table',
    group: 'Tables and cards',
    blurb: 'Term and how to say it, one row per click.',
    fields: [
      { kind: 'text', key: 'termHeader', label: 'First column heading', help: 'Defaults to "Term".' },
      { kind: 'text', key: 'sayHeader', label: 'Second column heading', help: 'Defaults to "Say it as".' },
      {
        kind: 'group', key: 'rows', label: 'Rows', itemLabel: 'Row',
        fields: [
          { kind: 'text', key: 'term', label: 'Term', required: true },
          { kind: 'text', key: 'sayItAs', label: 'Say it as', required: true },
        ],
      },
    ],
    defaults: { rows: [] },
  },

  'card-grid': {
    label: 'Grid of cards',
    group: 'Tables and cards',
    blurb: 'The first click brings the grid in. If any card is marked to light up, the second click dims the rest.',
    fields: [
      {
        kind: 'choice', key: 'columns', label: 'Cards per row', options: [
          { value: 2, label: 'Two' },
          { value: 3, label: 'Three (default)' },
          { value: 4, label: 'Four' },
          { value: 5, label: 'Five' },
        ],
      },
      {
        kind: 'cards', key: 'cards', label: 'Cards', itemLabel: 'Card',
        help: 'Tick "lights up" on the cards you want to single out on the second click.',
        fields: [
          { kind: 'text', key: 'title', label: 'Title', required: true },
          { kind: 'long', key: 'desc', label: 'Description' },
          { kind: 'emoji', key: 'icon', label: 'Icon', help: 'Optional. Leave empty if using a logo.' },
          { kind: 'image', key: 'logo', label: 'Logo', help: 'Optional. Used instead of an icon.' },
        ],
      },
      { kind: 'text', key: 'highlightNote', label: 'Note shown when cards light up', help: 'Optional.' },
    ],
    defaults: { columns: 3, cards: [] },
  },

  agenda: {
    label: 'Agenda',
    group: 'Tables and cards',
    blurb: 'Two parts: the first click shows today, the second adds what comes next.',
    fields: [
      { kind: 'text', key: 'todayLabel', label: 'Heading for the first part', required: true },
      {
        kind: 'group', key: 'today', label: 'Today', itemLabel: 'Item',
        fields: [
          { kind: 'text', key: 'text', label: 'Text', required: true },
          { kind: 'lines', key: 'sub', label: 'Sub-points', itemLabel: 'Sub-point' },
        ],
      },
      { kind: 'text', key: 'nextLabel', label: 'Heading for the second part', required: true },
      {
        kind: 'group', key: 'next', label: 'Next time', itemLabel: 'Item',
        fields: [
          { kind: 'text', key: 'text', label: 'Text', required: true },
          { kind: 'lines', key: 'sub', label: 'Sub-points', itemLabel: 'Sub-point' },
        ],
      },
    ],
    defaults: { todayLabel: 'Today', today: [], nextLabel: 'Next time', next: [] },
  },

  'worlds-grid': {
    label: 'Two-column comparison',
    group: 'Tables and cards',
    blurb: 'Yours against mine, one point per click down both columns.',
    fields: [
      { kind: 'text', key: 'yoursHeader', label: 'Left heading', required: true },
      { kind: 'text', key: 'yoursSubLabel', label: 'Left sub-label', required: true },
      { kind: 'lines', key: 'yourPoints', label: 'Left points', itemLabel: 'Point' },
      { kind: 'text', key: 'mineHeader', label: 'Right heading', required: true },
      { kind: 'text', key: 'mineSubLabel', label: 'Right sub-label', required: true },
      { kind: 'lines', key: 'myPoints', label: 'Right points', itemLabel: 'Point' },
    ],
    defaults: { yoursHeader: '', yoursSubLabel: '', yourPoints: [], mineHeader: '', mineSubLabel: '', myPoints: [] },
  },

  'flow-diagram': {
    label: 'Inputs flowing in',
    group: 'Diagrams',
    blurb: 'Several labelled inputs converging. Always three clicks.',
    fields: [
      {
        kind: 'group', key: 'inputs', label: 'Inputs', itemLabel: 'Input',
        fields: [
          { kind: 'emoji', key: 'icon', label: 'Icon', required: true },
          { kind: 'text', key: 'label', label: 'Label', required: true },
        ],
      },
    ],
    defaults: { inputs: [] },
  },

  'github-hierarchy': {
    label: 'Nested levels',
    group: 'Diagrams',
    blurb: 'Levels inside levels, one per click.',
    fields: [
      {
        kind: 'group', key: 'levels', label: 'Levels', itemLabel: 'Level',
        fields: [
          { kind: 'emoji', key: 'icon', label: 'Icon', required: true },
          { kind: 'text', key: 'label', label: 'Label', required: true },
          { kind: 'long', key: 'description', label: 'Description', required: true },
        ],
      },
    ],
    defaults: { levels: [] },
  },

  'strategies-reveal': {
    label: 'Strategies with points',
    group: 'Diagrams',
    blurb: 'Named strategies side by side. Each click fills in one strategy’s points.',
    fields: [
      {
        kind: 'group', key: 'strategies', label: 'Strategies', itemLabel: 'Strategy',
        fields: [
          { kind: 'emoji', key: 'icon', label: 'Icon', required: true },
          { kind: 'text', key: 'name', label: 'Name', required: true },
          { kind: 'long', key: 'description', label: 'Description', required: true },
          { kind: 'lines', key: 'points', label: 'Points', itemLabel: 'Point', help: 'A strategy with no points appears straight away, with no click of its own.' },
        ],
      },
    ],
    defaults: { strategies: [] },
  },

  pipeline: {
    label: 'Pipeline rail',
    group: 'Diagrams',
    blurb: 'Stages along a rail. One click per stage to lay it out, then one per stage again to fill in the files.',
    fields: [
      {
        kind: 'group', key: 'stages', label: 'Stages', itemLabel: 'Stage',
        fields: [
          { kind: 'text', key: 'name', label: 'Name', required: true },
          { kind: 'lines', key: 'items', label: 'Items inside the stage', itemLabel: 'Item' },
          { kind: 'text', key: 'note', label: 'Small note under the stage' },
          { kind: 'lines', key: 'entry', label: 'Alternative starting points', itemLabel: 'Option', help: 'Only for the first stage.' },
          { kind: 'text', key: 'entryTested', label: 'Which starting point was tested', help: 'Must match one of the options above.' },
          { kind: 'lines', key: 'content', label: 'Files this stage produces', itemLabel: 'File', help: 'Revealed on the second pass along the rail.' },
          { kind: 'text', key: 'contentNote', label: 'Small note under the files' },
        ],
      },
      { kind: 'number', key: 'prototypeFrom', label: 'Stage where the prototype starts', help: 'Counting from 1. Optional.' },
      { kind: 'text', key: 'prototypeLabel', label: 'Label on the prototype bar' },
      { kind: 'text', key: 'backLabel', label: 'Label on the return arrow', help: 'Drawn above the rail, to show it is not one-way.' },
      { kind: 'text', key: 'legend', label: 'Legend' },
    ],
    defaults: { stages: [] },
  },
};
