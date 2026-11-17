//@ts-check
const { composePlugins, withNx } = require('@nx/next');
const path = require('path');

const isProd = process.env.NODE_ENV === "production";

/** @type {import('@nx/next/plugins/with-nx').WithNxOptions} **/
const nextConfig = {
  nx: {},
  assetPrefix: isProd ? "/static" : "",
  env: {
    NEXT_PUBLIC_ASSET_PREFIX: isProd ? "/static" : "",
  },
  // These decks get presented off a dev server, so the floating dev-tools badge
  // would sit on top of the slides (and swallow clicks in that corner).
  devIndicators: false,
  output: "standalone",
  outputFileTracingRoot: path.join(__dirname, "../../"),
  typescript: {
    ignoreBuildErrors: true,
  },
};

module.exports = composePlugins(withNx)(nextConfig);
