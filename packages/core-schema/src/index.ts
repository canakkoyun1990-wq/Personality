import * as z from "zod";

export const CORE_SCHEMA_VERSION = "0.1.0" as const;

export const ProducerRefSchema = z.object({
  name: z.string().min(1),
  version: z.string().min(1),
});
export type ProducerRef = z.infer<typeof ProducerRefSchema>;

export const SourceFileSchema = z.object({
  id: z.string().min(1),
  fileName: z.string().nullable(),
  byteLength: z.number().int().nonnegative(),
  sha256: z.string().regex(/^[a-f0-9]{64}$/),
  encoding: z.literal("utf-8"),
  hadBom: z.boolean(),
  newlineStyle: z.enum(["lf", "crlf", "mixed", "none"]),
});
export type SourceFile = z.infer<typeof SourceFileSchema>;

export const SourceSpanSchema = z
  .object({
    id: z.string().min(1),
    sourceFileId: z.string().min(1),
    byteStart: z.number().int().nonnegative(),
    byteEnd: z.number().int().nonnegative(),
    lineStart: z.number().int().positive(),
    lineEnd: z.number().int().positive(),
  })
  .refine((value: { byteEnd: number; byteStart: number }) => value.byteEnd >= value.byteStart, {
    message: "byteEnd must be >= byteStart",
  })
  .refine((value: { lineEnd: number; lineStart: number }) => value.lineEnd >= value.lineStart, {
    message: "lineEnd must be >= lineStart",
  });
export type SourceSpan = z.infer<typeof SourceSpanSchema>;

export const CanonicalTimestampSchema = z.object({
  raw: z.string(),
  precision: z.enum(["minute", "second"]),
  status: z.enum(["resolved", "ambiguous", "invalid"]),
  localDateTime: z.string().nullable(),
  candidateLocalDateTimes: z.array(z.string()).optional(),
  dateOrder: z.enum(["DMY", "MDY", "YMD", "ambiguous", "unknown"]),
  sourceTimeZone: z.string().nullable(),
});
export type CanonicalTimestamp = z.infer<typeof CanonicalTimestampSchema>;

export const ConversationSchema = z.object({
  id: z.string().min(1),
  sourceFileId: z.string().min(1),
  sourceLabel: z.string().nullable(),
  titleHint: z.string().nullable(),
  conversationType: z.literal("unknown"),
});
export type Conversation = z.infer<typeof ConversationSchema>;

export const ParticipantSchema = z.object({
  id: z.string().min(1),
  conversationId: z.string().min(1),
  displayName: z.string(),
  participantKey: z.string().min(1),
  firstSeenSequenceIndex: z.number().int().nonnegative(),
});
export type Participant = z.infer<typeof ParticipantSchema>;

const CanonicalRecordBaseShape = {
  id: z.string().min(1),
  conversationId: z.string().min(1),
  rawRecordId: z.string().min(1),
  sourceSpanId: z.string().min(1),
  sequenceIndex: z.number().int().nonnegative(),
  timestamp: CanonicalTimestampSchema,
  schemaVersion: z.string().min(1),
  producer: ProducerRefSchema,
};

export const MessageSchema = z.object({
  ...CanonicalRecordBaseShape,
  type: z.literal("message"),
  participantId: z.string().min(1),
  senderRaw: z.string(),
  text: z.string(),
});
export type Message = z.infer<typeof MessageSchema>;

export const SystemEventSchema = z.object({
  ...CanonicalRecordBaseShape,
  type: z.literal("system_event"),
  text: z.string(),
});
export type SystemEvent = z.infer<typeof SystemEventSchema>;

export const CanonicalRecordSchema = z.discriminatedUnion("type", [
  MessageSchema,
  SystemEventSchema,
]);
export type CanonicalRecord = z.infer<typeof CanonicalRecordSchema>;
