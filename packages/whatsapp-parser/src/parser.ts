import type {
  CanonicalRecord,
  CanonicalTimestamp,
  Conversation,
  Message,
  Participant,
  SourceFile,
  SourceSpan,
  SystemEvent,
} from "@pbm/core-schema";
import { CORE_SCHEMA_VERSION } from "@pbm/core-schema";
import { sha256Hex, stableId } from "./hash.js";
import {
  ImportResultSchema,
  type DateOrder,
  type DetectedFormat,
  type FormatCandidateSupport,
  type ImportResult,
  type ImportSummary,
  type ParseIssue,
  type ParseIssueCode,
  type ParseIssueSeverity,
  type RawRecord,
  type WhatsAppExportInput,
  type WhatsAppParserOptions,
} from "./types.js";

export const PARSER_VERSION = "0.1.0" as const;

interface IndexedLine {
  number: number;
  text: string;
  byteStart: number;
  byteContentEnd: number;
  byteEnd: number;
  newline: "lf" | "crlf" | "none";
}

interface ParsedHeader {
  envelope: "dash" | "bracket";
  dateRaw: string;
  timeRaw: string;
  payload: string;
  dateSeparator: "." | "/" | "-";
  dateParts: [string, string, string];
  clock: "12h" | "24h";
  hasSeconds: boolean;
  dashChar?: "-" | "–";
}

interface HeaderAtLine {
  lineIndex: number;
  header: ParsedHeader;
}

interface DateParseResult {
  isoDate: string;
  yearWidth: 2 | 4;
}

interface TimeParseResult {
  isoTime: string;
  precision: "minute" | "second";
  clock: "12h" | "24h";
}

interface FormatAnalysis {
  detectedFormat: DetectedFormat;
  resolvedDateOrder: Exclude<DateOrder, "auto"> | null;
  globallyAmbiguousDateOrders: Array<Exclude<DateOrder, "auto">>;
  mixedDateOrder: boolean;
}

const UTF8_BOM = [0xef, 0xbb, 0xbf] as const;
const ORDER_LIST: Array<Exclude<DateOrder, "auto">> = ["DMY", "MDY", "YMD"];

function isBom(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 3 &&
    bytes[0] === UTF8_BOM[0] &&
    bytes[1] === UTF8_BOM[1] &&
    bytes[2] === UTF8_BOM[2]
  );
}

function decodeUtf8(bytes: Uint8Array): string {
  return new TextDecoder("utf-8", { fatal: true }).decode(bytes);
}

function detectNewlineStyle(lines: IndexedLine[]): SourceFile["newlineStyle"] {
  const styles = new Set(lines.map((line) => line.newline).filter((value) => value !== "none"));
  if (styles.size === 0) return "none";
  if (styles.size > 1) return "mixed";
  return styles.has("crlf") ? "crlf" : "lf";
}

function indexLines(bytes: Uint8Array): IndexedLine[] {
  if (bytes.length === 0) return [];

  const lines: IndexedLine[] = [];
  let start = 0;
  let lineNumber = 1;

  for (let i = 0; i < bytes.length; i += 1) {
    if (bytes[i] !== 0x0a) continue;
    const hasCr = i > start && bytes[i - 1] === 0x0d;
    const contentEnd = hasCr ? i - 1 : i;
    const segment = bytes.slice(start, contentEnd);
    lines.push({
      number: lineNumber,
      text: decodeUtf8(segment),
      byteStart: start,
      byteContentEnd: contentEnd,
      byteEnd: i + 1,
      newline: hasCr ? "crlf" : "lf",
    });
    start = i + 1;
    lineNumber += 1;
  }

  if (start < bytes.length) {
    lines.push({
      number: lineNumber,
      text: decodeUtf8(bytes.slice(start)),
      byteStart: start,
      byteContentEnd: bytes.length,
      byteEnd: bytes.length,
      newline: "none",
    });
  }

  return lines;
}

function parseDateShape(raw: string): {
  parts: [string, string, string];
  separator: "." | "/" | "-";
} | null {
  const match = raw.match(/^(\d{1,4})([.\/-])(\d{1,2})\2(\d{1,4})$/u);
  if (!match) return null;
  const [, a, sep, b, c] = match;
  if (!a || !b || !c || (sep !== "." && sep !== "/" && sep !== "-")) return null;
  return { parts: [a, b, c], separator: sep };
}

