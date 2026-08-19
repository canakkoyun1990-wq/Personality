import { createHash } from "node:crypto";

export function sha256Hex(value: string | Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

export function stableId(prefix: string, payload: string): string {
  return `${prefix}_${sha256Hex(payload)}`;
}
