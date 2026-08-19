import { readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseWhatsAppExport } from "../src/index.js";

const fixtureDir = fileURLToPath(new URL("../../../tests/synthetic-fixtures/", import.meta.url));
const fixtureNames = readdirSync(fixtureDir).filter((name) => name.endsWith(".txt"));

describe("V0.1 invariants across synthetic fixtures", () => {
  for (const name of fixtureNames) {
    it(name, () => {
      const result = parseWhatsAppExport({
        bytes: new Uint8Array(readFileSync(`${fixtureDir}${name}`)),
        fileName: name,
      });

      const recordSequence = result.records.map((record) => record.sequenceIndex);
      expect(new Set(recordSequence).size).toBe(recordSequence.length);
      expect([...recordSequence].sort((a, b) => a - b)).toEqual(recordSequence);

      for (const span of result.sourceSpans) {
        expect(span.byteStart).toBeGreaterThanOrEqual(0);
        expect(span.byteEnd).toBeGreaterThanOrEqual(span.byteStart);
        expect(span.byteEnd).toBeLessThanOrEqual(result.sourceFile.byteLength);
      }

      const headerSpans = result.rawRecords
        .filter((raw) => raw.kind === "header_record")
        .map((raw) => result.sourceSpans.find((span) => span.id === raw.sourceSpanId))
        .filter((span): span is NonNullable<typeof span> => Boolean(span))
        .sort((a, b) => a.byteStart - b.byteStart);
      for (let i = 1; i < headerSpans.length; i += 1) {
        expect(headerSpans[i - 1]!.byteEnd).toBeLessThanOrEqual(headerSpans[i]!.byteStart);
      }

      for (const record of result.records) {
        const raw = result.rawRecords.find((candidate) => candidate.id === record.rawRecordId);
        expect(raw).toBeDefined();
        const span = result.sourceSpans.find((candidate) => candidate.id === raw?.sourceSpanId);
        expect(span).toBeDefined();

        if (record.type === "message") {
          expect(result.participants.some((participant) => participant.id === record.participantId)).toBe(
            true,
          );
        }
      }

      const issueText = result.issues.map((issue) => issue.message).join("\n");
      for (const record of result.records) {
        if (record.type === "message" && record.text.length >= 20) {
          expect(issueText).not.toContain(record.text);
        }
      }
    });
  }
});
