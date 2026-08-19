import { execFile } from "node:child_process";
import { createServer } from "node:http";
import { readFileSync } from "node:fs";
import { dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { reconstructInteractionStructure } from "@pbm/interaction-structure";
import { annotatePragmaticCommunication } from "@pbm/pragmatic-engine";
import { annotateSemanticBehavior } from "@pbm/semantic-behavior-engine";
import { aggregateBehaviorPatterns } from "@pbm/pattern-engine";
import { OllamaLocalClient, OllamaPragmaticAdapter, OllamaSemanticBehaviorAdapter } from "@pbm/ollama-local-adapter";
import { GroqPragmaticAdapter, GroqSemanticBehaviorAdapter } from "./groq-remote-adapter.mjs";
import { AnalysisOrchestrator, pipelineDefinition } from "./analysis-service.mjs";
import { ChatGptBridgeService } from "./chatgpt-bridge-service.mjs";
import { ImportPreviewService } from "./import-service.mjs";
import { InsightService } from "./insight-service.mjs";
import { LocalModelService } from "./model-service.mjs";
import { LocalAlphaStore } from "./storage.mjs";

const here = dirname(fileURLToPath(import.meta.url));
const publicDir = join(here, "public");
const repoRoot = resolve(here, "../../..");
const dataDir = process.env.PBM_LOCAL_ALPHA_DATA_DIR ?? join(repoRoot, "local-data", "local-alpha");
const store = new LocalAlphaStore(dataDir);
const recoveredOrphanedRuns = store.recoverOrphanedAnalysisRuns();
if (recoveredOrphanedRuns > 0) {
  console.log(`[local-alpha] recovered ${recoveredOrphanedRuns} orphaned analysis run(s) from a previous process`);
}
const previews = new ImportPreviewService();
const modelService = new LocalModelService({ store, OllamaLocalClient, OllamaPragmaticAdapter, OllamaSemanticBehaviorAdapter, GroqPragmaticAdapter, GroqSemanticBehaviorAdapter });
const insights = new InsightService({ store });
const chatGptBridge = new ChatGptBridgeService({ store, reconstructInteractionStructure, aggregateBehaviorPatterns });
const analysis = new AnalysisOrchestrator({
  store,
  reconstructInteractionStructure,
  annotatePragmaticCommunication,
  annotateSemanticBehavior,
  aggregateBehaviorPatterns,
  modelService,
});
const maxUploadBytes = 64 * 1024 * 1024;

const mime = new Map([
  [".html", "text/html; charset=utf-8"],
  [".css", "text/css; charset=utf-8"],
  [".js", "text/javascript; charset=utf-8"],
  [".svg", "image/svg+xml"],
]);

function sendJson(res, status, value) {
  res.writeHead(status, {
    "content-type": "application/json; charset=utf-8",
    "cache-control": "no-store",
    "x-content-type-options": "nosniff",
  });
  res.end(JSON.stringify(value));
}

function sendError(res, status, error) {
  sendJson(res, status, { error: error instanceof Error ? error.message : String(error) });
}

async function readBody(req, limit = 1024 * 1024) {
  const chunks = [];
  let total = 0;
  for await (const chunk of req) {
    total += chunk.length;
    if (total > limit) throw new Error("Request is too large for the local alpha endpoint");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

async function routeApi(req, res, url) {
  if (req.method === "GET" && url.pathname === "/api/health") {
    return sendJson(res, 200, {
      ok: true,
      version: "1.0.0-alpha.4",
      pipeline: pipelineDefinition(),
      serverLoopbackOnly: true,
      semanticRemoteTestModeAvailable: true,
      dataDir,
    });
  }

  if (req.method === "GET" && url.pathname === "/api/local-model/status") {
    return sendJson(res, 200, { model: await modelService.status() });
  }

  if (req.method === "GET" && url.pathname === "/api/analysis-runtime/status") {
    return sendJson(res, 200, { runtime: await modelService.runtimeStatus() });
  }

  if (req.method === "POST" && url.pathname === "/api/analysis-runtime/remote") {
    const body = await readBody(req, 32 * 1024);
    const payload = JSON.parse(body.toString("utf8"));
    const remote = modelService.saveRemoteConfig({
      apiKey: payload.apiKey,
      model: payload.model,
      reasoningEffort: payload.reasoningEffort,
      consent: payload.consent,
    });
    return sendJson(res, 200, { runtime: await modelService.runtimeStatus(), remote });
  }

  if (req.method === "POST" && url.pathname === "/api/analysis-runtime/local") {
    modelService.useLocalRuntime();
    return sendJson(res, 200, { runtime: await modelService.runtimeStatus() });
  }

  if (req.method === "POST" && url.pathname === "/api/local-model/config") {
    const body = await readBody(req);
    const payload = JSON.parse(body.toString("utf8"));
    const model = await modelService.saveConfig({ baseUrl: payload.baseUrl, model: payload.model });
    return sendJson(res, 200, { model });
  }

  if (req.method === "GET" && url.pathname === "/api/projects") {
    return sendJson(res, 200, { projects: store.listProjects() });
  }

  const projectMatch = url.pathname.match(/^\/api\/projects\/([^/]+)$/);
  if (req.method === "GET" && projectMatch) {
    const project = store.getProject(decodeURIComponent(projectMatch[1]));
    if (!project) return sendJson(res, 404, { error: "Project not found" });
    return sendJson(res, 200, { project });
  }



  const evidenceFeedbackMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/patterns\/([^/]+)\/evidence\/([^/]+)\/feedback$/);
  if (evidenceFeedbackMatch && req.method === "POST") {
    const projectId = decodeURIComponent(evidenceFeedbackMatch[1]);
    const patternId = decodeURIComponent(evidenceFeedbackMatch[2]);
    const evidenceItemId = decodeURIComponent(evidenceFeedbackMatch[3]);
    const body = await readBody(req, 16 * 1024);
    const payload = JSON.parse(body.toString("utf8"));
    const feedback = insights.saveEvidenceFeedback(projectId, patternId, evidenceItemId, payload);
    return sendJson(res, 201, { feedback });
  }

  const evidenceDetailMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/patterns\/([^/]+)\/evidence\/([^/]+)$/);
  if (evidenceDetailMatch && req.method === "GET") {
    const projectId = decodeURIComponent(evidenceDetailMatch[1]);
    const patternId = decodeURIComponent(evidenceDetailMatch[2]);
    const evidenceItemId = decodeURIComponent(evidenceDetailMatch[3]);
    return sendJson(res, 200, { detail: insights.evidenceDetail(projectId, patternId, evidenceItemId) });
  }

  const patternDetailMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/patterns\/([^/]+)$/);
  if (patternDetailMatch && req.method === "GET") {
    const projectId = decodeURIComponent(patternDetailMatch[1]);
    const patternId = decodeURIComponent(patternDetailMatch[2]);
    return sendJson(res, 200, { detail: insights.patternDetail(projectId, patternId) });
  }

  const patternsProjectMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/patterns$/);
  if (patternsProjectMatch && req.method === "GET") {
    const projectId = decodeURIComponent(patternsProjectMatch[1]);
    return sendJson(res, 200, { dashboard: insights.dashboard(projectId) });
  }

  const bridgeExportMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/chatgpt-bridge\/export$/);
  if (bridgeExportMatch && req.method === "GET") {
    const projectId = decodeURIComponent(bridgeExportMatch[1]);
    return sendJson(res, 200, { bundle: chatGptBridge.exportProject(projectId) });
  }

  const bridgeImportMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/chatgpt-bridge\/import$/);
  if (bridgeImportMatch && req.method === "POST") {
    const projectId = decodeURIComponent(bridgeImportMatch[1]);
    const body = await readBody(req, 32 * 1024 * 1024);
    const payload = JSON.parse(body.toString("utf8"));
    const run = chatGptBridge.importResult(projectId, payload);
    return sendJson(res, 201, { run, pipeline: pipelineDefinition() });
  }

  const analysisProjectMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/analysis$/);
  if (analysisProjectMatch && req.method === "GET") {
    const projectId = decodeURIComponent(analysisProjectMatch[1]);
    const project = store.getProject(projectId);
    if (!project) return sendJson(res, 404, { error: "Project not found" });
    return sendJson(res, 200, { project, analysis: project.latestAnalysis, pipeline: pipelineDefinition() });
  }

  const analysisRunProjectMatch = url.pathname.match(/^\/api\/projects\/([^/]+)\/analysis\/run$/);
  if (analysisRunProjectMatch && req.method === "POST") {
    const projectId = decodeURIComponent(analysisRunProjectMatch[1]);
    const run = analysis.startProject(projectId);
    return sendJson(res, 202, { run, pipeline: pipelineDefinition() });
  }

  const analysisRunMatch = url.pathname.match(/^\/api\/analysis\/([^/]+)$/);
  if (analysisRunMatch && req.method === "GET") {
    const run = store.getAnalysisRun(decodeURIComponent(analysisRunMatch[1]));
    if (!run) return sendJson(res, 404, { error: "Analysis run not found" });
    return sendJson(res, 200, { run, pipeline: pipelineDefinition() });
  }

  if (req.method === "POST" && url.pathname === "/api/import/preview") {
    const contentType = req.headers["content-type"] ?? "";
    if (!contentType.startsWith("application/octet-stream")) {
      return sendJson(res, 415, { error: "Expected application/octet-stream" });
    }
    const rawName = req.headers["x-file-name"];
    const fileName = typeof rawName === "string" ? decodeURIComponent(rawName) : "WhatsApp Chat.txt";
    const dateOrderHeader = req.headers["x-date-order"];
    const dateOrder = typeof dateOrderHeader === "string" ? dateOrderHeader : "auto";
    const body = await readBody(req, maxUploadBytes);
    const preview = previews.preview({ bytes: new Uint8Array(body), fileName, dateOrder });
    return sendJson(res, 200, preview);
  }

  if (req.method === "POST" && url.pathname === "/api/import/save") {
    const body = await readBody(req);
    const payload = JSON.parse(body.toString("utf8"));
    const preview = previews.consume(payload.previewId);
    if (!preview) return sendJson(res, 409, { error: "Import preview expired; parse the file again" });
    const saved = store.saveParsedImport({
      projectId: payload.projectId ?? null,
      projectTitle: typeof payload.projectTitle === "string" ? payload.projectTitle : "Personal Model",
      focalParticipantId: payload.focalParticipantId,
      relationshipType: payload.relationshipType,
      bytes: preview.bytes,
      fileName: preview.fileName,
      result: preview.result,
    });
    return sendJson(res, 201, saved);
  }

  return false;
}

