// Where a picture or clip named in a deck is actually served from.
//
// A deck names files as `/folder/name.png`, relative to public/. The site may be
// served from a sub-folder, so the base path goes in front. Full web addresses
// and data URLs pass through untouched.
//
// Developer mode can also stand in a file the browser has but the server does
// not yet: a picture just uploaded, before the save that publishes it. Those
// overrides live here so every place that shows a picture sees them.
const overrides = new Map<string, string>();

export function setAssetOverride(path: string, url: string): void {
  overrides.set(path, url);
}

// Shown where a picture has not been chosen yet, so a half-filled element in
// developer mode reads as "add a picture" rather than a broken image.
const PLACEHOLDER = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="450" viewBox="0 0 800 450">'
  + '<rect width="800" height="450" fill="#f4ede6"/>'
  + '<rect x="12" y="12" width="776" height="426" fill="none" stroke="#d8c7b5" stroke-width="4" stroke-dasharray="14 10" rx="18"/>'
  + '<text x="400" y="235" text-anchor="middle" font-family="Inter, system-ui, sans-serif" font-size="30" fill="#9a8573">Add a picture</text>'
  + '</svg>',
)}`;

export function assetUrl(src: string | undefined): string {
  const s = (src ?? '').trim();
  if (!s) return PLACEHOLDER;
  const local = overrides.get(s);
  if (local) return local;
  if (/^(https?:|data:|blob:)/i.test(s)) return s;
  return `${process.env.NEXT_PUBLIC_ASSET_PREFIX ?? ''}${s}`;
}
