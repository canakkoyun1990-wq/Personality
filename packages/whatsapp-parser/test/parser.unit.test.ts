import { describe, expect, it } from "vitest";
import { parseWhatsAppExport } from "../src/index.js";

function parse(text: string, fileName = "synthetic.txt", options = {}) {
  return parseWhatsAppExport({ bytes: new TextEncoder().encode(text), fileName }, options);
}

describe("parser unit behavior", () => {
  it("fails on empty input", () => {
    const result = parseWhatsAppExport({ bytes: new Uint8Array(), fileName: "empty.txt" });
    expect(result.status).toBe("failed");
    expect(result.issues.some((issue) => issue.code === "EMPTY_INPUT")).toBe(true);
  });

  it("fails on invalid UTF-8", () => {
    const result = parseWhatsAppExport({
      bytes: new Uint8Array([0xc3, 0x28]),
      fileName: "invalid.txt",
    });
    expect(result.status).toBe("failed");
    expect(result.issues.some((issue) => issue.code === "UNSUPPORTED_ENCODING")).toBe(true);
  });

  it("warns on an unexpected file extension without rejecting parseable content", () => {
    const result = parse("17.08.26, 13:45 - Alice: hi\n", "chat.log");
    expect(result.status).toBe("success");
    expect(result.issues.some((issue) => issue.code === "FILE_EXTENSION_UNEXPECTED")).toBe(true);
  });

  it("maps two-digit years into 2000–2099", () => {
    const result = parse("17.08.09, 13:45 - Alice: hi\n");
    expect(result.records[0]?.timestamp.localDateTime).toBe("2009-08-17T13:45");
  });

  it("supports explicit two-digit YMD", () => {
    const result = parse("26/08/17, 13:45 - Alice: hi\n", "chat.txt", { dateOrder: "YMD" });
    expect(result.records[0]?.timestamp.localDateTime).toBe("2026-08-17T13:45");
  });

  it("preserves an empty message body", () => {
    const result = parse("17.08.26, 13:45 - Alice: \n");
    expect(result.records[0]).toMatchObject({ type: "message", text: "" });
  });

  it("keeps source order authoritative when timestamps are equal", () => {
    const result = parse(
      "17.08.26, 13:45 - Alice: first\n17.08.26, 13:45 - Bob: second\n",
    );
    expect(result.records.map((record) => record.sequenceIndex)).toEqual([0, 1]);
    expect(result.records.map((record) => (record.type === "message" ? record.text : ""))).toEqual([
      "first",
      "second",
    ]);
  });

  it("does not invent a timezone", () => {
    const result = parse("17.08.26, 13:45 - Alice: hi\n");
    expect(result.records[0]?.timestamp.sourceTimeZone).toBeNull();
  });

  it("stores an explicitly supplied timezone only as metadata", () => {
    const result = parse("17.08.26, 13:45 - Alice: hi\n", "chat.txt", {
      sourceTimeZone: "Europe/Berlin",
    });
    expect(result.records[0]?.timestamp.sourceTimeZone).toBe("Europe/Berlin");
    expect(result.records[0]?.timestamp.localDateTime).toBe("2026-08-17T13:45");
  });
});
