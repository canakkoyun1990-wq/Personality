declare module 'node:crypto' { export function createHash(algorithm: string): { update(value: string): any; digest(encoding: 'hex'): string } }
