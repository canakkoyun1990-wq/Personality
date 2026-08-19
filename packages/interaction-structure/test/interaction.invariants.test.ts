import { describe, expect, it } from "vitest";
import { reconstructInteractionStructure } from "../src/index.js";
import { input, message } from "./helpers.js";

describe("V0.2 invariants", () => {
  it("assigns every message to exactly one turn and every turn to one session/episode", () => {
    const result = reconstructInteractionStructure(
      input([
        message(0, "A", "2026-08-18T09:00"),
        message(1, "A", "2026-08-18T09:01"),
        message(2, "B", "2026-08-18T09:02"),
        message(3, "A", "2026-08-18T09:40"),
      ]),
    );

    const messageIds = result.turns.flatMap((turn) => turn.messageIds);
    expect(messageIds).toHaveLength(4);
    expect(new Set(messageIds).size).toBe(4);

    for (const turn of result.turns) {
      expect(result.sessions.filter((session) => session.turnIds.includes(turn.id))).toHaveLength(1);
      expect(result.episodes.filter((episode) => episode.turnIds.includes(turn.id))).toHaveLength(1);
    }
  });

  it("allows multiple outgoing response candidates without duplicate identity", () => {
    const result = reconstructInteractionStructure(
      input([
        message(0, "B", "2026-08-18T09:00"),
        message(1, "A", "2026-08-18T09:01"),
        message(2, "B", "2026-08-18T09:02"),
        message(3, "A", "2026-08-18T09:03"),
      ]),
    );
    expect(new Set(result.responseLinks.map((link) => link.id)).size).toBe(result.responseLinks.length);
  });

  it("rejects an episode threshold above the session threshold", () => {
    expect(() =>
      reconstructInteractionStructure(input([message(0, "A", "2026-08-18T09:00")]), {
        session: { gapThresholdMinutes: 30 },
        episodes: { gapThresholdMinutes: 60 },
      }),
    ).toThrow(/episodes\.gapThresholdMinutes/u);
  });

  it("rejects input not supplied in strict source order rather than re-sorting it", () => {
    expect(() =>
      reconstructInteractionStructure(
        input([message(1, "A", "2026-08-18T09:01"), message(0, "B", "2026-08-18T09:00")]),
      ),
    ).toThrow(/source-order/u);
  });
});
