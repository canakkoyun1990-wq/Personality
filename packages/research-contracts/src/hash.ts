import { createHash } from 'node:crypto';

export function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const record = value as Record<string, unknown>;
  return `{${Object.keys(record).sort().map((key) => `${JSON.stringify(key)}:${canonicalJson(record[key])}`).join(',')}}`;
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function researchBundleHash(value: unknown): string {
  return sha256(canonicalJson(value));
}

export function splitManifestHash(assignments: unknown[]): string {
  return sha256(canonicalJson(assignments));
}

export function analysisManifestHash(value: unknown): string {
  return sha256(canonicalJson(value));
}
