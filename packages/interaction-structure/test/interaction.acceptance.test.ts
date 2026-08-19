import { describe, expect, it } from "vitest";
import { reconstructInteractionStructure } from "../src/index.js";
import { input, message, systemEvent } from "./helpers.js";

describe("V0.2 interaction structure acceptance criteria", () => {
  it("AC-01 groups a rapid same-speaker burst", () => {
    const result = reconstructInteractionStructure(
      input([
        message(0, "A", "2026-08-18T09:00"),
        message(1, "A", "2026-08-18T09:02"),
        message(2, "A", "2026-08-18T09:04"),
      ]),
    );
    expect(result.turns).toHaveLength(1);
    expect(result.turns[0]?.messageIds).toEqual(["msg_0", "msg_1", "msg_2"]);
  });

  it("AC-02 speaker changes always start a new turn", () => {
    const result = reconstructInteractionStructure(
      input([message(0, "A", "2026-08-18T09:00"), message(1, "B", "2026-08-18T09:01")]),
    );
    expect(result.turns).toHaveLength(2);
    expect(result.turns[1]?.boundaryReason).toBe("speaker_change");
  });

  it("AC-03 splits a long same-speaker gap", () => {
    const result = reconstructInteractionStructure(
      input([message(0, "A", "2026-08-18T09:00"), message(1, "A", "2026-08-18T09:06")]),
    );
    expect(result.turns).toHaveLength(2);
    expect(result.turns[1]?.boundaryReason).toBe("gap_exceeded");
  });

  it("AC-04 treats a SystemEvent as a same-speaker merge barrier", () => {
    const result = reconstructInteractionStructure(
      input([
        message(0, "A", "2026-08-18T09:00"),
        systemEvent(1, "2026-08-18T09:01"),
        message(2, "A", "2026-08-18T09:02"),
      ]),
    );
    expect(result.turns).toHaveLength(2);
    expect(result.turns[1]?.boundaryReason).toBe("system_event_barrier");
    expect(result.summary.systemEventCount).toBe(1);
  });

  it("AC-05 conservatively splits unresolved timestamp boundaries", () => {
    const result = reconstructInteractionStructure(
      input([
        message(0, "A", "2026-08-18T09:00"),
        message(1, "A", "2026-08-18T09:01", "ambiguous"),
      ]),
    );
    expect(result.turns).toHaveLength(2);
    expect(result.turns[1]?.boundaryStatus).toBe("ambiguous");
    expect(result.turns[1]?.boundaryReason).toBe("timestamp_unresolved");
  });

  it("AC-06 sessionization is configurable", () => {
    const records = [
      message(0, "A", "2026-08-18T09:00"),
      message(1, "B", "2026-08-18T10:00"),
    ];
    expect(reconstructInteractionStructure(input(records)).sessions).toHaveLength(1);
    expect(
      reconstructInteractionStructure(input(records), { session: { gapThresholdMinutes: 30 } })
        .sessions,
    ).toHaveLength(2);
  });

  it("AC-07 keeps exact threshold in-session and splits only above it", () => {
    const exact = reconstructInteractionStructure(
      input([message(0, "A", "2026-08-18T09:00"), message(1, "B", "2026-08-18T11:00")]),
    );
    const above = reconstructInteractionStructure(
      input([message(0, "A", "2026-08-18T09:00"), message(1, "B", "2026-08-18T11:01")]),
    );
    expect(exact.sessions).toHaveLength(1);
    expect(above.sessions).toHaveLength(2);
  });

  it("AC-08 sessions contain no semantic event labels", () => {
    const result = reconstructInteractionStructure(
      input([message(0, "A", "2026-08-18T09:00"), message(1, "B", "2026-08-18T09:01")]),
    );
    expect(Object.keys(result.sessions[0] ?? {})).not.toContain("eventType");
    expect(Object.keys(result.sessions[0] ?? {})).not.toContain("conflict");
  });

  it("AC-09 creates a primary adjacency response candidate", () => {
    const result = reconstructInteractionStructure(
      input([message(0, "A", "2026-08-18T09:00"), message(1, "B", "2026-08-18T09:01")]),
    );
    expect(result.responseLinks).toHaveLength(1);
    expect(result.responseLinks[0]).toMatchObject({
      fromTurnId: result.turns[1]?.id,
      toTurnId: result.turns[0]?.id,
      basis: "adjacency",
      relation: "responds_to",
      rank: 1,
    });
  });

  it("AC-10 allows many-to-many response candidates", () => {
    const result = reconstructInteractionStructure(
      input([
        message(0, "B", "2026-08-18T09:00"),
        message(1, "A", "2026-08-18T09:01"),
        message(2, "B", "2026-08-18T09:02"),
        message(3, "A", "2026-08-18T09:03"),
      ]),
    );
    const from = result.turns[3]?.id;
    const links = result.responseLinks.filter((link) => link.fromTurnId === from);
    expect(links.length).toBeGreaterThanOrEqual(2);
    expect(links.some((link) => link.basis === "adjacency")).toBe(true);
    expect(links.some((link) => link.basis === "recency_candidate")).toBe(true);
  });

  it("AC-11 abstains when there is no prior response candidate", () => {
    const result = reconstructInteractionStructure(input([message(0, "A", "2026-08-18T09:00")]));
    expect(result.responseLinks).toHaveLength(0);
  });

  it("AC-12 does not link across sessions by default", () => {
    const result = reconstructInteractionStructure(
      input([message(0, "A", "2026-08-18T09:00"), message(1, "B", "2026-08-18T09:40")]),
      { session: { gapThresholdMinutes: 30 } },
    );
    expect(result.sessions).toHaveLength(2);
    expect(result.responseLinks).toHaveLength(0);
  });

  it("AC-13 can emit an explicitly uncertain cross-session candidate", () => {
    const result = reconstructInteractionStructure(
      input([message(0, "A", "2026-08-18T09:00"), message(1, "B", "2026-08-18T09:40")]),
      {
        session: { gapThresholdMinutes: 30 },
        responseLinks: { allowCrossSessionCandidates: true },
      },
    );
    expect(result.responseLinks).toHaveLength(1);
    expect(result.responseLinks[0]).toMatchObject({
      basis: "cross_session_recency",
      relation: "unknown",
      rank: 2,
    });
    expect(result.responseLinks[0]?.uncertainty.reasons).toContain("cross_session_candidate");
  });

  it("AC-14 groups locally continuous turns into one episode", () => {
    const result = reconstructInteractionStructure(
      input([
        message(0, "A", "2026-08-18T09:00"),
        message(1, "B", "2026-08-18T09:10"),
        message(2, "A", "2026-08-18T09:20"),
      ]),
    );
    expect(result.episodes).toHaveLength(1);
    expect(result.episodes[0]?.turnIds).toHaveLength(3);
  });

  it("AC-15 splits episodes on the local episode gap while staying in one session", () => {
    const result = reconstructInteractionStructure(
      input([message(0, "A", "2026-08-18T09:00"), message(1, "B", "2026-08-18T09:45")]),
    );
    expect(result.sessions).toHaveLength(1);
    expect(result.episodes).toHaveLength(2);
    expect(result.episodes[1]?.boundaryReason).toBe("gap_exceeded");
  });

  it("AC-16 remains semantically neutral", () => {
    const result = reconstructInteractionStructure(
      input([message(0, "A", "2026-08-18T09:00"), message(1, "B", "2026-08-18T09:01")]),
    );
    const serialized = JSON.stringify(result);
    expect(serialized).not.toMatch(/"(conflict|support|attachment|personality|bigFive)"\s*:/u);
  });

  it("AC-17 creates Turn → Message provenance edges", () => {
    const result = reconstructInteractionStructure(
      input([message(0, "A", "2026-08-18T09:00"), message(1, "A", "2026-08-18T09:01")]),
    );
    const turn = result.turns[0]!;
    for (const messageId of turn.messageIds) {
      expect(
        result.evidenceEdges.some(
          (edge) =>
            edge.fromId === turn.id && edge.relation === "derived_from" && edge.toId === messageId,
        ),
      ).toBe(true);
    }
  });

  it("AC-18 creates Turn → Session and Turn → Episode memberships", () => {
    const result = reconstructInteractionStructure(input([message(0, "A", "2026-08-18T09:00")]));
    const turnId = result.turns[0]!.id;
    expect(
      result.evidenceEdges.some(
        (edge) => edge.fromId === turnId && edge.toType === "temporal_session" && edge.relation === "member_of",
      ),
    ).toBe(true);
    expect(
      result.evidenceEdges.some(
        (edge) => edge.fromId === turnId && edge.toType === "interaction_episode" && edge.relation === "member_of",
      ),
    ).toBe(true);
  });

  it("AC-19 produces deterministic IDs on exact rerun", () => {
    const data = input([
      message(0, "A", "2026-08-18T09:00"),
      message(1, "B", "2026-08-18T09:01"),
    ]);
    const a = reconstructInteractionStructure(data);
    const b = reconstructInteractionStructure(data);
    expect(a.configHash).toBe(b.configHash);
    expect(a.turns.map((turn) => turn.id)).toEqual(b.turns.map((turn) => turn.id));
    expect(a.responseLinks.map((link) => link.id)).toEqual(b.responseLinks.map((link) => link.id));
    expect(a.episodes.map((episode) => episode.id)).toEqual(b.episodes.map((episode) => episode.id));
  });

  it("AC-20 versions derivations through configHash", () => {
    const data = input([message(0, "A", "2026-08-18T09:00"), message(1, "A", "2026-08-18T09:04")]);
    const a = reconstructInteractionStructure(data);
    const b = reconstructInteractionStructure(data, { turn: { sameSpeakerGapMinutes: 3 } });
    expect(a.configHash).not.toBe(b.configHash);
    expect(a.turns.map((turn) => turn.id)).not.toEqual(b.turns.map((turn) => turn.id));
  });

  it("AC-21 preserves source order despite non-monotonic local time", () => {
    const result = reconstructInteractionStructure(
      input([message(0, "A", "2026-08-18T10:00"), message(1, "A", "2026-08-18T09:59")]),
    );
    expect(result.turns.map((turn) => turn.sequenceRange.from)).toEqual([0, 1]);
    expect(result.turns[1]?.boundaryReason).toBe("timestamp_non_monotonic");
  });

  it("AC-22 structurally supports more than two participants", () => {
    const result = reconstructInteractionStructure(
      input(
        [
          message(0, "A", "2026-08-18T09:00"),
          message(1, "B", "2026-08-18T09:01"),
          message(2, "C", "2026-08-18T09:02"),
        ],
        ["A", "B", "C"],
      ),
    );
    expect(result.turns).toHaveLength(3);
    expect(new Set(result.turns.map((turn) => turn.participantId)).size).toBe(3);
  });

  it("AC-23 keeps response-link search bounded on a large synthetic input", () => {
    const records = Array.from({ length: 20_000 }, (_, i) =>
      message(i, i % 2 === 0 ? "A" : "B", `2026-08-${String(1 + Math.floor(i / 1440)).padStart(2, "0")}T${String(Math.floor((i % 1440) / 60)).padStart(2, "0")}:${String(i % 60).padStart(2, "0")}`),
    );
    const result = reconstructInteractionStructure(input(records));
    expect(result.turns).toHaveLength(20_000);
    expect(result.responseLinks.length).toBeLessThanOrEqual(20_000 * 3);
  });
});
