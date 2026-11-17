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

## Add or edit a deck

**In the browser (developer mode):** open any deck and press **E** (or the ✎
button), or go to `/new` for a blank deck. The whole deck is laid out with a
side panel:

- click any element to edit it; hover between two elements and click
  **+ Add here** to insert a new one; hover an element to move, copy or delete it
- picture fields take uploads (up to 3.5 MB each)
- **Deck** holds the title, address, theme and card details
- unsaved changes are kept in your browser as you go, and **Undo** reverts adds,
  moves and deletes

**Save** commits the deck to this repo as `src/app/data/decks/<slug>.json`
(plus any uploads under `public/<slug>/`), and the site republishes itself in
about a minute. Under `npm run dev`, Save writes the files into your folder
instead.

**By hand:** add a JSON file to `src/app/data/decks/`, copying the starter deck.
It is picked up automatically. Every slide type and its fields are defined in
`src/app/types/presentation.ts`.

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

### Saving from developer mode

`netlify/functions/save-deck.mts` commits saves to GitHub. It needs the
`DECKS_GITHUB_TOKEN` environment variable on the Netlify project (scope
**Functions**): a fine-grained GitHub token with access to this repository only
and **Contents: Read and write**. Commits are recorded as the token's owner.
When the token expires, saving says so; make a new one and replace the value.
