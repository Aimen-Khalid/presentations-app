# Working in this repo

A Next.js (App Router) app that renders click-through presentations from data.
No Tailwind, no UI library: plain CSS in `src/app/*.css`.

## Making a deck from content someone gives you

1. Write `src/app/data/decks/<slug>.json`: one `Presentation` as JSON (see
   `src/app/data/decks/getting-started.json`). The slug is lowercase letters,
   numbers and single hyphens and must match the file name. Set `updatedAt` to
   the current ISO time; decks list newest first.
2. Nothing to register: `scripts/gen-decks.mjs` picks up every file in that
   folder before each dev server, build and type check (it writes the
   git-ignored `src/app/data/decks.generated.ts`).
3. Put any pictures or clips in `public/<slug>/` and reference them as
   `/<slug>/name.png`. The renderer adds the base path itself.
4. Check it: `npm run typecheck`, then `npm run build:static`, then open the deck
   and click through every step.

Developer mode writes these same JSON files, so decks made in the UI and decks
written here are interchangeable. Pull before editing a deck: it may have been
changed from the UI since your last checkout.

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
- `theme` is `'dark'` (default) or `'cream'`.

Use the content you are given as written. Split it into sections and pick slide
types that suit it; do not invent facts, numbers or quotes to fill a slide.

## Builds

- `npm run dev` is the full app, including `src/app/api/dashboard/*`, which only
  answers outside production and writes decks into this repo.
- Netlify project `aimen-presentations` is linked to this repo: pushing to
  `main` deploys. `npm run build:static` is the build it runs (see `netlify.toml`). It parks `src/app/api` as
  `src/app/_api` during the build and puts it back; if a build is killed midway,
  running it again restores the folder.
- Developer mode (`src/app/editor/`): press E on any deck, or open `/new`.
  It reuses the dashboard's per-type forms (`src/app/dashboard/fields/`), so a
  new slide type needs a renderer case and a field spec to be editable. Save
  posts to `netlify/functions/save-deck.mts`, which commits the deck JSON and
  any uploads to `main` in one commit as the token's owner; under `npm run dev`
  it posts to `src/app/api/dashboard/save` instead, which writes the files
  locally. Both validate with `src/app/editor/validate.ts`. The function needs
  `DECKS_GITHUB_TOKEN` (fine-grained, this repo only, Contents read/write) on
  the Netlify project; never put the token in the repo.
- All picture and clip URLs go through `assetUrl()` in `src/app/utils/assetUrl.ts`
  (base path, uploads not yet published, placeholder for empty fields).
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
