import assert from "node:assert/strict";
import { existsSync, mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import test from "node:test";
import { ImportPreviewService } from "../src/import-service.mjs";
import { LocalAlphaStore } from "../src/storage.mjs";

const fixturePath = new URL("../../../tests/synthetic-fixtures/android_dmy_24h_basic.txt", import.meta.url);

function fixtureBytes() {
  return new Uint8Array(readFileSync(fixturePath));
}

test("alpha.1 vertical slice previews and saves a canonical WhatsApp import locally", () => {
  const dataDir = mkdtempSync(join(tmpdir(), "pbm-alpha-"));
  const store = new LocalAlphaStore(dataDir);
  const previews = new ImportPreviewService();
  try {
    const preview = previews.preview({
      bytes: fixtureBytes(),
      fileName: "chat.txt",
      dateOrder: "auto",
    });

    assert.equal(preview.status, "success");
    assert.equal(preview.summary.messageCount, 2);
    assert.equal(preview.participants.length, 2);
    assert.equal("records" in preview, false, "renderer preview must not contain canonical message payloads");

    const cached = previews.consume(preview.previewId);
    assert.ok(cached);
    assert.ok(cached.result.rawRecords.every((record) => record.rawText === null));

    const focalParticipantId = preview.participants[0].id;
    const saved = store.saveParsedImport({
      projectTitle: "Self Pilot",
      focalParticipantId,
      relationshipType: "friend",
      bytes: cached.bytes,
      fileName: cached.fileName,
      result: cached.result,
    });

    assert.equal(saved.duplicate, false);
    const projects = store.listProjects();
    assert.equal(projects.length, 1);
    assert.equal(projects[0].title, "Self Pilot");
    assert.equal(projects[0].chatCount, 1);
    assert.equal(projects[0].messageCount, 2);

    const project = store.getProject(saved.projectId);
    assert.ok(project);
    assert.equal(project.imports.length, 1);
    assert.equal(project.imports[0].relationshipType, "friend");

    const sourceDir = join(dataDir, "projects", saved.projectId, "sources");
    const importDir = join(dataDir, "projects", saved.projectId, "imports");
    assert.ok(existsSync(sourceDir));
    assert.ok(existsSync(importDir));

    const secondPreview = previews.preview({
      bytes: new Uint8Array(
        new TextEncoder().encode(
          "18.08.26, 10:00 - Alice: second chat\n18.08.26, 10:01 - Carol: reply\n",
        ),
      ),
      fileName: "chat-2.txt",
      dateOrder: "DMY",
    });
    const secondCached = previews.consume(secondPreview.previewId);
    assert.ok(secondCached);
    const secondSaved = store.saveParsedImport({
      projectId: saved.projectId,
      projectTitle: "ignored for existing project",
      focalParticipantId: secondPreview.participants[0].id,
      relationshipType: "family",
      bytes: secondCached.bytes,
      fileName: secondCached.fileName,
      result: secondCached.result,
    });
    assert.equal(secondSaved.projectId, saved.projectId);
    const afterSecond = store.getProject(saved.projectId);
    assert.equal(afterSecond.imports.length, 2);
  } finally {
    store.close();
    rmSync(dataDir, { recursive: true, force: true });
  }
});

test("ambiguous date order remains unresolved until explicitly selected", () => {
  const bytes = new Uint8Array(
    new TextEncoder().encode("03/04/26, 09:00 - Alice: hi\n04/05/26, 09:01 - Bob: hey\n"),
  );
  const previews = new ImportPreviewService();
  const automatic = previews.preview({ bytes, fileName: "ambiguous.txt", dateOrder: "auto" });
  assert.equal(automatic.detectedFormat.dateOrder, "ambiguous");

  const resolved = previews.preview({ bytes, fileName: "ambiguous.txt", dateOrder: "DMY" });
  assert.equal(resolved.detectedFormat.dateOrder, "DMY");
  assert.equal(resolved.summary.ambiguousTimestampCount, 0);
});
