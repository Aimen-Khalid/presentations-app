/**
 * Copy a string, returning whether it worked.
 *
 * The async Clipboard API is the right path but refuses in more situations than
 * you would expect — an unfocused document, an insecure origin, a denied
 * permission. The execCommand fallback is deprecated and works in all of them,
 * so it is worth keeping until it stops working.
 */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // fall through to the old way
  }

  try {
    const ta = document.createElement('textarea');
    ta.value = text;
    // Off-screen rather than hidden: a display:none element cannot be selected.
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.top = '-1000px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}
