import { randomUUID } from "node:crypto";
import { parseWhatsAppExport } from "@pbm/whatsapp-parser";

const DATE_ORDERS = new Set(["auto", "DMY", "MDY", "YMD"]);

export class ImportPreviewService {
  constructor({ maxEntries = 4 } = {}) {
    this.maxEntries = maxEntries;
    this.previews = new Map();
  }

  preview({ bytes, fileName, dateOrder = "auto" }) {
    if (!DATE_ORDERS.has(dateOrder)) throw new Error("Invalid dateOrder");
    const result = parseWhatsAppExport(
      { bytes, fileName },
      { dateOrder, preserveRawText: false },
    );
    const previewId = `preview_${randomUUID()}`;
    this.previews.set(previewId, { bytes, fileName, dateOrder, result, createdAt: Date.now() });
    this.#trim();
    return { previewId, ...publicPreview(result, fileName, dateOrder) };
  }

  consume(previewId) {
    const value = this.previews.get(previewId);
    if (!value) return null;
    this.previews.delete(previewId);
    return value;
  }

  #trim() {
    if (this.previews.size <= this.maxEntries) return;
    const oldest = [...this.previews.entries()].sort((a, b) => a[1].createdAt - b[1].createdAt);
    while (oldest.length && this.previews.size > this.maxEntries) {
      const [key] = oldest.shift();
      this.previews.delete(key);
    }
  }
}

function publicPreview(result, fileName, dateOrder) {
  return {
    fileName,
    requestedDateOrder: dateOrder,
    status: result.status,
    parserVersion: result.parserVersion,
    sourceFile: {
      id: result.sourceFile.id,
      sha256: result.sourceFile.sha256,
      byteLength: result.sourceFile.byteLength,
    },
    detectedFormat: result.detectedFormat,
    conversation: result.conversation,
    participants: result.participants.map((participant) => ({
      id: participant.id,
      displayName: participant.displayName,
      firstSeenSequenceIndex: participant.firstSeenSequenceIndex,
    })),
    summary: result.summary,
    issues: result.issues.map((issue) => ({
      code: issue.code,
      severity: issue.severity,
      message: issue.message,
      sequenceIndex: issue.sequenceIndex ?? null,
    })),
  };
}