function parseTimeShape(raw: string): { clock: "12h" | "24h"; hasSeconds: boolean } | null {
  const match = raw.match(
    /^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:[\s\u00a0\u202f]+([AaPp][Mm]))?$/u,
  );
  if (!match) return null;
  return { clock: match[4] ? "12h" : "24h", hasSeconds: Boolean(match[3]) };
}

function parseHeaderLine(line: string): ParsedHeader | null {
  const bracket = line.match(/^\[([^,]+),[\s\u00a0\u202f]+([^\]]+)\][\s\u00a0\u202f]+(.*)$/u);
  if (bracket) {
    const dateRaw = bracket[1]?.trim();
    const timeRaw = bracket[2]?.trim();
    const payload = bracket[3] ?? "";
    if (!dateRaw || !timeRaw) return null;
    const date = parseDateShape(dateRaw);
    const time = parseTimeShape(timeRaw);
    if (!date || !time) return null;
    return {
      envelope: "bracket",
      dateRaw,
      timeRaw,
      payload,
      dateSeparator: date.separator,
      dateParts: date.parts,
      clock: time.clock,
      hasSeconds: time.hasSeconds,
    };
  }

  const dash = line.match(/^([^,]+),[\s\u00a0\u202f]+(.+?)[\s\u00a0\u202f]+([-–])[\s\u00a0\u202f]+(.*)$/u);
  if (!dash) return null;
  const dateRaw = dash[1]?.trim();
  const timeRaw = dash[2]?.trim();
  const dashChar = dash[3];
  const payload = dash[4] ?? "";
  if (!dateRaw || !timeRaw || (dashChar !== "-" && dashChar !== "–")) return null;
  const date = parseDateShape(dateRaw);
  const time = parseTimeShape(timeRaw);
  if (!date || !time) return null;
  return {
    envelope: "dash",
    dateRaw,
    timeRaw,
    payload,
    dateSeparator: date.separator,
    dateParts: date.parts,
    clock: time.clock,
    hasSeconds: time.hasSeconds,
    dashChar,
  };
}

function normalizeYear(raw: string): { year: number; width: 2 | 4 } | null {
  if (raw.length === 2) return { year: 2000 + Number(raw), width: 2 };
  if (raw.length === 4) return { year: Number(raw), width: 4 };
  return null;
}

function isLeapYear(year: number): boolean {
  return year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
}

function daysInMonth(year: number, month: number): number {
  if (month === 2) return isLeapYear(year) ? 29 : 28;
  if ([4, 6, 9, 11].includes(month)) return 30;
  return 31;
}

function parseDateByOrder(
  parts: [string, string, string],
  order: Exclude<DateOrder, "auto">,
): DateParseResult | null {
  let dayRaw: string;
  let monthRaw: string;
  let yearRaw: string;

  if (order === "DMY") {
    [dayRaw, monthRaw, yearRaw] = parts;
  } else if (order === "MDY") {
    [monthRaw, dayRaw, yearRaw] = parts;
  } else {
    [yearRaw, monthRaw, dayRaw] = parts;
  }

  const normalizedYear = normalizeYear(yearRaw);
  if (!normalizedYear) return null;
  const day = Number(dayRaw);
  const month = Number(monthRaw);
  if (!Number.isInteger(day) || !Number.isInteger(month)) return null;
  if (month < 1 || month > 12 || day < 1) return null;
  if (day > daysInMonth(normalizedYear.year, month)) return null;

  return {
    isoDate: `${String(normalizedYear.year).padStart(4, "0")}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`,
    yearWidth: normalizedYear.width,
  };
}

function candidateDateOrders(
  header: ParsedHeader,
  allowTwoDigitYmd: boolean,
): Array<Exclude<DateOrder, "auto">> {
  return ORDER_LIST.filter((order) => {
    if (order === "YMD" && !allowTwoDigitYmd && header.dateParts[0].length !== 4) return false;
    return parseDateByOrder(header.dateParts, order) !== null;
  });
}

