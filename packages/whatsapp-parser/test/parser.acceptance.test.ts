import { readFile, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { describe, expect, it } from "vitest";
import { parseWhatsAppExport } from "../src/index.js";

const readFileAsync = promisify(readFile);
const fixtures = fileURLToPath(new URL("../../../tests/synthetic-fixtures/", import.meta.url));

async function parseFixture(
  name: string,
  options: Parameters<typeof parseWhatsAppExport>[1] = undefined,
) {
  const bytes = new Uint8Array(await readFileAsync(`${fixtures}${name}`));
  return parseWhatsAppExport({ bytes, fileName: name }, options);
}

describe("V0.1 acceptance criteria", () => {
  it("AC-01 parses a basic Android DMY/24h export", async () => {
    const result = await parseFixture("android_dmy_24h_basic.txt");
    expect(result.status).toBe("success");
    expect(result.detectedFormat.dateOrder).toBe("DMY");
    expect(result.summary.messageCount).toBe(2);
    expect(result.summary.systemEventCount).toBe(1);
  });

  it("AC-02 parses bracket exports", async () => {
    const result = await parseFixture("ios_dmy_24h_bracket.txt");
    expect(result.detectedFormat.envelope).toBe("bracket");
    expect(result.records).toHaveLength(2);
  });

  it("AC-03 normalizes AM/PM timestamps to local 24h ISO", async () => {
    const result = await parseFixture("android_mdy_12h_ampm.txt");
    expect(result.detectedFormat.dateOrder).toBe("MDY");
    expect(result.records[0]?.timestamp.localDateTime).toBe("2026-08-17T13:45");
    expect(result.records[1]?.timestamp.localDateTime).toBe("2026-08-17T13:46:02");
  });

  it("AC-04 preserves multiline message bodies including blank lines", async () => {
    const multiline = await parseFixture("multiline_message.txt");
    const blank = await parseFixture("multiline_with_blank_line.txt");
    expect(multiline.records[0]).toMatchObject({
      type: "message",
      text: "Erste Zeile\nzweite Zeile\ndritte Zeile",
    });
    expect(blank.records[0]).toMatchObject({ type: "message", text: "Zeile 1\n\nZeile 3" });
  });

  it("AC-05 preserves Unicode and emoji", async () => {
    const result = await parseFixture("emoji_unicode.txt");
    expect(result.records[0]).toMatchObject({ type: "message", text: "Grüße 👋🏽 café é ❤️" });
  });

  it("AC-06 splits sender only on the first sender separator", async () => {
    const result = await parseFixture("colon_in_body.txt");
    expect(result.records[0]).toMatchObject({
      type: "message",
      senderRaw: "Alice",
      text: "Treffpunkt: Bahnhof: Gleis 2",
    });
  });

  it("AC-07 retains records without sender separator as SystemEvent", async () => {
    const result = await parseFixture("system_events.txt");
    expect(result.records[0]?.type).toBe("system_event");
    expect(result.records[1]?.type).toBe("message");
  });

  it("AC-08 does not guess ambiguous DMY/MDY date order", async () => {
    const result = await parseFixture("ambiguous_dmy_mdy.txt");
    expect(result.status).toBe("partial");
    expect(result.detectedFormat.dateOrder).toBe("ambiguous");
    expect(result.records.every((record) => record.timestamp.status === "ambiguous")).toBe(true);
    expect(result.records[0]?.timestamp.candidateLocalDateTimes?.length).toBeGreaterThanOrEqual(2);
    expect(result.issues.some((issue) => issue.code === "AMBIGUOUS_DATE_ORDER")).toBe(true);
  });

  it("AC-09 resolves ambiguous dates with an explicit override", async () => {
    const dmy = await parseFixture("ambiguous_dmy_mdy.txt", { dateOrder: "DMY" });
    const mdy = await parseFixture("ambiguous_dmy_mdy.txt", { dateOrder: "MDY" });
    expect(dmy.records[0]?.timestamp.localDateTime).toBe("2026-04-03T09:00");
    expect(mdy.records[0]?.timestamp.localDateTime).toBe("2026-03-04T09:00");
  });

  it("AC-10 retains a record with an invalid timestamp", async () => {
    const result = await parseFixture("invalid_timestamp.txt", { dateOrder: "DMY" });
    expect(result.records).toHaveLength(1);
    expect(result.records[0]?.timestamp.status).toBe("invalid");
    expect(result.issues.some((issue) => issue.code === "INVALID_TIMESTAMP")).toBe(true);
  });

  it("AC-11 creates identical content-derived IDs on exact reimport", async () => {
    const a = await parseFixture("android_dmy_24h_basic.txt");
    const b = await parseFixture("android_dmy_24h_basic.txt");
    expect(a.sourceFile.id).toBe(b.sourceFile.id);
    expect(a.rawRecords.map((record) => record.id)).toEqual(b.rawRecords.map((record) => record.id));
    expect(a.records.map((record) => record.id)).toEqual(b.records.map((record) => record.id));
    expect(a.participants.map((participant) => participant.id)).toEqual(
      b.participants.map((participant) => participant.id),
    );
  });

  it("AC-12 isolates modified exports and does not deduplicate across them", async () => {
    const original = await parseFixture("android_dmy_24h_basic.txt");
    const bytes = new TextEncoder().encode(
      "17.08.26, 13:45 - Alice: Hallo\n17.08.26, 13:46 - Bob: Hi modified\n",
    );
    const modified = parseWhatsAppExport({ bytes, fileName: "modified.txt" });
    expect(modified.sourceFile.id).not.toBe(original.sourceFile.id);
    expect(modified.conversation?.id).not.toBe(original.conversation?.id);
    expect(modified.records).toHaveLength(2);
  });

  it("AC-13 resolves Message → RawRecord → SourceSpan → SourceFile provenance", async () => {
    const result = await parseFixture("android_dmy_24h_basic.txt");
    for (const record of result.records) {
      const raw = result.rawRecords.find((candidate) => candidate.id === record.rawRecordId);
      expect(raw).toBeDefined();
      const span = result.sourceSpans.find((candidate) => candidate.id === raw?.sourceSpanId);
      expect(span).toBeDefined();
      expect(span?.sourceFileId).toBe(result.sourceFile.id);
    }
  });

  it("AC-14 does not leak a private body into issue messages", () => {
    const secret = "DO_NOT_LEAK_SYNTHETIC_SECRET_123";
    const bytes = new TextEncoder().encode(`31.02.26, 13:45 - Alice: ${secret}\n`);
    const result = parseWhatsAppExport({ bytes, fileName: "invalid.txt" }, { dateOrder: "DMY" });
    expect(result.issues.map((issue) => issue.message).join("\n")).not.toContain(secret);
  });

  it("AC-15 parser source has no network dependency", () => {
    const source = readFileSync(fileURLToPath(new URL("../src/parser.ts", import.meta.url)), "utf8");
    expect(source).not.toMatch(/\bfetch\s*\(/u);
    expect(source).not.toMatch(/node:https?|https?:\/\//u);
  });

  it("AC-16 preserves source order with duplicate or decreasing timestamps", async () => {
    const duplicate = await parseFixture("duplicate_timestamps.txt");
    expect(duplicate.records.map((record) => record.sequenceIndex)).toEqual([0, 1]);
    const decreasing = await parseFixture("non_monotonic_timestamps.txt");
    expect(decreasing.records.map((record) => record.sequenceIndex)).toEqual([0, 1]);
    expect(decreasing.issues.some((issue) => issue.code === "NON_MONOTONIC_LOCAL_TIMESTAMP")).toBe(
      true,
    );
  });

  it("AC-17 processes mixed LF/CRLF and documents newlineStyle=mixed", async () => {
    const result = await parseFixture("mixed_newlines.txt");
    expect(result.sourceFile.newlineStyle).toBe("mixed");
    expect(result.records).toHaveLength(3);
  });

  it("AC-18 parses a generated 100,000-record export without recursion failure", () => {
    const chunks: string[] = [];
    for (let i = 0; i < 100_000; i += 1) {
      chunks.push(`17.08.26, 13:45 - ${i % 2 === 0 ? "Alice" : "Bob"}: msg ${i}\n`);
    }
    const result = parseWhatsAppExport(
      { bytes: new TextEncoder().encode(chunks.join("")), fileName: "large.txt" },
      { dateOrder: "DMY", preserveRawText: false },
    );
    expect(result.records).toHaveLength(100_000);
    expect(result.status).toBe("success");
  });
});

describe("parser boundary cases", () => {
  it("supports UTF-8 BOM", async () => {
    const result = await parseFixture("bom_utf8.txt");
    expect(result.sourceFile.hadBom).toBe(true);
    expect(result.records).toHaveLength(1);
  });

  it("documents mixed header styles", async () => {
    const result = await parseFixture("mixed_header_styles.txt");
    expect(result.detectedFormat.envelope).toBe("mixed");
    expect(result.issues.some((issue) => issue.code === "MIXED_HEADER_STYLE")).toBe(true);
  });

  it("documents inconsistent date formats", async () => {
    const result = await parseFixture("mixed_date_formats.txt");
    expect(result.issues.some((issue) => issue.code === "MIXED_OR_INCONSISTENT_DATE_FORMAT")).toBe(
      true,
    );
  });

  it("retains orphan preamble text", async () => {
    const result = await parseFixture("orphan_preamble.txt");
    expect(result.rawRecords[0]?.kind).toBe("orphan_preamble");
    expect(result.issues.some((issue) => issue.code === "ORPHAN_PREAMBLE_TEXT")).toBe(true);
  });

  it("documents the header-like-content limitation deterministically", async () => {
    const result = await parseFixture("header_like_content_limitation.txt", { dateOrder: "DMY" });
    expect(result.records).toHaveLength(3);
  });
});
