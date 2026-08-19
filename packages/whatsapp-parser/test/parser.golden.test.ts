import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { parseWhatsAppExport } from "../src/index.js";

const fixtureDir = fileURLToPath(new URL("../../../tests/synthetic-fixtures/", import.meta.url));

function project(name: string) {
  const result = parseWhatsAppExport({
    bytes: new Uint8Array(readFileSync(`${fixtureDir}${name}`)),
    fileName: name,
  });
  return {
    status: result.status,
    format: {
      envelope: result.detectedFormat.envelope,
      dateOrder: result.detectedFormat.dateOrder,
      clock: result.detectedFormat.clock,
    },
    participants: result.participants.map((participant) => participant.displayName),
    records: result.records.map((record) =>
      record.type === "message"
        ? {
            type: record.type,
            sender: record.senderRaw,
            text: record.text,
            timestamp: record.timestamp.localDateTime,
          }
        : {
            type: record.type,
            text: record.text,
            timestamp: record.timestamp.localDateTime,
          },
    ),
    issueCodes: result.issues.map((issue) => issue.code),
  };
}

describe("golden synthetic exports", () => {
  it("matches the basic Android projection", () => {
    expect(project("android_dmy_24h_basic.txt")).toEqual({
      status: "success",
      format: { envelope: "dash", dateOrder: "DMY", clock: "24h" },
      participants: ["Alice", "Bob"],
      records: [
        { type: "message", sender: "Alice", text: "Hallo", timestamp: "2026-08-17T13:45" },
        { type: "message", sender: "Bob", text: "Hi", timestamp: "2026-08-17T13:46" },
        {
          type: "system_event",
          text: "Messages and calls are end-to-end encrypted.",
          timestamp: "2026-08-17T13:47",
        },
      ],
      issueCodes: [],
    });
  });

  it("matches the multiline projection", () => {
    expect(project("multiline_message.txt").records).toEqual([
      {
        type: "message",
        sender: "Alice",
        text: "Erste Zeile\nzweite Zeile\ndritte Zeile",
        timestamp: "2026-08-17T13:45",
      },
      { type: "message", sender: "Bob", text: "Antwort", timestamp: "2026-08-17T13:46" },
    ]);
  });
});
