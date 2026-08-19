import { createHash } from 'node:crypto';
function canonicalize(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalize);
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value as Record<string, unknown>).sort(([a],[b])=>a.localeCompare(b)).map(([k,v])=>[k,canonicalize(v)]));
  return value;
}
export const canonicalJson = (value: unknown) => JSON.stringify(canonicalize(value));
export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');
export const stableId = (prefix: string, namespace: string, payload: unknown) => `${prefix}_${sha256(`${namespace}\0${canonicalJson(payload)}`)}`;