function parseTime(raw: string): TimeParseResult | null {
  const match = raw.match(
    /^(\d{1,2}):(\d{2})(?::(\d{2}))?(?:[\s\u00a0\u202f]+([AaPp][Mm]))?$/u,
  );
  if (!match) return null;

  let hour = Number(match[1]);
  const minute = Number(match[2]);
  const second = match[3] ? Number(match[3]) : null;
  const marker = match[4]?.toUpperCase();

  if (minute < 0 || minute > 59 || (second !== null && (second < 0 || second > 59))) return null;

  if (marker) {
    if (hour < 1 || hour > 12) return null;
    if (marker === "AM") hour = hour === 12 ? 0 : hour;
    if (marker === "PM") hour = hour === 12 ? 12 : hour + 12;
  } else if (hour < 0 || hour > 23) {
    return null;
  }

  const base = `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
  return {
    isoTime: second === null ? base : `${base}:${String(second).padStart(2, "0")}`,
    precision: second === null ? "minute" : "second",
    clock: marker ? "12h" : "24h",
  };
}

function analyzeFormat(headers: HeaderAtLine[], requestedOrder: DateOrder): FormatAnalysis {
  const envelopeSet = new Set(headers.map(({ header }) => header.envelope));
  const separatorSet = new Set(headers.map(({ header }) => header.dateSeparator));
  const yearWidths = new Set<2 | 4>();
  const clockSet = new Set(headers.map(({ header }) => header.clock));
  const secondsSet = new Set(headers.map(({ header }) => header.hasSeconds));

  for (const { header } of headers) {
    const possible = candidateDateOrders(header, requestedOrder === "YMD");
    for (const order of possible) {
      const parsed = parseDateByOrder(header.dateParts, order);
      if (parsed) yearWidths.add(parsed.yearWidth);
    }
  }

  const candidateSupport: FormatCandidateSupport[] = ORDER_LIST.map((order) => {
    let matchingHeaderCount = 0;
    for (const { header } of headers) {
      const possible = candidateDateOrders(header, order === "YMD" && requestedOrder === "YMD");
      if (possible.includes(order)) matchingHeaderCount += 1;
    }
    return {
      description: `dateOrder:${order}`,
      matchingHeaderCount,
      rejectedHeaderCount: headers.length - matchingHeaderCount,
    };
  });

  let resolvedDateOrder: Exclude<DateOrder, "auto"> | null = null;
  let globallyAmbiguousDateOrders: Array<Exclude<DateOrder, "auto">> = [];
  let mixedDateOrder = false;
  let detectedDateOrder: DetectedFormat["dateOrder"] = "unknown";

  if (requestedOrder !== "auto") {
    resolvedDateOrder = requestedOrder;
    detectedDateOrder = requestedOrder;
  } else {
    let intersection = new Set<Exclude<DateOrder, "auto">>(ORDER_LIST);
    for (const { header } of headers) {
      const candidates = new Set(candidateDateOrders(header, false));
      intersection = new Set([...intersection].filter((value) => candidates.has(value)));
    }
    const values = [...intersection];
    if (values.length === 1) {
      resolvedDateOrder = values[0] ?? null;
      detectedDateOrder = values[0] ?? "unknown";
    } else if (values.length > 1) {
      globallyAmbiguousDateOrders = values;
      detectedDateOrder = "ambiguous";
    } else {
      mixedDateOrder = true;
      detectedDateOrder = "ambiguous";
    }
  }

  const envelope: DetectedFormat["envelope"] =
    envelopeSet.size === 0 ? "unknown" : envelopeSet.size === 1 ? [...envelopeSet][0]! : "mixed";
  const clock: DetectedFormat["clock"] =
    clockSet.size === 0 ? "unknown" : clockSet.size === 1 ? [...clockSet][0]! : "mixed";
  const seconds: DetectedFormat["seconds"] =
    secondsSet.size === 0
      ? "unknown"
      : secondsSet.size > 1
        ? "mixed"
        : secondsSet.has(true)
          ? "present"
          : "absent";

  const status: DetectedFormat["status"] =
    envelope === "mixed" || clock === "mixed" || mixedDateOrder
      ? "mixed"
      : detectedDateOrder === "ambiguous"
        ? "ambiguous"
        : "resolved";

  return {
    detectedFormat: {
      status,
      envelope,
      dateOrder: detectedDateOrder,
      dateSeparators: [...separatorSet].sort(),
      yearWidths: [...yearWidths].sort(),
      clock,
      seconds,
      candidateSupport,
    },
    resolvedDateOrder,
    globallyAmbiguousDateOrders,
    mixedDateOrder,
  };
}

function createSourceFile(input: WhatsAppExportInput, lines: IndexedLine[]): SourceFile {
  const sourceSha = sha256Hex(input.bytes);
  return {
    id: stableId("sf", `source-file:v1\0${sourceSha}`),
    fileName: input.fileName ?? null,
    byteLength: input.bytes.length,
    sha256: sourceSha,
    encoding: "utf-8",
    hadBom: isBom(input.bytes),
    newlineStyle: detectNewlineStyle(lines),
  };
}

function createSourceSpan(
  sourceFileId: string,
  byteStart: number,
  byteEnd: number,
  lineStart: number,
  lineEnd: number,
): SourceSpan {
  return {
    id: stableId("sp", `source-span:v1\0${sourceFileId}\0${byteStart}\0${byteEnd}`),
    sourceFileId,
    byteStart,
    byteEnd,
    lineStart,
    lineEnd,
  };
}

function createIssue(
  sourceFileId: string,
  code: ParseIssueCode,
  severity: ParseIssueSeverity,
  message: string,
  options: {
    sourceSpanId?: string;
    rawRecordId?: string;
    sequenceIndex?: number;
    details?: Record<string, unknown>;
  } = {},
): ParseIssue {
  const identity = [
    "parse-issue:v1",
    sourceFileId,
    code,
    options.sourceSpanId ?? "",
    options.rawRecordId ?? "",
    String(options.sequenceIndex ?? ""),
    JSON.stringify(options.details ?? {}),
  ].join("\0");
  return {
    id: stableId("pi", identity),
    code,
    severity,
    message,
    ...(options.sourceSpanId ? { sourceSpanId: options.sourceSpanId } : {}),
    ...(options.rawRecordId ? { rawRecordId: options.rawRecordId } : {}),
    ...(options.sequenceIndex !== undefined ? { sequenceIndex: options.sequenceIndex } : {}),
    ...(options.details ? { details: options.details } : {}),
  };
}

function emptyDetectedFormat(): DetectedFormat {
  return {
    status: "ambiguous",
    envelope: "unknown",
    dateOrder: "unknown",
    dateSeparators: [],
    yearWidths: [],
    clock: "unknown",
    seconds: "unknown",
    candidateSupport: [],
  };
}

function emptySummary(byteLength: number, lineCount: number, issues: ParseIssue[]): ImportSummary {
  return {
    byteLength,
    lineCount,
    rawRecordCount: 0,
    canonicalRecordCount: 0,
    messageCount: 0,
    systemEventCount: 0,
    participantCount: 0,
    resolvedTimestampCount: 0,
    ambiguousTimestampCount: 0,
    invalidTimestampCount: 0,
    issueCounts: countIssues(issues),
    firstResolvedLocalDateTime: null,
    lastResolvedLocalDateTime: null,
  };
}

function countIssues(issues: ParseIssue[]): ImportSummary["issueCounts"] {
  return {
    info: issues.filter((issue) => issue.severity === "info").length,
    warning: issues.filter((issue) => issue.severity === "warning").length,
    error: issues.filter((issue) => issue.severity === "error").length,
    fatal: issues.filter((issue) => issue.severity === "fatal").length,
  };
}

function timestampForHeader(
  header: ParsedHeader,
  analysis: FormatAnalysis,
  requestedOrder: DateOrder,
  sourceTimeZone: string | null,
): CanonicalTimestamp {
  const parsedTime = parseTime(header.timeRaw);
  const precision: CanonicalTimestamp["precision"] = header.hasSeconds ? "second" : "minute";
  if (!parsedTime) {
    return {
      raw: `${header.dateRaw}, ${header.timeRaw}`,
      precision,
      status: "invalid",
      localDateTime: null,
      dateOrder: requestedOrder === "auto" ? analysis.detectedFormat.dateOrder : requestedOrder,
      sourceTimeZone,
    };
  }

  if (requestedOrder !== "auto" || analysis.resolvedDateOrder) {
    const order = requestedOrder !== "auto" ? requestedOrder : analysis.resolvedDateOrder!;
    const parsedDate = parseDateByOrder(header.dateParts, order);
    if (!parsedDate) {
      return {
        raw: `${header.dateRaw}, ${header.timeRaw}`,
        precision,
        status: "invalid",
        localDateTime: null,
        dateOrder: order,
        sourceTimeZone,
      };
    }
    return {
      raw: `${header.dateRaw}, ${header.timeRaw}`,
      precision: parsedTime.precision,
      status: "resolved",
      localDateTime: `${parsedDate.isoDate}T${parsedTime.isoTime}`,
      dateOrder: order,
      sourceTimeZone,
    };
  }

  const candidateOrders = analysis.mixedDateOrder
    ? candidateDateOrders(header, false)
    : analysis.globallyAmbiguousDateOrders;
  const candidateLocalDateTimes = [...new Set(
    candidateOrders.flatMap((order) => {
      const parsedDate = parseDateByOrder(header.dateParts, order);
      return parsedDate ? [`${parsedDate.isoDate}T${parsedTime.isoTime}`] : [];
    }),
  )].sort();

  if (candidateLocalDateTimes.length === 0) {
    return {
      raw: `${header.dateRaw}, ${header.timeRaw}`,
      precision: parsedTime.precision,
      status: "invalid",
      localDateTime: null,
      dateOrder: "ambiguous",
      sourceTimeZone,
    };
  }

  return {
    raw: `${header.dateRaw}, ${header.timeRaw}`,
    precision: parsedTime.precision,
    status: "ambiguous",
    localDateTime: null,
    candidateLocalDateTimes,
    dateOrder: "ambiguous",
    sourceTimeZone,
  };
}

function deriveTitleHint(fileName: string | undefined): string | null {
  if (!fileName) return null;
  const withoutExtension = fileName.replace(/\.txt$/iu, "");
  return withoutExtension
    .replace(/^WhatsApp Chat with /iu, "")
    .replace(/^WhatsApp-Chat mit /iu, "")
    .trim() || null;
}

function buildSummary(
  sourceFile: SourceFile,
  lines: IndexedLine[],
  rawRecords: RawRecord[],
  participants: Participant[],
  records: CanonicalRecord[],
  issues: ParseIssue[],
): ImportSummary {
  const resolved = records.filter((record) => record.timestamp.status === "resolved");
  const resolvedTimes = resolved
    .map((record) => record.timestamp.localDateTime)
    .filter((value): value is string => value !== null);
  return {
    byteLength: sourceFile.byteLength,
    lineCount: lines.length,
    rawRecordCount: rawRecords.length,
    canonicalRecordCount: records.length,
    messageCount: records.filter((record) => record.type === "message").length,
    systemEventCount: records.filter((record) => record.type === "system_event").length,
    participantCount: participants.length,
    resolvedTimestampCount: resolved.length,
    ambiguousTimestampCount: records.filter((record) => record.timestamp.status === "ambiguous").length,
    invalidTimestampCount: records.filter((record) => record.timestamp.status === "invalid").length,
    issueCounts: countIssues(issues),
    firstResolvedLocalDateTime: resolvedTimes[0] ?? null,
    lastResolvedLocalDateTime: resolvedTimes.at(-1) ?? null,
  };
}

function hasUtf8Payload(bytes: Uint8Array): boolean {
  const offset = isBom(bytes) ? 3 : 0;
  return bytes.length > offset;
}

export function parseWhatsAppExport(
  input: WhatsAppExportInput,
  options: WhatsAppParserOptions = {},
): ImportResult {
  const requestedDateOrder = options.dateOrder ?? "auto";
  const preserveRawText = options.preserveRawText ?? true;
  const sourceTimeZone = options.sourceTimeZone ?? null;
  const issues: ParseIssue[] = [];

  let lines: IndexedLine[] = [];
  try {
    if (input.bytes.length > 0) decodeUtf8(input.bytes);
    lines = indexLines(input.bytes);
  } catch {
    const sourceFile = createSourceFile(input, []);
    issues.push(
      createIssue(
        sourceFile.id,
        "UNSUPPORTED_ENCODING",
        "fatal",
        "Input contains byte sequences that are not valid UTF-8.",
      ),
    );
    const result: ImportResult = {
      status: "failed",
      schemaVersion: CORE_SCHEMA_VERSION,
      parserVersion: PARSER_VERSION,
      sourceFile,
      detectedFormat: emptyDetectedFormat(),
      conversation: null,
      sourceSpans: [],
      rawRecords: [],
      participants: [],
      records: [],
      issues,
      summary: emptySummary(input.bytes.length, 0, issues),
    };
    return ImportResultSchema.parse(result);
  }

  const sourceFile = createSourceFile(input, lines);

  if (!hasUtf8Payload(input.bytes)) {
    issues.push(createIssue(sourceFile.id, "EMPTY_INPUT", "fatal", "Input is empty."));
    const result: ImportResult = {
      status: "failed",
      schemaVersion: CORE_SCHEMA_VERSION,
      parserVersion: PARSER_VERSION,
      sourceFile,
      detectedFormat: emptyDetectedFormat(),
      conversation: null,
      sourceSpans: [],
      rawRecords: [],
      participants: [],
      records: [],
      issues,
      summary: emptySummary(sourceFile.byteLength, lines.length, issues),
    };
    return ImportResultSchema.parse(result);
  }

  if (input.fileName && !input.fileName.toLowerCase().endsWith(".txt")) {
    issues.push(
      createIssue(
        sourceFile.id,
        "FILE_EXTENSION_UNEXPECTED",
        "warning",
        "Input filename does not use the expected .txt extension.",
      ),
    );
  }

  const headers: HeaderAtLine[] = [];
  for (let lineIndex = 0; lineIndex < lines.length; lineIndex += 1) {
    const line = lines[lineIndex];
    if (!line) continue;
    const header = parseHeaderLine(line.text);
    if (header) headers.push({ lineIndex, header });
  }

  if (headers.length === 0) {
    const sourceSpans: SourceSpan[] = [];
    const rawRecords: RawRecord[] = [];
    if (input.bytes.length > 0 && lines.length > 0) {
      const span = createSourceSpan(
        sourceFile.id,
        0,
        input.bytes.length,
        lines[0]!.number,
        lines.at(-1)!.number,
      );
      sourceSpans.push(span);
      rawRecords.push({
        id: stableId("rr", `raw-record:v1\0${sourceFile.id}\0${0}\0${input.bytes.length}`),
        sourceFileId: sourceFile.id,
        sourceSpanId: span.id,
        sequenceIndex: 0,
        kind: "unparsed",
        rawText: preserveRawText ? decodeUtf8(input.bytes) : null,
      });
    }
    issues.push(
      createIssue(
        sourceFile.id,
        "NO_RECORD_HEADERS_FOUND",
        "fatal",
        "No supported WhatsApp record headers were found.",
      ),
    );
    const result: ImportResult = {
      status: "failed",
      schemaVersion: CORE_SCHEMA_VERSION,
      parserVersion: PARSER_VERSION,
      sourceFile,
      detectedFormat: emptyDetectedFormat(),
      conversation: null,
      sourceSpans,
      rawRecords,
      participants: [],
      records: [],
      issues,
      summary: {
        ...emptySummary(sourceFile.byteLength, lines.length, issues),
        rawRecordCount: rawRecords.length,
      },
    };
    return ImportResultSchema.parse(result);
  }

  const analysis = analyzeFormat(headers, requestedDateOrder);

  if (analysis.detectedFormat.envelope === "mixed") {
    issues.push(
      createIssue(
        sourceFile.id,
        "MIXED_HEADER_STYLE",
        "warning",
        "Multiple supported WhatsApp header envelope styles were detected.",
      ),
    );
  }
  if (requestedDateOrder === "auto" && analysis.globallyAmbiguousDateOrders.length > 1) {
    issues.push(
      createIssue(
        sourceFile.id,
        "AMBIGUOUS_FORMAT_PROFILE",
        "warning",
        "The export format is parseable but its date order is not uniquely identifiable.",
      ),
    );
    issues.push(
      createIssue(
        sourceFile.id,
        "AMBIGUOUS_DATE_ORDER",
        "error",
        "Date order cannot be safely distinguished from the export alone.",
        { details: { candidates: analysis.globallyAmbiguousDateOrders } },
      ),
    );
  }
  if (requestedDateOrder === "auto" && analysis.mixedDateOrder) {
    issues.push(
      createIssue(
        sourceFile.id,
        "MIXED_OR_INCONSISTENT_DATE_FORMAT",
        "error",
        "The export requires inconsistent date-order interpretations.",
      ),
    );
  }

  const conversation: Conversation = {
    id: stableId("cv", `conversation:v1\0${sourceFile.id}`),
    sourceFileId: sourceFile.id,
    sourceLabel: input.fileName ?? null,
    titleHint: deriveTitleHint(input.fileName),
    conversationType: "unknown",
  };

  const sourceSpans: SourceSpan[] = [];
  const rawRecords: RawRecord[] = [];
  const participantsByKey = new Map<string, Participant>();
  const records: CanonicalRecord[] = [];
  let sequenceIndex = 0;

  const firstHeaderIndex = headers[0]!.lineIndex;
  if (firstHeaderIndex > 0) {
    const preambleLines = lines.slice(0, firstHeaderIndex);
    const byteStart = preambleLines[0]!.byteStart;
    const byteEnd = lines[firstHeaderIndex]!.byteStart;
    const rawPreamble = decodeUtf8(input.bytes.slice(byteStart, byteEnd));
    if (rawPreamble.trim().length > 0) {
      const span = createSourceSpan(
        sourceFile.id,
        byteStart,
        byteEnd,
        preambleLines[0]!.number,
        preambleLines.at(-1)!.number,
      );
      sourceSpans.push(span);
      const rawRecordId = stableId(
        "rr",
        `raw-record:v1\0${sourceFile.id}\0${byteStart}\0${byteEnd}`,
      );
      rawRecords.push({
        id: rawRecordId,
        sourceFileId: sourceFile.id,
        sourceSpanId: span.id,
        sequenceIndex,
        kind: "orphan_preamble",
        rawText: preserveRawText ? rawPreamble : null,
      });
      issues.push(
        createIssue(
          sourceFile.id,
          "ORPHAN_PREAMBLE_TEXT",
          "warning",
          "Non-whitespace text occurs before the first supported record header.",
          { sourceSpanId: span.id, rawRecordId, sequenceIndex },
        ),
      );
      sequenceIndex += 1;
    }
  }

  let previousResolvedLocalDateTime: string | null = null;

  for (let headerIndex = 0; headerIndex < headers.length; headerIndex += 1) {
    const current = headers[headerIndex]!;
    const next = headers[headerIndex + 1];
    const firstLine = lines[current.lineIndex]!;
    const lastLineIndex = next ? next.lineIndex - 1 : lines.length - 1;
    const lastLine = lines[lastLineIndex]!;
    const byteStart = firstLine.byteStart;
    const byteEnd = next ? lines[next.lineIndex]!.byteStart : input.bytes.length;
    const span = createSourceSpan(
      sourceFile.id,
      byteStart,
      byteEnd,
      firstLine.number,
      lastLine.number,
    );
    sourceSpans.push(span);

    const rawRecordId = stableId(
      "rr",
      `raw-record:v1\0${sourceFile.id}\0${byteStart}\0${byteEnd}`,
    );
    const rawText = preserveRawText ? decodeUtf8(input.bytes.slice(byteStart, byteEnd)) : null;
    rawRecords.push({
      id: rawRecordId,
      sourceFileId: sourceFile.id,
      sourceSpanId: span.id,
      sequenceIndex,
      kind: "header_record",
      rawText,
    });

    const continuationLines = lines
      .slice(current.lineIndex + 1, lastLineIndex + 1)
      .map((line) => line.text);
    const timestamp = timestampForHeader(
      current.header,
      analysis,
      requestedDateOrder,
      sourceTimeZone,
    );

    if (timestamp.status === "invalid") {
      issues.push(
        createIssue(
          sourceFile.id,
          "INVALID_TIMESTAMP",
          "error",
          "A structurally recognized record contains an invalid timestamp.",
          { sourceSpanId: span.id, rawRecordId, sequenceIndex },
        ),
      );
    }

    if (
      timestamp.status === "resolved" &&
      timestamp.localDateTime &&
      previousResolvedLocalDateTime &&
      timestamp.localDateTime < previousResolvedLocalDateTime
    ) {
      issues.push(
        createIssue(
          sourceFile.id,
          "NON_MONOTONIC_LOCAL_TIMESTAMP",
          "warning",
          "Resolved local timestamps move backwards in source order; source order was preserved.",
          { sourceSpanId: span.id, rawRecordId, sequenceIndex },
        ),
      );
    }
    if (timestamp.status === "resolved" && timestamp.localDateTime) {
      previousResolvedLocalDateTime = timestamp.localDateTime;
    }

    const separatorIndex = current.header.payload.indexOf(": ");
    if (separatorIndex === 0) {
      issues.push(
        createIssue(
          sourceFile.id,
          "EMPTY_SENDER",
          "warning",
          "A record has an empty sender label and was retained as a system event.",
          { sourceSpanId: span.id, rawRecordId, sequenceIndex },
        ),
      );
    }

    if (separatorIndex > 0) {
      const senderRaw = current.header.payload.slice(0, separatorIndex);
      const participantKey = senderRaw.trim().normalize("NFC");
      if (participantKey.length > 0) {
        let participant = participantsByKey.get(participantKey);
        if (!participant) {
          participant = {
            id: stableId(
              "pt",
              `participant:v1\0${conversation.id}\0${participantKey}`,
            ),
            conversationId: conversation.id,
            displayName: senderRaw,
            participantKey,
            firstSeenSequenceIndex: sequenceIndex,
          };
          participantsByKey.set(participantKey, participant);
        }
        const firstBodyLine = current.header.payload.slice(separatorIndex + 2);
        const text = [firstBodyLine, ...continuationLines].join("\n");
        const message: Message = {
          id: stableId("msg", `message:v1\0${rawRecordId}`),
          conversationId: conversation.id,
          rawRecordId,
          sourceSpanId: span.id,
          sequenceIndex,
          timestamp,
          schemaVersion: CORE_SCHEMA_VERSION,
          producer: { name: "whatsapp-parser", version: PARSER_VERSION },
          type: "message",
          participantId: participant.id,
          senderRaw,
          text,
        };
        records.push(message);
        sequenceIndex += 1;
        continue;
      }
    }

    const text = [current.header.payload, ...continuationLines].join("\n");
    const systemEvent: SystemEvent = {
      id: stableId("sys", `system-event:v1\0${rawRecordId}`),
      conversationId: conversation.id,
      rawRecordId,
      sourceSpanId: span.id,
      sequenceIndex,
      timestamp,
      schemaVersion: CORE_SCHEMA_VERSION,
      producer: { name: "whatsapp-parser", version: PARSER_VERSION },
      type: "system_event",
      text,
    };
    records.push(systemEvent);
    sequenceIndex += 1;
  }

  const participants = [...participantsByKey.values()].sort(
    (a, b) => a.firstSeenSequenceIndex - b.firstSeenSequenceIndex,
  );
  const summary = buildSummary(sourceFile, lines, rawRecords, participants, records, issues);
  const issueCounts = summary.issueCounts;
  const status: ImportResult["status"] =
    records.length === 0 || issueCounts.fatal > 0
      ? "failed"
      : issueCounts.error > 0
        ? "partial"
        : "success";

  const result: ImportResult = {
    status,
    schemaVersion: CORE_SCHEMA_VERSION,
    parserVersion: PARSER_VERSION,
    sourceFile,
    detectedFormat: analysis.detectedFormat,
    conversation,
    sourceSpans,
    rawRecords,
    participants,
    records,
    issues,
    summary,
  };

  return ImportResultSchema.parse(result);
}
