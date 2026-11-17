# Working in this repo

A Next.js (App Router) app that renders click-through presentations from data.
No Tailwind, no UI library: plain CSS in `src/app/*.css`.

## Making a deck from content someone gives you

1. Write `src/app/data/<slug>.ts` exporting a `Presentation` (see
   `src/app/data/getting-started.ts` for a worked example). The slug is lowercase
   letters, numbers and single hyphens.
2. Register it in `src/app/data/index.ts` by importing it and adding it to the
   front of `handWrittenDecks` (newest first). Never edit `dashboard-decks.ts`
   by hand; the dashboard overwrites it.
3. Put any pictures or clips in `public/<slug>/` and reference them as
   `/<slug>/name.png`. The renderer adds the base path itself.
4. Check it: `npm run typecheck`, then `npm run build:static`, then open the deck
   and click through every step.

`src/app/types/presentation.ts` is the source of truth for slide types and their
fields. Read it before writing a deck rather than guessing a field name.

### How a deck reads on screen

- The deck is one long page. A click reveals the next chunk and scrolls to it.
  There is no arrow-key navigation; `C` opens the contents, `N` toggles numbering.
- Start with one `intro` slide and finish with one `ending` slide.
- A `section-header` starts a section, and everything up to the next header
  arrives on a single click. Keep a section to what fits on one screen (roughly a
  header plus three to five items). Set `stepReveal: true` on the header to
  reveal its items one click at a time instead.
- `question`, `question-sub` and `answer` always reveal one per click.
- `agenda`, `card-grid` (with `highlight`), `vocab-reveal`, `pipeline`,
  `image-row`, `media-row`, `interleaved-parts`, `image-swap` and
  `strategies-reveal` walk their own sub-steps, one per click.
- `chapter-header` is a bigger divider for grouping several sections.
- Text fields accept `**bold**`, `*italic*`, `` `code` ``, `{{gold highlight}}`
  and `![alt](/path.gif)`.
- `theme` is `'cream'` (default) or `'dark'`.

Use the content you are given as written. Split it into sections and pick slide
types that suit it; do not invent facts, numbers or quotes to fill a slide.

## Builds

- `npm run dev` is the full app, including `src/app/api/dashboard/*`, which only
  answers outside production and writes decks into this repo.
- Netlify project `aimen-presentations` is linked to this repo: pushing to
  `main` deploys. `npm run build:static` is the build it runs (see `netlify.toml`). It parks `src/app/api` as
  `src/app/_api` during the build and puts it back; if a build is killed midway,
  running it again restores the folder.
- `netlify/edge-functions/gate.ts` is the password gate in front of the whole
  deployed site. The password is the `SITE_PASSWORD` environment variable on the
  Netlify project and must never be written into this repo. The decks are
  private: do not weaken or bypass the gate, and do not publish deck content
  anywhere else.
- `BASE_PATH` sets the sub-folder the site is served from. Any new raw `<img>`,
  `<a>` or `fetch` to a local path must prefix
  `process.env.NEXT_PUBLIC_ASSET_PREFIX`; `next/link` does it automatically.

## Commits

Commits are authored by Aimen-Khalid only. Do not add co-author or tool
attribution lines.
