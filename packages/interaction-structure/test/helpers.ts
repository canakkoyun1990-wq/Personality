import type {
  CanonicalRecord,
  CanonicalTimestamp,
  Conversation,
  Message,
  Participant,
  SystemEvent,
} from "@pbm/core-schema";
import type { InteractionStructureInput } from "../src/types.js";

const conversation: Conversation = {
  id: "cv_test",
  sourceFileId: "sf_test",
  sourceLabel: "synthetic.txt",
  titleHint: "synthetic",
  conversationType: "unknown",
};

export function participant(id: string): Participant {
  return {
    id,
    conversationId: conversation.id,
    displayName: id,
    participantKey: id,
    firstSeenSequenceIndex: 0,
  };
}

function timestamp(value: string | null, status: CanonicalTimestamp["status"] = "resolved"): CanonicalTimestamp {
  return {
    raw: value ?? "?",
    precision: "minute",
    status,
    localDateTime: status === "resolved" ? value : null,
    ...(status === "ambiguous" && value ? { candidateLocalDateTimes: [value] } : {}),
    dateOrder: status === "resolved" ? "DMY" : status === "ambiguous" ? "ambiguous" : "unknown",
    sourceTimeZone: null,
  };
}

export function message(
  sequenceIndex: number,
  participantId: string,
  localDateTime: string | null,
  status: CanonicalTimestamp["status"] = "resolved",
): Message {
  return {
    id: `msg_${sequenceIndex}`,
    conversationId: conversation.id,
    rawRecordId: `rr_${sequenceIndex}`,
    sourceSpanId: `sp_${sequenceIndex}`,
    sequenceIndex,
    timestamp: timestamp(localDateTime, status),
    schemaVersion: "0.1.0",
    producer: { name: "whatsapp-parser", version: "0.1.0" },
    type: "message",
    participantId,
    senderRaw: participantId,
    text: `synthetic ${sequenceIndex}`,
  };
}

export function systemEvent(sequenceIndex: number, localDateTime: string): SystemEvent {
  return {
    id: `sys_${sequenceIndex}`,
    conversationId: conversation.id,
    rawRecordId: `rr_${sequenceIndex}`,
    sourceSpanId: `sp_${sequenceIndex}`,
    sequenceIndex,
    timestamp: timestamp(localDateTime),
    schemaVersion: "0.1.0",
    producer: { name: "whatsapp-parser", version: "0.1.0" },
    type: "system_event",
    text: "synthetic system event",
  };
}

export function input(records: CanonicalRecord[], participantIds = ["A", "B"]): InteractionStructureInput {
  return {
    conversation,
    participants: participantIds.map(participant),
    records,
  };
}
