// Reading and writing a value by key, where a key may reach one level in, as
// `first.src` does on the before-and-after slide.

export function getAt(obj: Record<string, unknown>, key: string): unknown {
  if (!key.includes('.')) return obj[key];
  return key.split('.').reduce<unknown>((acc, part) => {
    if (acc && typeof acc === 'object') return (acc as Record<string, unknown>)[part];
    return undefined;
  }, obj);
}

export function setAt(obj: Record<string, unknown>, key: string, value: unknown): Record<string, unknown> {
  if (!key.includes('.')) return { ...obj, [key]: value };
  const [head, ...tail] = key.split('.');
  const branch = (obj[head] && typeof obj[head] === 'object' ? obj[head] : {}) as Record<string, unknown>;
  return { ...obj, [head]: setAt(branch, tail.join('.'), value) };
}
