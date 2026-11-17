// The sign-in cookie, shared by the password gate (edge function) and the save
// function. A signed-in browser holds an HMAC of a fixed message keyed by the
// site password, so changing the password signs everyone out.
// Web Crypto only, so it runs both on the edge (Deno) and in functions (Node).

export const ACCESS_COOKIE = 'deck_access';
const MESSAGE = 'deck-access-v1';
const encoder = new TextEncoder();

export async function sign(secret: string, message: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    'raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'],
  );
  const mac = await crypto.subtle.sign('HMAC', key, encoder.encode(message));
  return [...new Uint8Array(mac)].map(b => b.toString(16).padStart(2, '0')).join('');
}

/** Compares without leaking, through timing, how much of a guess was right. */
export function sameString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function readCookie(request: Request, name: string): string {
  const header = request.headers.get('cookie') ?? '';
  for (const part of header.split(';')) {
    const [key, ...rest] = part.trim().split('=');
    if (key === name) return rest.join('=');
  }
  return '';
}

/** The cookie value a signed-in browser carries. */
export function accessToken(password: string): Promise<string> {
  return sign(password, MESSAGE);
}

/** True when the request carries a valid sign-in cookie. */
export async function isSignedIn(request: Request, password: string): Promise<boolean> {
  if (!password) return false;
  return sameString(readCookie(request, ACCESS_COOKIE), await accessToken(password));
}
