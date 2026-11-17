# Presentations app

Click-through presentations built from data. Each deck is one TypeScript file that
lists its slides; the app handles layout, reveal order, the contents menu and
dark mode.

## Run it

```bash
npm install
npm run dev
```

Open http://localhost:3000. The picker lists every deck, and `/dashboard` is a
form-based deck builder with a live preview. On your own machine the dashboard
can save a deck straight into `src/app/data/`.

## Add a deck

1. Copy `src/app/data/getting-started.ts` to `src/app/data/<your-slug>.ts`.
2. Change the `slug`, the card details and the `slides`.
3. Import it in `src/app/data/index.ts` and add it to `handWrittenDecks`.

Every slide type and its fields are defined in `src/app/types/presentation.ts`.
Pictures and clips go in `public/` and are referenced from a deck as `/name.png`.

Text fields understand `**bold**`, `*italic*`, `` `code` ``, `{{gold highlight}}`
and `![alt](/emoji.gif)` for an inline image.

## Deploy

`npm run build:static` writes the whole site to `out/` as plain files, which any
static host can serve. The two dashboard routes that write into the repo are left
out of that build, so the published dashboard saves to the browser and to a
downloaded file instead.

`.github/workflows/deploy.yml` runs that build and publishes it to GitHub Pages
on every push to `main`. In the repo, set **Settings → Pages → Source** to
**GitHub Actions** once. If the site is served from a sub-folder, set `BASE_PATH`
(the workflow does this for you).
