// A password gate in front of the whole site.
//
// Runs on Netlify's edge before any page, script or picture is served, so
// nothing in a deck reaches a visitor who has not entered the password.
//
// The password is the SITE_PASSWORD environment variable on the Netlify project
// (scope: Functions). It is never in this repo. If the variable is missing the
// site stays locked for everyone rather than opening up. Changing the password
// signs everyone out; it takes effect on the next deploy.
import type { Config, Context } from '@netlify/edge-functions';

const COOKIE = 'deck_access';
const UNLOCK_PATH = '/__unlock';
const THIRTY_DAYS = 60 * 60 * 24 * 30;
const encoder = new TextEncoder();

async function sign(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return [...new Uint8Array(mac)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Compares without leaking, through timing, how much of a guess was right. */
function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

function readCookie(request: Request, name: string): string {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return '';
}

/** Only ever send someone back to a page on this site. */
function safeNext(value: string | null): string {
  if (!value || !value.startsWith('/') || value.startsWith('//') || value.startsWith('/\\')) return '/';
  if (value.startsWith(UNLOCK_PATH)) return '/';
  return value;
}

const escapeHtml = (s: string) =>
  s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const PRIVATE_HEADERS = {
  'cache-control': 'no-store',
  'x-robots-tag': 'noindex, nofollow',
  'referrer-policy': 'no-referrer',
};

function page(body: string, status: number): Response {
  return new Response(
    `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>Private presentations</title>
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; display: grid; place-items: center; padding: 24px;
    font-family: Inter, system-ui, -apple-system, "Segoe UI", sans-serif; color: #002f50;
    background: linear-gradient(135deg, #fff5f2, #f3e9e8 45%, #fff3f1); }
  main { width: 100%; max-width: 400px; background: #fff; border: 1px solid #e6dcd9;
    border-radius: 20px; padding: 36px 32px; box-shadow: 0 12px 40px rgba(0, 47, 80, .08); }
  h1 { margin: 0 0 8px; font-size: 26px; letter-spacing: -.02em; }
  p { margin: 0 0 22px; color: #55626c; line-height: 1.5; }
  label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 6px; }
  input { width: 100%; padding: 12px 14px; font: inherit; border: 1px solid #cfd6dc; border-radius: 10px; }
  input:focus { outline: 2px solid #fbac48; outline-offset: 1px; }
  button { width: 100%; margin-top: 14px; padding: 12px 14px; font: inherit; font-weight: 700;
    color: #fff; background: #002f50; border: 0; border-radius: 10px; cursor: pointer; }
  .error { color: #b3261e; font-weight: 600; margin: 0 0 14px; }
</style>
</head>
<body><main>${body}</main></body>
</html>`,
    { status, headers: { 'content-type': 'text/html; charset=utf-8', ...PRIVATE_HEADERS } },
  );
}

function loginPage(next: string, failed: boolean): Response {
  return page(
    `<h1>Private presentations</h1>
<p>Enter the password to continue.</p>
${failed ? '<p class="error" role="alert">That password is not right.</p>' : ''}
<form method="post" action="${UNLOCK_PATH}">
  <input type="hidden" name="next" value="${escapeHtml(next)}">
  <label for="password">Password</label>
  <input id="password" name="password" type="password" autocomplete="current-password" required autofocus>
  <button type="submit">Open</button>
</form>`,
    401,
  );
}

export default async (request: Request, context: Context) => {
  const password = Netlify.env.get('SITE_PASSWORD') ?? '';
  if (!password) {
    return page(
      `<h1>This site is locked</h1>
<p>No password has been set for it yet, so it is closed to everyone.</p>`,
      503,
    );
  }

  const url = new URL(request.url);
  const token = await sign(password, 'deck-access-v1');

  if (url.pathname === UNLOCK_PATH) {
    if (request.method !== 'POST') return Response.redirect(new URL('/', url), 303);
    const form = await request.formData().catch(() => undefined);
    const guess = String(form?.get('password') ?? '');
    const next = safeNext(String(form?.get('next') ?? '/'));
    // Compared as signatures so the two sides are always the same length.
    if (!sameString(await sign(password, guess), await sign(password, password))) {
      // A pause on every miss, to make guessing in bulk slow.
      await new Promise(resolve => setTimeout(resolve, 1200));
      return loginPage(next, true);
    }
    return new Response(null, {
      status: 303,
      headers: {
        location: next,
        'set-cookie': `${COOKIE}=${token}; Path=/; Max-Age=${THIRTY_DAYS}; HttpOnly; Secure; SameSite=Lax`,
        ...PRIVATE_HEADERS,
      },
    });
  }

  if (sameString(readCookie(request, COOKIE), token)) {
    const response = await context.next();
    // Keep decks out of search results and shared caches even for signed-in visitors.
    response.headers.set('x-robots-tag', 'noindex, nofollow');
    response.headers.set('cache-control', 'private, no-cache');
    return response;
  }

  const wantsPage = (request.headers.get('accept') ?? '').includes('text/html');
  if (request.method === 'GET' && wantsPage) return loginPage(safeNext(url.pathname + url.search), false);
  return new Response('Sign in first.', { status: 401, headers: PRIVATE_HEADERS });
};

// Every path on purpose: scripts, pictures and clips are part of a deck too.
export const config: Config = { path: '/*' };