function serveStatic(res, pathname) {
  const route = pathname === "/" ? "/index.html" : pathname;
  if (route.includes("..")) return false;
  const path = join(publicDir, route);
  if (!resolve(path).startsWith(resolve(publicDir))) return false;
  try {
    const bytes = readFileSync(path);
    res.writeHead(200, {
      "content-type": mime.get(extname(path)) ?? "application/octet-stream",
      "cache-control": "no-cache",
      "x-content-type-options": "nosniff",
      "content-security-policy": "default-src 'self'; style-src 'self'; script-src 'self'; img-src 'self' data:; connect-src 'self'",
      "referrer-policy": "no-referrer",
    });
    res.end(bytes);
    return true;
  } catch {
    return false;
  }
}

const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (url.pathname.startsWith("/api/")) {
      const handled = await routeApi(req, res, url);
      if (handled === false) sendJson(res, 404, { error: "API route not found" });
      return;
    }
    if (!serveStatic(res, url.pathname)) sendJson(res, 404, { error: "Not found" });
  } catch (error) {
    sendError(res, 500, error);
  }
});

server.on("close", () => store.close());
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.close(() => process.exit(0)));
}

server.listen({ host: "127.0.0.1", port: Number(process.env.PBM_LOCAL_ALPHA_PORT ?? 0) }, () => {
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Unexpected server address");
  const url = `http://127.0.0.1:${address.port}`;
  console.log(`PBM Local Alpha 1.0.0-alpha.4`);
  console.log(`Local-only URL: ${url}`);
  console.log(`Data directory: ${dataDir}`);
  if (process.argv.includes("--open")) openBrowser(url);
});

function openBrowser(url) {
  const platform = process.platform;
  if (platform === "win32") {
    execFile("cmd", ["/c", "start", "", url]);
  } else if (platform === "darwin") {
    execFile("open", [url]);
  } else {
    execFile("xdg-open", [url]);
  }
}
