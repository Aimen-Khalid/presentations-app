// A short starter deck. It doubles as a worked example of a hand-written deck
// file: copy it, change the slug and the slides, and register the copy in
// index.ts. Delete it once there are real decks here.
import type { Presentation } from '../types/presentation';

export const gettingStarted: Presentation = {
  slug: 'getting-started',
  tag: 'Starter deck',
  title: 'How this presentations app works',
  description: 'A quick tour: how a deck is put together, how it is presented, and how it gets published.',
  emoji: '🧭',
  author: 'Aimen Khalid',
  theme: 'cream',
  slides: [
    {
      type: 'intro',
      eyebrow: 'Starter deck',
      titleLine1: 'Decks are data,',
      titleLine2: 'not slides.',
      subtitle: 'Click anywhere to move forward. Press C for the contents.',
    },

    { type: 'section-header', tag: 'The idea', heading: 'One file per deck', subheading: 'A deck is a list of slides in a TypeScript file', showDivider: true },
    { type: 'bullet', icon: '📄', text: 'Each deck lives in its own file under `src/app/data/`' },
    { type: 'bullet', icon: '🧩', text: 'A slide is one entry with a **type** and the text it needs' },
    { type: 'bullet', icon: '🎬', text: 'The app works out the layout and the {{reveal order}} for you' },
    { type: 'highlight', icon: '💡', text: 'A whole section arrives on one click, so a deck stays quick to present.' },

    { type: 'section-header', tag: 'Building blocks', heading: 'What a slide can be', showDivider: true },
    {
      type: 'card-grid',
      columns: 3,
      cards: [
        { icon: '📝', title: 'Text', desc: 'Bullets, questions and answers, quotes, highlights' },
        { icon: '🖼️', title: 'Pictures and clips', desc: 'Single images, rows, before and after, video' },
        { icon: '📊', title: 'Structure', desc: 'Tables, card grids, agendas, pipelines' },
        { icon: '💻', title: 'Code', desc: 'A file shown as a file, with notes' },
        { icon: '🪜', title: 'Steps', desc: 'Numbered steps and milestones' },
        { icon: '🏁', title: 'Openers and closers', desc: 'Intro, chapter and ending slides' },
      ],
    },

    { type: 'section-header', tag: 'Making one', heading: 'Three ways to build a deck', showDivider: true, stepReveal: true },
    { type: 'numbered-step', number: 1, icon: '🤖', text: 'Hand Claude the content and it writes the deck file for you' },
    { type: 'numbered-step', number: 2, icon: '🛠️', text: 'Use the **dashboard** at `/dashboard` to build one with forms and a live preview' },
    { type: 'numbered-step', number: 3, icon: '⌨️', text: 'Write the file by hand, using this one as the example' },

    { type: 'section-header', tag: 'Publishing', heading: 'From a commit to a link', showDivider: true },
    {
      type: 'code-block',
      filename: 'terminal',
      code: 'npm install\nnpm run dev            # present from your own machine\nnpm run build:static   # the same site as plain files, in out/',
      note: 'Pushing to main rebuilds and republishes the site on its own.',
    },

    { type: 'question', text: 'Does the published site need a server?' },
    { type: 'answer', variant: 'yes', icon: '✅', text: 'No. It is plain files, so any static host can serve it.' },

    {
      type: 'ending',
      eyebrow: 'That is the tour',
      title: 'Now make your own.',
      subtitle: 'Copy this file, change the slides, and add it to the list in index.ts.',
      chips: ['One file per deck', 'One click per section', 'Push to publish'],
    },
  ],
};
