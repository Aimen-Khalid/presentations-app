//@ts-check

// Two ways to build this app:
//
//   next dev / next build   The full app, with the dashboard's local-only routes
//                           that write decks and list pictures in this repo.
//   npm run build:static    A plain folder of files (out/) for GitHub Pages or any
//                           other static host. STATIC_EXPORT=1 switches it on.
//
// BASE_PATH is the folder the site is served from, when it is not the root of a
// domain. GitHub Pages serves a project at /<repo-name>, so the deploy workflow
// passes that in. Leave it unset locally.
const isStaticExport = process.env.STATIC_EXPORT === '1';
const basePath = process.env.BASE_PATH || '';

/** @type {import('next').NextConfig} */
const nextConfig = {
  basePath,
  env: {
    // Pictures and clips in public/ are addressed as `/name.png` in a deck and
    // get this put in front of them when rendered.
    NEXT_PUBLIC_ASSET_PREFIX: basePath,
  },
  // These decks get presented off a dev server, so the floating dev-tools badge
  // would sit on top of the slides (and swallow clicks in that corner).
  devIndicators: false,
  typescript: {
    ignoreBuildErrors: true,
  },
  ...(isStaticExport
    ? {
        output: 'export',
        // Each page becomes <name>/index.html, which every static host serves
        // without needing rewrite rules.
        trailingSlash: true,
      }
    : {}),
};

module.exports = nextConfig;
