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

The site is hosted on Netlify (project `aimen-presentations`), linked to this
repo: every push to `main` builds and publishes it. `netlify.toml` tells it to run
`npm run build:static`, which writes the whole site to `out/` as plain files. The
two dashboard routes that write into the repo are left out of that build, so the
published dashboard saves to the browser and to a downloaded file instead.

### Keeping it private

`netlify/edge-functions/gate.ts` puts a password page in front of every request,
so no deck, script or picture is served until the password is entered. A visitor
stays signed in on that browser for 30 days.

The password is the `SITE_PASSWORD` environment variable on the Netlify project
(Project configuration → Environment variables, scope **Functions**). It is not
stored in this repo. Until it is set the site is locked for everyone. After
changing it, trigger a new deploy; everyone is signed out and needs the new one.
