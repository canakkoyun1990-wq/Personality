import { createHash, randomUUID } from 'node:crypto';

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export function stableStringify(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) return `[${value.map(stableStringify).join(',')}]`;
  const obj = value as Record<string, unknown>;
  const keys = Object.keys(obj).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableStringify(obj[k])}`).join(',')}}`;
}

export function makeRunId(): string {
  return `run_${randomUUID()}`;
}

export function makeId(prefix: string, ...parts: string[]): string {
  return `${prefix}_${sha256(parts.join('\0'))}`;
}

export function codePointLength(text: string): number {
  return Array.from(text).length;
}
