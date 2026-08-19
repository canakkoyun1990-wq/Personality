import * as z from "zod";
import {
  CanonicalRecordSchema,
  ConversationSchema,
  ParticipantSchema,
  SourceFileSchema,
  SourceSpanSchema,
} from "@pbm/core-schema";

export type DateOrder = "auto" | "DMY" | "MDY" | "YMD";

export interface WhatsAppExportInput {
  bytes: Uint8Array;
  fileName?: string;
}

export interface WhatsAppParserOptions {
  dateOrder?: DateOrder;
  sourceTimeZone?: string;
  preserveRawText?: boolean;
}

export type RawRecordKind = "header_record" | "orphan_preamble" | "unparsed";

export const RawRecordSchema = z.object({
  id: z.string().min(1),
  sourceFileId: z.string().min(1),
  sourceSpanId: z.string().min(1),
  sequenceIndex: z.number().int().nonnegative(),
  kind: z.enum(["header_record", "orphan_preamble", "unparsed"]),
  rawText: z.string().nullable(),
});
export type RawRecord = z.infer<typeof RawRecordSchema>;

export const FormatCandidateSupportSchema = z.object({
  description: z.string(),
  matchingHeaderCount: z.number().int().nonnegative(),
  rejectedHeaderCount: z.number().int().nonnegative(),
});
export type FormatCandidateSupport = z.infer<typeof FormatCandidateSupportSchema>;

export const DetectedFormatSchema = z.object({
  status: z.enum(["resolved", "ambiguous", "mixed"]),
  envelope: z.enum(["dash", "bracket", "mixed", "unknown"]),
  dateOrder: z.enum(["DMY", "MDY", "YMD", "ambiguous", "unknown"]),
  dateSeparators: z.array(z.enum([".", "/", "-"])),
  yearWidths: z.array(z.union([z.literal(2), z.literal(4)])),
  clock: z.enum(["12h", "24h", "mixed", "unknown"]),
  seconds: z.enum(["present", "absent", "mixed", "unknown"]),
  candidateSupport: z.array(FormatCandidateSupportSchema),
});
export type DetectedFormat = z.infer<typeof DetectedFormatSchema>;

export type ParseIssueSeverity = "info" | "warning" | "error" | "fatal";

export const ParseIssueCodeSchema = z.enum([
  "EMPTY_INPUT",
  "UNSUPPORTED_ENCODING",
  "NO_RECORD_HEADERS_FOUND",
  "AMBIGUOUS_FORMAT_PROFILE",
  "AMBIGUOUS_DATE_ORDER",
  "MIXED_HEADER_STYLE",
  "MIXED_OR_INCONSISTENT_DATE_FORMAT",
  "INVALID_TIMESTAMP",
  "ORPHAN_PREAMBLE_TEXT",
  "UNPARSED_SOURCE_REGION",
  "EMPTY_SENDER",
  "NON_MONOTONIC_LOCAL_TIMESTAMP",
  "FILE_EXTENSION_UNEXPECTED",
]);
export type ParseIssueCode = z.infer<typeof ParseIssueCodeSchema>;

export const ParseIssueSchema = z.object({
  id: z.string().min(1),
  code: ParseIssueCodeSchema,
  severity: z.enum(["info", "warning", "error", "fatal"]),
  sourceSpanId: z.string().optional(),
  rawRecordId: z.string().optional(),
  sequenceIndex: z.number().int().nonnegative().optional(),
  message: z.string(),
  details: z.record(z.string(), z.unknown()).optional(),
});
export type ParseIssue = z.infer<typeof ParseIssueSchema>;

export const ImportSummarySchema = z.object({
  byteLength: z.number().int().nonnegative(),
  lineCount: z.number().int().nonnegative(),
  rawRecordCount: z.number().int().nonnegative(),
  canonicalRecordCount: z.number().int().nonnegative(),
  messageCount: z.number().int().nonnegative(),
  systemEventCount: z.number().int().nonnegative(),
  participantCount: z.number().int().nonnegative(),
  resolvedTimestampCount: z.number().int().nonnegative(),
  ambiguousTimestampCount: z.number().int().nonnegative(),
  invalidTimestampCount: z.number().int().nonnegative(),
  issueCounts: z.object({
    info: z.number().int().nonnegative(),
    warning: z.number().int().nonnegative(),
    error: z.number().int().nonnegative(),
    fatal: z.number().int().nonnegative(),
  }),
  firstResolvedLocalDateTime: z.string().nullable(),
  lastResolvedLocalDateTime: z.string().nullable(),
});
export type ImportSummary = z.infer<typeof ImportSummarySchema>;

export const ImportResultSchema = z.object({
  status: z.enum(["success", "partial", "failed"]),
  schemaVersion: z.string(),
  parserVersion: z.string(),
  sourceFile: SourceFileSchema,
  detectedFormat: DetectedFormatSchema,
  conversation: ConversationSchema.nullable(),
  sourceSpans: z.array(SourceSpanSchema),
  rawRecords: z.array(RawRecordSchema),
  participants: z.array(ParticipantSchema),
  records: z.array(CanonicalRecordSchema),
  issues: z.array(ParseIssueSchema),
  summary: ImportSummarySchema,
});
export type ImportResult = z.infer<typeof ImportResultSchema>;
