const state = {
  route: "home",
  file: null,
  preview: null,
  focalParticipantId: null,
  projects: [],
  analysisProjectId: null,
  analysis: null,
  analysisPoll: null,
  localModel: null,
  analysisRuntime: null,
  patternProjectId: null,
  patternDashboard: null,
  evidenceProjectId: null,
  selectedPatternId: null,
  patternDetail: null,
  selectedEvidenceId: null,
  evidenceDetail: null,
  evidenceRoleFilter: "all",
};

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const pageTitle = $("#page-title");
const eyebrow = $("#eyebrow");
const toast = $("#toast");

const routeMeta = {
  home: ["Home", "YOUR PERSONAL MODEL"],
  import: ["Import", "LOCAL DATA INTAKE"],
  analysis: ["Analysis", "PIPELINE + RUN STATE"],
  relationships: ["Relationships", "DYADS + CONTEXT"],
  patterns: ["Patterns", "BEHAVIOR PATTERNS"],
  evidence: ["Evidence", "WHY DOES THE MODEL SAY THIS?"],
  timeline: ["Timeline", "LONGITUDINAL VIEW"],
  questionnaire: ["Questionnaire", "INDEPENDENT MEASUREMENT"],
  "self-report": ["Self-report", "SUBJECTIVE EVIDENCE"],
  integration: ["Integration", "CROSS-CHANNEL RELATIONS"],
  "big-five": ["Big Five", "CONSERVATIVE TRAIT VIEW"],
};

const placeholderCopy = {
  relationships: "Dyad-specific patterns and explicit relationship context arrive after the analysis and evidence layers are usable.",
  patterns: "Alpha.4 will expose the ten canonical V0.5 patterns with evidence counts, counterevidence, sufficiency and observability.",
  evidence: "Alpha.4 will let you traverse Pattern → evidence → event → turn → original message, with correction hooks at the proper layer.",
  timeline: "Alpha.5 will compare patterns across time without collapsing relationship-specific variation into one line.",
  questionnaire: "Alpha.6 will add the independent questionnaire channel. Instrument scores remain distinct from communication-derived evidence.",
  "self-report": "Alpha.6 will capture subjective claims and context without mutating communication patterns directly.",
  integration: "Alpha.6 will show agreement, discrepancy, context-specific agreement and insufficient observability without a master truth score.",
  "big-five": "Until empirical calibration exists, communication will show relevant behavioral evidence rather than fabricated trait percentages.",
};

const patternMeta = {
  responsivity: { label: "Responsivity", short: "Do observed response opportunities receive a response?" },
  reciprocity: { label: "Reciprocity", short: "How balanced is responding across both directions?" },
  conversation_initiation_tendency: { label: "Conversation initiation", short: "Who starts bounded temporal sessions?" },
  repair_initiation_tendency: { label: "Repair initiation", short: "Who initiates repair when a repair opportunity is observed?" },
  conflict_avoidance: { label: "Conflict avoidance", short: "Evidence for deferring versus directly engaging conflict opportunities." },
  reassurance_seeking_tendency: { label: "Reassurance seeking", short: "Requests for reassurance within relevant opportunities." },
  self_disclosure_tendency: { label: "Self-disclosure", short: "Observed disclosure behavior within disclosure opportunities." },
  directness_tendency: { label: "Directness", short: "Direct versus indirect pragmatic modifiers in observed behavior." },
  boundary_setting_tendency: { label: "Boundary setting", short: "Explicit boundary-setting within relevant opportunities." },
  withdrawal_tendency: { label: "Withdrawal", short: "Conflict-specific deferral versus direct engagement; nonresponse alone is not withdrawal." },
};

const rationaleCopy = {
  response_behavior_observed: "A response opportunity contained an observed response behavior.",
  bounded_response_not_observed: "A bounded response opportunity contained no observed response behavior.",
  repair_initiation_observed: "A repair opportunity contained an observed repair initiation.",
  repair_opportunity_without_initiation: "A repair opportunity was present without an observed repair initiation.",
  repair_response_role_not_initiation: "Repair-related behavior was observed, but it was not clearly an initiation.",
  confrontation_deferred: "A direct-confrontation opportunity contained behavior classified as deferral.",
  direct_confrontation_observed: "Direct engagement was observed in a conflict opportunity.",
  softened_disagreement_not_equivalent_to_avoidance: "A softened disagreement is not treated as equivalent to avoidance.",
  bounded_direct_confrontation_not_observed: "A bounded confrontation opportunity ended without observed direct confrontation.",
  reassurance_request_observed_in_reassurance_opportunity: "A reassurance request was observed in a relevant reassurance opportunity.",
  reassurance_opportunity_without_request: "A reassurance opportunity was present without an observed request.",
  self_disclosure_observed: "Self-disclosure behavior was observed in the relevant event.",
  disclosure_opportunity_without_disclosure: "A disclosure opportunity was present without observed disclosure.",
  boundary_set_observed: "Boundary-setting behavior was observed in the relevant opportunity.",
  boundary_opportunity_without_boundary_setting: "A boundary-setting opportunity was present without observed boundary-setting behavior.",
  conflict_specific_deferral_observed: "Conflict-specific deferral was observed.",
  direct_engagement_observed: "Direct engagement was observed instead of withdrawal-like deferral.",
  nonresponse_not_automatically_withdrawal: "Nonresponse is kept ambiguous and is not automatically treated as withdrawal.",
  direct_modifier: "The underlying pragmatic annotation classified the observed communication as direct.",
  indirect_modifier: "The underlying pragmatic annotation classified the observed communication as indirect.",
  mixed_directness_modifier: "The underlying pragmatic annotation classified directness as mixed.",
  focal_first_turn_in_session: "You produced the first turn in this reconstructed temporal session.",
  counterpart_first_turn_in_session: "The counterpart produced the first turn in this reconstructed temporal session.",
  session_boundary_ambiguous: "The session boundary is structurally ambiguous, so this item is not treated as clean evidence.",
  opportunity_uncertain: "The lower-layer behavior opportunity itself is uncertain.",
};

function navigate(route) {
  state.route = route;
  const [title, label] = routeMeta[route] ?? ["Local Alpha", "PERSONAL MODEL"];
  pageTitle.textContent = title;
  eyebrow.textContent = label;
  $$(".nav-item").forEach((button) => button.classList.toggle("active", button.dataset.route === route));
  $$(".view").forEach((view) => view.classList.remove("active"));
  if (route === "home") {
    $("#view-home").classList.add("active");
    refreshProjects();
  } else if (route === "import") {
    $("#view-import").classList.add("active");
    refreshProjectTargets();
  } else if (route === "analysis") {
    $("#view-analysis").classList.add("active");
    refreshAnalysisTargets();
    refreshLocalModel();
    refreshAnalysisRuntime();
    refreshAnalysis();
  } else if (route === "patterns") {
    $("#view-patterns").classList.add("active");
    renderInsightProjectTargets();
    refreshPatternDashboard();
  } else if (route === "evidence") {
    $("#view-evidence").classList.add("active");
    renderInsightProjectTargets();
    refreshEvidenceDashboard();
  } else {
    $("#placeholder-title").textContent = title;
    $("#placeholder-copy").textContent = placeholderCopy[route] ?? "This area is planned for a later Local Alpha slice.";
    $("#view-placeholder").classList.add("active");
  }
}

$$('[data-route]').forEach((button) => button.addEventListener("click", () => navigate(button.dataset.route)));
$$('[data-route-target]').forEach((button) => button.addEventListener("click", () => navigate(button.dataset.routeTarget)));

$("#theme-toggle").addEventListener("click", () => {
  const html = document.documentElement;
  const next = html.dataset.theme === "dark" ? "light" : "dark";
  html.dataset.theme = next;
  localStorage.setItem("pbm-theme", next);
});
const savedTheme = localStorage.getItem("pbm-theme");
if (savedTheme === "light" || savedTheme === "dark") document.documentElement.dataset.theme = savedTheme;

function showToast(message, kind = "ok") {
  toast.textContent = message;
  toast.className = `toast${kind === "error" ? " error" : ""}`;
  setTimeout(() => toast.classList.add("hidden"), 4200);
}

async function api(path, options = {}) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error ?? `Request failed (${response.status})`);
  return data;
}

async function checkRuntime() {
  try {
    const health = await api("/api/health");
    $("#runtime-state").textContent = `${health.version} · local`;
  } catch {
    $("#runtime-state").textContent = "runtime unavailable";
  }
}

async function refreshProjects() {
  try {
    const { projects } = await api("/api/projects");
    state.projects = projects;
    renderHome(projects);
    renderProjectTargets(projects);
    renderAnalysisTargets(projects);
    renderInsightProjectTargets(projects);
  } catch (error) {
    showToast(error.message, "error");
  }
}


function refreshProjectTargets() {
  renderProjectTargets(state.projects);
}

function refreshAnalysisTargets() {
  renderAnalysisTargets(state.projects);
}

function renderProjectTargets(projects) {
  const select = $("#project-target");
  if (!select) return;
  const current = select.value;
  select.innerHTML = [
    '<option value="new">Create new project</option>',
    ...projects.map((project) => `<option value="${escapeHtml(project.id)}">Add to ${escapeHtml(project.title)}</option>`),
  ].join("");
  if ([...select.options].some((option) => option.value === current)) select.value = current;
  syncProjectMode();
}

function syncProjectMode() {
  const select = $("#project-target");
  if (!select) return;
  const isNew = select.value === "new";
  $("#project-title").classList.toggle("hidden", !isNew);
  $("#project-help").textContent = isNew
    ? "Create one local workspace, then add more chats to the same model."
    : "This chat will be added to the selected local personal model.";
  validateSave();
}

function renderHome(projects) {
  const empty = $("#home-empty");
  const overview = $("#project-overview");
  if (!projects.length) {
    empty.classList.remove("hidden");
    overview.classList.add("hidden");
    return;
  }
  empty.classList.add("hidden");
  overview.classList.remove("hidden");
  const chatCount = projects.reduce((sum, item) => sum + item.chatCount, 0);
  const messageCount = projects.reduce((sum, item) => sum + item.messageCount, 0);
  $("#metric-chats").textContent = formatNumber(chatCount);
  $("#metric-messages").textContent = formatNumber(messageCount);
  const latestStates = projects.map((project) => project.analysisStatus).filter(Boolean);
  if (latestStates.includes("running") || latestStates.includes("queued")) {
    $("#metric-analysis").textContent = "Running";
    $("#metric-analysis-detail").textContent = "local pipeline active";
  } else if (latestStates.includes("completed")) {
    $("#metric-analysis").textContent = "V0.5 ready";
    $("#metric-analysis-detail").textContent = "local behavior patterns computed";
  } else if (latestStates.includes("partial")) {
    $("#metric-analysis").textContent = "Partial";
    $("#metric-analysis-detail").textContent = "some chats reached V0.5";
  } else if (latestStates.includes("blocked")) {
    $("#metric-analysis").textContent = "V0.2 ready";
    $("#metric-analysis-detail").textContent = "configure local model for V0.3";
  } else {
    $("#metric-analysis").textContent = "Ready";
    $("#metric-analysis-detail").textContent = "V0.2 structure available";
  }

  const dates = projects.flatMap((project) => [project.firstObservedAt, project.lastObservedAt]).filter(Boolean).sort();
  if (dates.length >= 2) {
    $("#metric-span").textContent = formatSpan(dates[0], dates.at(-1));
    $("#metric-span-detail").textContent = `${formatDate(dates[0])} → ${formatDate(dates.at(-1))}`;
  }

  $("#project-list").innerHTML = projects
    .map(
      (project) => `
        <article class="project-card">
          <div>
            <h3>${escapeHtml(project.title)}</h3>
            <p>${project.chatCount} chat${project.chatCount === 1 ? "" : "s"} · ${formatNumber(project.messageCount)} messages</p>
          </div>
          <div class="project-meta">
            <span>${project.firstObservedAt ? formatDate(project.firstObservedAt) : "no resolved start"}</span>
            <span>→</span>
            <span>${project.lastObservedAt ? formatDate(project.lastObservedAt) : "no resolved end"}</span>
            <button class="text-button project-analysis-button" data-analysis-project="${escapeHtml(project.id)}">${project.analysisStatus ? "Open analysis" : "Analyze"}</button>
          </div>
        </article>`,
    )
    .join("");
  $$("[data-analysis-project]").forEach((button) =>
    button.addEventListener("click", () => {
      state.analysisProjectId = button.dataset.analysisProject;
      navigate("analysis");
    }),
  );
}

function renderAnalysisTargets(projects) {
  const select = $("#analysis-project");
  if (!select) return;
  const previous = state.analysisProjectId ?? select.value;
  select.innerHTML = projects.length
    ? projects.map((project) => `<option value="${escapeHtml(project.id)}">${escapeHtml(project.title)} · ${project.chatCount} chat${project.chatCount === 1 ? "" : "s"}</option>`).join("")
    : '<option value="">No local project yet</option>';
  if (projects.some((project) => project.id === previous)) select.value = previous;
  state.analysisProjectId = select.value || null;
  $("#run-analysis").disabled = !state.analysisProjectId;
}



async function refreshAnalysisRuntime() {
  try {
    const { runtime } = await api("/api/analysis-runtime/status");
    state.analysisRuntime = runtime;
    renderAnalysisRuntime(runtime);
  } catch (error) {
    showToast(`Runtime status failed: ${error.message}`, "error");
  }
}

function renderAnalysisRuntime(runtime) {
  const remote = runtime?.remote || {};
  const pill = $("#remote-status-pill");
  if (pill) {
    const active = runtime?.mode === "remote";
    pill.textContent = active && remote.ready ? "active · remote" : remote.keyConfigured ? "configured" : "not configured";
    pill.className = `pill ${active && remote.ready ? "completed" : remote.keyConfigured ? "blocked" : ""}`;
  }
  const modelSelect = $("#remote-model-select");
  if (modelSelect && remote.model) modelSelect.value = remote.model;
  const reasoning = $("#remote-reasoning");
  if (reasoning && remote.reasoningEffort) reasoning.value = remote.reasoningEffort;
  const consent = $("#remote-consent");
  if (consent) consent.checked = Boolean(remote.consent);
  const runButton = $("#run-analysis");
  if (runButton && !runButton.disabled) runButton.textContent = runtime?.mode === "remote" ? "Run remote analysis" : "Run local analysis";
}

async function refreshLocalModel() {
  try {
    const { model } = await api("/api/local-model/status");
    state.localModel = model;
    renderLocalModel(model);
  } catch (error) {
    renderLocalModel({ available: false, ready: false, models: [], error: error.message, baseUrl: "http://127.0.0.1:11434" });
  }
}

function renderLocalModel(model) {
  const base = $("#model-base-url");
  const select = $("#model-select");
  const pill = $("#model-status-pill");
  if (!base || !select || !pill) return;
  if (document.activeElement !== base) base.value = model.baseUrl || "http://127.0.0.1:11434";
  select.innerHTML = model.models?.length
    ? ['<option value="">Choose installed model…</option>', ...model.models.map((entry) => `<option value="${escapeHtml(entry.model)}">${escapeHtml(entry.model)} · ${formatBytes(entry.size || 0)}</option>`)].join("")
    : '<option value="">No local models detected</option>';
  if (model.selectedModel && [...select.options].some((option) => option.value === model.selectedModel)) select.value = model.selectedModel;
  pill.textContent = model.ready ? "ready · local" : model.available ? "model needed" : "offline";
  pill.className = `pill ${model.ready ? "completed" : model.available ? "blocked" : "failed"}`;
  $("#model-help").textContent = model.ready
    ? `Ollama ${model.version || "local"} · ${model.selectedDigest ? model.selectedDigest.slice(0, 12) + "…" : "digest unavailable"}`
    : model.available && model.models?.length
      ? `Ollama ${model.version || "detected"} · choose one installed model`
      : model.available
        ? `Ollama ${model.version || "detected"} · no local models installed yet`
        : "Install/start Ollama locally, then refresh.";
  $("#model-error").classList.toggle("hidden", model.available);
  $("#model-error-copy").textContent = model.error || "Ollama was not reachable at the configured loopback address.";
}

$("#refresh-models").addEventListener("click", async () => {
  const button = $("#refresh-models"); button.disabled = true; button.textContent = "Checking…";
  try { await refreshLocalModel(); } finally { button.disabled = false; button.textContent = "Refresh"; }
});

$("#save-model").addEventListener("click", async () => {
  const button = $("#save-model"); button.disabled = true; button.textContent = "Saving…";
  try {
    const { model } = await api("/api/local-model/config", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({ baseUrl: $("#model-base-url").value, model: $("#model-select").value || null }),
    });
    state.localModel = model; renderLocalModel(model); showToast(model.ready ? "Local model configured." : "Local Ollama configuration saved.");
  } catch (error) { showToast(error.message, "error"); }
  finally { button.disabled = false; button.textContent = "Use this local model"; }
});

$("#save-remote-model").addEventListener("click", async () => {
  const button = $("#save-remote-model");
  const key = $("#remote-api-key").value.trim();
  if (!key && !state.analysisRuntime?.remote?.keyConfigured) { showToast("Enter a Groq API key for this app session.", "error"); return; }
  if (!$("#remote-consent").checked) { showToast("Remote test mode requires explicit consent that chat context leaves this device.", "error"); return; }
  button.disabled = true; button.textContent = "Configuring…";
  try {
    const { runtime } = await api("/api/analysis-runtime/remote", {
      method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify({
        apiKey: key || undefined,
        model: $("#remote-model-select").value,
        reasoningEffort: $("#remote-reasoning").value,
        consent: true,
      }),
    });
    $("#remote-api-key").value = "";
    state.analysisRuntime = runtime; renderAnalysisRuntime(runtime);
    showToast(`Remote test mode active · ${runtime.remote.model}`);
  } catch (error) { showToast(error.message, "error"); }
  finally { button.disabled = false; button.textContent = "Use remote test mode"; }
});

$("#use-local-runtime").addEventListener("click", async () => {
  try {
    const { runtime } = await api("/api/analysis-runtime/local", { method: "POST" });
    state.analysisRuntime = runtime; renderAnalysisRuntime(runtime); showToast("Local runtime active.");
  } catch (error) { showToast(error.message, "error"); }
});


function downloadJson(value, fileName) {
  const blob = new Blob([`${JSON.stringify(value, null, 2)}\n`], { type: "application/json" });
  const href = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = href;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(href), 1000);
}

$("#export-chatgpt-bridge").addEventListener("click", async () => {
  if (!state.analysisProjectId) { showToast("Choose a project first.", "error"); return; }
  const button = $("#export-chatgpt-bridge");
  button.disabled = true; button.textContent = "Building bundle…";
  try {
    const { bundle } = await api(`/api/projects/${encodeURIComponent(state.analysisProjectId)}/chatgpt-bridge/export`);
    downloadJson(bundle, `pbm-chatgpt-bridge-${bundle.bundleId}.json`);
    showToast("V0.2 bridge bundle exported. Upload that JSON here in ChatGPT.");
  } catch (error) { showToast(error.message, "error"); }
  finally { button.disabled = false; button.textContent = "Export V0.2 bundle"; }
});

$("#import-chatgpt-bridge").addEventListener("click", () => {
  if (!state.analysisProjectId) { showToast("Choose a project first.", "error"); return; }
  $("#chatgpt-bridge-file").click();
});

$("#chatgpt-bridge-file").addEventListener("change", async () => {
  const input = $("#chatgpt-bridge-file");
  const file = input.files?.[0];
  if (!file || !state.analysisProjectId) return;
  try {
    const text = await file.text();
    const payload = JSON.parse(text);
    const { run, pipeline } = await api(`/api/projects/${encodeURIComponent(state.analysisProjectId)}/chatgpt-bridge/import`, {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(payload),
    });
    state.analysis = run;
    renderAnalysis(run, pipeline);
    await refreshProjects();
    showToast("ChatGPT V0.3/V0.4 imported. V0.5 completed locally.");
  } catch (error) { showToast(error.message, "error"); }
  finally { input.value = ""; }
});

$("#analysis-project").addEventListener("change", () => {
  state.analysisProjectId = $("#analysis-project").value || null;
  refreshAnalysis();
});

$("#run-analysis").addEventListener("click", async () => {
  if (!state.analysisProjectId) return;
  const button = $("#run-analysis");
  button.disabled = true;
  button.textContent = "Starting…";
  try {
    const { run } = await api(`/api/projects/${encodeURIComponent(state.analysisProjectId)}/analysis/run`, { method: "POST" });
    state.analysis = run;
    renderAnalysis(run);
    pollAnalysis(run.id);
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    button.textContent = state.analysisRuntime?.mode === "remote" ? "Run remote analysis" : "Run local analysis";
    button.disabled = !state.analysisProjectId;
  }
});

async function refreshAnalysis() {
  if (state.route !== "analysis") return;
  if (!state.analysisProjectId) {
    $("#analysis-empty").classList.remove("hidden");
    $("#analysis-workspace").classList.add("hidden");
    return;
  }
  try {
    const data = await api(`/api/projects/${encodeURIComponent(state.analysisProjectId)}/analysis`);
    state.analysis = data.analysis;
    renderAnalysis(data.analysis, data.pipeline);
    if (data.analysis && ["queued", "running"].includes(data.analysis.status)) pollAnalysis(data.analysis.id);
  } catch (error) {
    showToast(error.message, "error");
  }
}

function pollAnalysis(runId) {
  if (state.analysisPoll) clearTimeout(state.analysisPoll);
  const tick = async () => {
    if (state.route !== "analysis") return;
    try {
      const { run, pipeline } = await api(`/api/analysis/${encodeURIComponent(runId)}`);
      state.analysis = run;
      renderAnalysis(run, pipeline);
      if (["queued", "running"].includes(run.status)) {
        state.analysisPoll = setTimeout(tick, 450);
      } else {
        state.analysisPoll = null;
        await refreshProjects();
      }
    } catch (error) {
      state.analysisPoll = null;
      showToast(error.message, "error");
    }
  };
  state.analysisPoll = setTimeout(tick, 180);
}

function renderAnalysis(run, pipeline = null) {
  $("#analysis-empty").classList.add("hidden");
  $("#analysis-workspace").classList.remove("hidden");
  const stages = pipeline ?? [
    { key: "v0_1_import", label: "Canonical import", version: "0.1" },
    { key: "v0_2_interaction", label: "Interaction structure", version: "0.2" },
    { key: "v0_3_pragmatic", label: "Pragmatics", version: "0.3" },
    { key: "v0_4_semantic_behavior", label: "Semantic behavior", version: "0.4.1" },
    { key: "v0_5_patterns", label: "Behavior patterns", version: "0.5" },
  ];

  if (!run) {
    $("#analysis-run-title").textContent = "Not run yet";
    $("#analysis-run-copy").textContent = state.localModel?.ready ? "Local semantic model is ready. Start a run through V0.5." : "V0.2 can run now; V0.3 will wait until a local model is configured.";
    $("#analysis-run-status").textContent = "ready";
    $("#analysis-run-status").className = "pill";
    $("#pipeline-grid").innerHTML = stages.map((stage, index) => pipelineCard(stage, index === 0 ? "completed" : "not_run", null)).join("");
    $("#analysis-chat-list").innerHTML = '<div class="analysis-empty-row">No structural run yet.</div>';
    return;
  }

  $("#analysis-run-title").textContent = run.status === "completed" ? "Behavior pipeline complete" : run.status === "partial" ? "Behavior pipeline partially complete" : run.status === "blocked" ? "Structure complete · local model needed" : `Run ${run.status}`;
  const activeStage = run.stages.find((item) => item.status === "running")?.stage;
  const activeCopy = {
    v0_1_import: "Loading the canonical import locally…",
    v0_2_interaction: "Reconstructing interaction structure locally…",
    v0_3_pragmatic: "Annotating pragmatic communication with the selected local model…",
    v0_4_semantic_behavior: "Deriving social events and behavioral observations locally…",
    v0_5_patterns: "Aggregating evidence into behavioral patterns locally…",
  };
  $("#analysis-run-copy").textContent = run.blockerMessage ?? run.errorText ?? (run.status === "running" ? (activeCopy[activeStage] ?? "Running local analysis…") : "Local analysis run state is persisted.");
  $("#analysis-run-status").textContent = run.status;
  $("#analysis-run-status").className = `pill ${run.status}`;

  const aggregate = new Map();
  for (const stage of stages) {
    const matches = run.stages.filter((item) => item.stage === stage.key);
    const statuses = matches.map((item) => item.status);
    let status = "not_run";
    if (statuses.includes("running")) status = "running";
    else if (statuses.includes("failed")) status = "failed";
    else if (statuses.includes("blocked")) status = "blocked";
    else if (statuses.includes("waiting_upstream")) status = "waiting_upstream";
    else if (matches.length && statuses.every((item) => item === "completed")) status = "completed";
    aggregate.set(stage.key, { status, matches });
  }
  $("#pipeline-grid").innerHTML = stages.map((stage) => {
    const item = aggregate.get(stage.key);
    return pipelineCard(stage, item.status, item.matches[0]?.blockerMessage ?? null);
  }).join("");

  const importGroups = new Map();
  for (const stage of run.stages) {
    if (!importGroups.has(stage.importId)) importGroups.set(stage.importId, { fileName: stage.fileName, relationshipType: stage.relationshipType, stages: [] });
    importGroups.get(stage.importId).stages.push(stage);
  }
  $("#analysis-chat-list").innerHTML = [...importGroups.values()].map((group) => {
    const interaction = group.stages.find((item) => item.stage === "v0_2_interaction");
    const pragmatic = group.stages.find((item) => item.stage === "v0_3_pragmatic");
    const semantic = group.stages.find((item) => item.stage === "v0_4_semantic_behavior");
    const patterns = group.stages.find((item) => item.stage === "v0_5_patterns");
    const summary = interaction?.summary;
    const terminalStage = [patterns, semantic, pragmatic, interaction].find((item) => item && item.status !== "waiting_upstream");
    const finalStatus = terminalStage?.status ?? "not_run";
    return `<article class="analysis-chat-card">
      <div class="analysis-chat-head"><div><b>${escapeHtml(group.fileName || "WhatsApp chat")}</b><span>${escapeHtml(group.relationshipType || "relationship unknown")}</span></div><span class="stage-status ${escapeHtml(finalStatus)}">${escapeHtml(finalStatus.replaceAll("_", " "))}</span></div>
      <div class="structure-stats">
        <div><strong>${summary ? formatNumber(summary.turnCount) : "—"}</strong><span>turns</span></div>
        <div><strong>${pragmatic?.summary ? formatNumber(pragmatic.summary.resolvedAnnotationCount ?? 0) : "—"}</strong><span>resolved pragmatics</span></div>
        <div><strong>${semantic?.summary ? formatNumber(semantic.summary.eventCount ?? 0) : "—"}</strong><span>social events</span></div>
        <div><strong>${semantic?.summary ? formatNumber(semantic.summary.observationCount ?? 0) : "—"}</strong><span>behavior observations</span></div>
        <div><strong>${patterns?.summary ? formatNumber(patterns.summary.patternCount ?? 0) : "—"}</strong><span>project patterns</span></div>
      </div>
      ${pragmatic?.summary?.model ? `<div class="model-provenance-line">${escapeHtml(pragmatic.summary.model.adapterId === "chatgpt-manual-bridge" ? "ChatGPT bridge" : pragmatic.summary.model.execution === "cloud" ? "Remote model" : "Local model")} · ${escapeHtml(pragmatic.summary.model.modelId)} · ${escapeHtml((pragmatic.summary.model.modelVersion || "unversioned").slice(0, 14))}</div>` : ""}
    </article>`;
  }).join("") || '<div class="analysis-empty-row">Run is queued; chat summaries will appear here.</div>';
}

function pipelineCard(stage, status, detail) {
  const copy = {
    v0_1_import: "Canonical messages + source provenance",
    v0_2_interaction: "Turns · sessions · response candidates · episodes",
    v0_3_pragmatic: "Local pragmatic annotation · explicit uncertainty",
    v0_4_semantic_behavior: "Social events · observations · opportunities",
    v0_5_patterns: "Deterministic aggregation · supporting + counterevidence",
  };
  return `<article class="pipeline-card ${escapeHtml(status)}"><div class="pipeline-card-top"><span>V${escapeHtml(stage.version)}</span><i class="stage-status ${escapeHtml(status)}">${escapeHtml(status.replaceAll("_", " "))}</i></div><h3>${escapeHtml(stage.label)}</h3><p>${escapeHtml(detail || copy[stage.key] || "")}</p></article>`;
}

const fileInput = $("#file-input");
const dropZone = $("#drop-zone");

dropZone.addEventListener("click", () => fileInput.click());
dropZone.addEventListener("keydown", (event) => {
  if (event.key === "Enter" || event.key === " ") fileInput.click();
});
fileInput.addEventListener("change", () => {
  const file = fileInput.files?.[0];
  if (file) parseFile(file);
});
for (const eventName of ["dragenter", "dragover"]) {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.add("dragging");
  });
}
for (const eventName of ["dragleave", "drop"]) {
  dropZone.addEventListener(eventName, (event) => {
    event.preventDefault();
    dropZone.classList.remove("dragging");
  });
}
dropZone.addEventListener("drop", (event) => {
  const file = event.dataTransfer?.files?.[0];
  if (file) parseFile(file);
});
$("#replace-file").addEventListener("click", () => fileInput.click());
$("#date-order").addEventListener("change", () => {
  if (state.file) parseFile(state.file, $("#date-order").value);
});

async function parseFile(file, dateOrder = "auto") {
  if (!file.name.toLowerCase().endsWith(".txt")) {
    showToast("Choose a WhatsApp .txt export for this alpha slice.", "error");
    return;
  }
  state.file = file;
  state.preview = null;
  state.focalParticipantId = null;
  dropZone.classList.add("hidden");
  $("#import-workbench").classList.add("hidden");
  $("#parse-progress").classList.remove("hidden");
  try {
    const buffer = await file.arrayBuffer();
    const preview = await api("/api/import/preview", {
      method: "POST",
      headers: {
        "content-type": "application/octet-stream",
        "x-file-name": encodeURIComponent(file.name),
        "x-date-order": dateOrder,
      },
      body: buffer,
    });
    state.preview = preview;
    renderPreview(preview, file);
  } catch (error) {
    showToast(error.message, "error");
    resetImport();
  } finally {
    $("#parse-progress").classList.add("hidden");
  }
}

function renderPreview(preview, file) {
  $("#import-workbench").classList.remove("hidden");
  $("#file-name").textContent = file.name;
  $("#file-meta").textContent = `${formatBytes(preview.sourceFile.byteLength)} · SHA ${preview.sourceFile.sha256.slice(0, 10)}…`;
  const status = $("#parse-status");
  status.textContent = preview.status;
  status.className = `pill ${preview.status}`;
  $("#date-order").value = preview.requestedDateOrder;
  $("#date-warning").classList.toggle("hidden", preview.detectedFormat.dateOrder !== "ambiguous");

  const participantGrid = $("#participant-grid");
  participantGrid.innerHTML = preview.participants
    .map((participant) => {
      const initials = participant.displayName.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("") || "?";
      return `<button class="participant-card" data-participant-id="${escapeHtml(participant.id)}">
        <span class="participant-avatar">${escapeHtml(initials)}</span>
        <span><b>${escapeHtml(participant.displayName || "Unnamed participant")}</b><small>participant in this export</small></span>
      </button>`;
    })
    .join("");
  $$(".participant-card").forEach((button) =>
    button.addEventListener("click", () => {
      state.focalParticipantId = button.dataset.participantId;
      $$(".participant-card").forEach((item) => item.classList.toggle("selected", item === button));
      validateSave();
    }),
  );

  $("#sum-messages").textContent = formatNumber(preview.summary.messageCount);
  $("#sum-participants").textContent = formatNumber(preview.summary.participantCount);
  $("#sum-period").textContent = preview.summary.firstResolvedLocalDateTime && preview.summary.lastResolvedLocalDateTime
    ? formatSpan(preview.summary.firstResolvedLocalDateTime, preview.summary.lastResolvedLocalDateTime)
    : "—";
  const issueCount = Object.values(preview.summary.issueCounts).reduce((sum, count) => sum + count, 0);
  $("#sum-issues").textContent = formatNumber(issueCount);
  $("#format-badge").textContent = `${preview.detectedFormat.envelope} · ${preview.detectedFormat.dateOrder} · ${preview.detectedFormat.clock}`;
  const issueList = $("#issue-list");
  issueList.classList.toggle("hidden", preview.issues.length === 0);
  issueList.innerHTML = preview.issues.slice(0, 8).map((issue) => `<div class="issue-row"><span class="issue-severity">${escapeHtml(issue.severity)}</span><span>${escapeHtml(issue.message)}</span></div>`).join("");
  validateSave();
}

$("#relationship-type").addEventListener("change", validateSave);
$("#project-title").addEventListener("input", validateSave);
$("#project-target").addEventListener("change", syncProjectMode);
function validateSave() {
  const canSave = Boolean(
    state.preview &&
    state.preview.status !== "failed" &&
    state.focalParticipantId &&
    $("#relationship-type").value &&
    ($("#project-target").value !== "new" || $("#project-title").value.trim()) &&
    state.preview.detectedFormat.dateOrder !== "ambiguous",
  );
  $("#save-import").disabled = !canSave;
}

$("#save-import").addEventListener("click", async () => {
  if (!state.preview) return;
  const button = $("#save-import");
  button.disabled = true;
  const previous = button.textContent;
  button.textContent = "Saving locally…";
  try {
    const result = await api("/api/import/save", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        previewId: state.preview.previewId,
        projectId: $("#project-target").value === "new" ? null : $("#project-target").value,
        projectTitle: $("#project-title").value.trim(),
        focalParticipantId: state.focalParticipantId,
        relationshipType: $("#relationship-type").value,
      }),
    });
    showToast(result.duplicate ? "This chat is already stored in the project." : "Chat saved locally. The project is ready for structural analysis.");
    resetImport();
    navigate("home");
  } catch (error) {
    showToast(error.message, "error");
    validateSave();
  } finally {
    button.textContent = previous;
  }
});


function renderInsightProjectTargets(projects = state.projects) {
  const patternSelect = $("#patterns-project");
  const evidenceSelect = $("#evidence-project");
  const options = projects.length
    ? projects.map((project) => `<option value="${escapeHtml(project.id)}">${escapeHtml(project.title)} · ${project.chatCount} chat${project.chatCount === 1 ? "" : "s"}</option>`).join("")
    : '<option value="">No local project yet</option>';
  if (patternSelect) {
    const previous = state.patternProjectId ?? patternSelect.value;
    patternSelect.innerHTML = options;
    if (projects.some((project) => project.id === previous)) patternSelect.value = previous;
    state.patternProjectId = patternSelect.value || null;
  }
  if (evidenceSelect) {
    const previous = state.evidenceProjectId ?? state.patternProjectId ?? evidenceSelect.value;
    evidenceSelect.innerHTML = options;
    if (projects.some((project) => project.id === previous)) evidenceSelect.value = previous;
    state.evidenceProjectId = evidenceSelect.value || null;
  }
}

$("#patterns-project").addEventListener("change", () => {
  state.patternProjectId = $("#patterns-project").value || null;
  state.patternDashboard = null;
  refreshPatternDashboard();
});
$("#patterns-refresh").addEventListener("click", refreshPatternDashboard);
$("#evidence-project").addEventListener("change", () => {
  state.evidenceProjectId = $("#evidence-project").value || null;
  state.selectedPatternId = null;
  state.patternDetail = null;
  state.selectedEvidenceId = null;
  state.evidenceDetail = null;
  refreshEvidenceDashboard();
});
$("#evidence-pattern").addEventListener("change", () => {
  state.selectedPatternId = $("#evidence-pattern").value || null;
  state.selectedEvidenceId = null;
  state.evidenceDetail = null;
  refreshPatternEvidence();
});
$$('[data-evidence-filter]').forEach((button) => button.addEventListener("click", () => {
  state.evidenceRoleFilter = button.dataset.evidenceFilter;
  $$('[data-evidence-filter]').forEach((item) => item.classList.toggle("active", item === button));
  renderEvidenceList();
}));

async function refreshPatternDashboard() {
  if (state.route !== "patterns" || !state.patternProjectId) {
    $("#patterns-empty").classList.remove("hidden");
    $("#patterns-workspace").classList.add("hidden");
    return;
  }
  try {
    const { dashboard } = await api(`/api/projects/${encodeURIComponent(state.patternProjectId)}/patterns`);
    state.patternDashboard = dashboard;
    renderPatternDashboard(dashboard);
  } catch (error) {
    showToast(error.message, "error");
  }
}

function renderPatternDashboard(dashboard) {
  if (!dashboard || dashboard.status !== "ready") {
    $("#patterns-empty").classList.remove("hidden");
    $("#patterns-workspace").classList.add("hidden");
    return;
  }
  $("#patterns-empty").classList.add("hidden");
  $("#patterns-workspace").classList.remove("hidden");
  $("#patterns-run-id").textContent = dashboard.runId ? `${dashboard.runId.slice(0, 20)}…` : "—";
  $("#patterns-record-count").textContent = formatNumber(dashboard.summary?.patternCount ?? 0);
  $("#patterns-insufficient-count").textContent = formatNumber(dashboard.summary?.insufficientPatternCount ?? 0);
  $("#pattern-grid").innerHTML = dashboard.patterns.map((group) => renderPatternCard(group)).join("");
  $$('[data-open-pattern]').forEach((button) => button.addEventListener("click", () => {
    state.evidenceProjectId = state.patternProjectId;
    state.selectedPatternId = button.dataset.openPattern;
    state.selectedEvidenceId = null;
    navigate("evidence");
  }));
}

function renderPatternCard(group) {
  const meta = patternMeta[group.patternType] ?? { label: humanizeCode(group.patternType), short: "Behavior pattern" };
  const selected = group.scopes.find((scope) => scope.id === group.selectedPatternId) ?? group.scopes[0] ?? null;
  if (!selected) {
    return `<article class="pattern-card unavailable">
      <div class="pattern-card-head"><div><span class="pattern-index">${escapeHtml(meta.label)}</span><h3>${escapeHtml(meta.label)}</h3></div><span class="sufficiency-chip insufficient">not observable</span></div>
      <p>${escapeHtml(meta.short)}</p>
      <div class="pattern-empty-copy">No V0.5 pattern record was emitted for this construct in the latest run.</div>
    </article>`;
  }
  const dist = selected.distribution;
  const support = dist.supportRate;
  const supportPct = support == null ? null : Math.round(support * 100);
  const scopeCount = group.scopes.length;
  const dyads = dist.byDyad.filter((row) => row.eligibleCount > 0).slice(0, 4);
  const time = dist.byTime.filter((row) => row.eligibleCount > 0 && row.supportRate != null).slice(-6);
  return `<article class="pattern-card ${escapeHtml(selected.sufficiency.overall)}">
    <div class="pattern-card-head">
      <div><span class="pattern-index">${escapeHtml(selected.scopeLabel)}</span><h3>${escapeHtml(meta.label)}</h3></div>
      <span class="sufficiency-chip ${escapeHtml(selected.sufficiency.overall)}">${escapeHtml(selected.sufficiency.overall)}</span>
    </div>
    <p>${escapeHtml(meta.short)}</p>
    <div class="evidence-rate-row">
      <div><strong>${supportPct == null ? "—" : `${supportPct}%`}</strong><span>support rate · eligible evidence only</span></div>
      <div class="evidence-meter" aria-label="Evidence balance"><span class="support-fill" style="width:${supportPct ?? 0}%"></span></div>
    </div>
    <div class="pattern-count-grid">
      <div><strong>${formatNumber(dist.eligibleCount)}</strong><span>eligible</span></div>
      <div class="support-text"><strong>${formatNumber(dist.supportingCount)}</strong><span>support</span></div>
      <div class="counter-text"><strong>${formatNumber(dist.counterevidenceCount)}</strong><span>counter</span></div>
      <div class="ambiguous-text"><strong>${formatNumber(dist.ambiguousCount)}</strong><span>ambiguous</span></div>
    </div>
    ${dyads.length ? `<div class="pattern-mini-section"><span>By relationship</span>${dyads.map((row) => miniBar(row.label, row.supportRate, row.eligibleCount)).join("")}</div>` : ""}
    ${time.length ? `<div class="pattern-mini-section"><span>Recent time bins</span><div class="time-mini-bars">${time.map((row) => `<div title="${escapeHtml(row.key)} · ${Math.round(row.supportRate * 100)}%"><i style="height:${Math.max(8, Math.round(row.supportRate * 38))}px"></i><small>${escapeHtml(shortTimeKey(row.key))}</small></div>`).join("")}</div></div>` : ""}
    <div class="pattern-card-foot">
      <div><span class="balance-dot ${escapeHtml(selected.evidenceBalance)}"></span>${escapeHtml(selected.evidenceBalance.replaceAll("_", " "))}${scopeCount > 1 ? ` · ${scopeCount} scopes` : ""}</div>
      <button class="text-button" data-open-pattern="${escapeHtml(selected.id)}">Inspect evidence →</button>
    </div>
  </article>`;
}

function miniBar(label, rate, eligible) {
  const pct = rate == null ? 0 : Math.round(rate * 100);
  return `<div class="mini-bar-row"><span>${escapeHtml(label)}</span><div><i style="width:${pct}%"></i></div><b>${rate == null ? "—" : `${pct}%`} <small>n=${formatNumber(eligible)}</small></b></div>`;
}

async function refreshEvidenceDashboard() {
  if (state.route !== "evidence" || !state.evidenceProjectId) {
    renderEvidenceEmpty();
    return;
  }
  try {
    const { dashboard } = await api(`/api/projects/${encodeURIComponent(state.evidenceProjectId)}/patterns`);
    state.patternDashboard = dashboard;
    if (dashboard.status !== "ready") return renderEvidenceEmpty();
    const select = $("#evidence-pattern");
    const options = [];
    for (const group of dashboard.patterns) {
      const meta = patternMeta[group.patternType] ?? { label: humanizeCode(group.patternType) };
      for (const scope of group.scopes) options.push(`<option value="${escapeHtml(scope.id)}">${escapeHtml(meta.label)} · ${escapeHtml(scope.scopeLabel)}</option>`);
    }
    select.innerHTML = options.join("") || '<option value="">No pattern records</option>';
    if (state.selectedPatternId && [...select.options].some((option) => option.value === state.selectedPatternId)) select.value = state.selectedPatternId;
    else state.selectedPatternId = select.value || null;
    await refreshPatternEvidence();
  } catch (error) {
    showToast(error.message, "error");
    renderEvidenceEmpty();
  }
}

async function refreshPatternEvidence() {
  if (state.route !== "evidence" || !state.evidenceProjectId || !state.selectedPatternId) return renderEvidenceEmpty();
  try {
    const { detail } = await api(`/api/projects/${encodeURIComponent(state.evidenceProjectId)}/patterns/${encodeURIComponent(state.selectedPatternId)}`);
    state.patternDetail = detail;
    $("#evidence-empty").classList.add("hidden");
    $("#evidence-workspace").classList.remove("hidden");
    renderEvidencePatternSummary(detail.pattern);
    renderEvidenceList();
    if (state.selectedEvidenceId && detail.evidence.some((item) => item.id === state.selectedEvidenceId)) await openEvidenceItem(state.selectedEvidenceId);
    else {
      state.selectedEvidenceId = null;
      state.evidenceDetail = null;
      $("#evidence-inspector-empty").classList.remove("hidden");
      $("#evidence-detail").classList.add("hidden");
    }
  } catch (error) {
    showToast(error.message, "error");
    renderEvidenceEmpty();
  }
}

function renderEvidenceEmpty() {
  $("#evidence-empty").classList.remove("hidden");
  $("#evidence-workspace").classList.add("hidden");
}

function renderEvidencePatternSummary(pattern) {
  const meta = patternMeta[pattern.patternType] ?? { label: humanizeCode(pattern.patternType) };
  const rate = pattern.distribution.supportRate;
  $("#evidence-pattern-summary").innerHTML = `<div class="kicker">${escapeHtml(pattern.scopeLabel)}</div>
    <h3>${escapeHtml(meta.label)}</h3>
    <div class="evidence-summary-rate"><strong>${rate == null ? "—" : `${Math.round(rate * 100)}%`}</strong><span>support rate<br><small>${formatNumber(pattern.distribution.eligibleCount)} eligible situations</small></span></div>
    <div class="evidence-summary-counts"><span class="support-text">${formatNumber(pattern.distribution.supportingCount)} supporting</span><span class="counter-text">${formatNumber(pattern.distribution.counterevidenceCount)} counter</span><span class="ambiguous-text">${formatNumber(pattern.distribution.ambiguousCount)} ambiguous</span></div>
    <div class="evidence-boundary-note"><b>${escapeHtml(pattern.sufficiency.overall)}</b> sufficiency · ${escapeHtml(pattern.uncertainty.status)} uncertainty</div>`;
}

function renderEvidenceList() {
  const container = $("#evidence-list");
  const detail = state.patternDetail;
  if (!detail) return container.innerHTML = "";
  const items = detail.evidence.filter((item) => state.evidenceRoleFilter === "all" || item.role === state.evidenceRoleFilter);
  container.innerHTML = items.length ? items.map((item) => {
    const rationale = rationaleCopy[item.rationaleCode] ?? humanizeCode(item.rationaleCode);
    const time = item.time ? formatDate(item.time) : "time unresolved";
    return `<button class="evidence-row ${escapeHtml(item.role)} ${item.id === state.selectedEvidenceId ? "selected" : ""}" data-evidence-id="${escapeHtml(item.id)}">
      <span class="evidence-role-mark"></span>
      <span class="evidence-row-copy"><b>${escapeHtml(rationale)}</b><small>${escapeHtml(time)}${item.relationshipLabel ? ` · ${escapeHtml(item.relationshipLabel)}` : ""}</small></span>
      <span class="evidence-source-tag">${escapeHtml(sourceTypeLabel(item.sourceType))}${item.feedbackCount ? ` · ${item.feedbackCount} note${item.feedbackCount === 1 ? "" : "s"}` : ""}</span>
    </button>`;
  }).join("") : '<div class="analysis-empty-row">No evidence items in this role.</div>';
  $$('[data-evidence-id]').forEach((button) => button.addEventListener("click", () => openEvidenceItem(button.dataset.evidenceId)));
}

async function openEvidenceItem(evidenceId) {
  if (!state.evidenceProjectId || !state.selectedPatternId) return;
  state.selectedEvidenceId = evidenceId;
  renderEvidenceList();
  $("#evidence-inspector-empty").classList.add("hidden");
  $("#evidence-detail").classList.remove("hidden");
  $("#evidence-detail").innerHTML = '<div class="evidence-loading">Loading local evidence chain…</div>';
  try {
    const { detail } = await api(`/api/projects/${encodeURIComponent(state.evidenceProjectId)}/patterns/${encodeURIComponent(state.selectedPatternId)}/evidence/${encodeURIComponent(evidenceId)}`);
    state.evidenceDetail = detail;
    renderEvidenceDetail(detail);
  } catch (error) {
    showToast(error.message, "error");
    $("#evidence-detail").innerHTML = `<div class="callout warning"><div><strong>Could not reconstruct evidence.</strong><span>${escapeHtml(error.message)}</span></div></div>`;
  }
}

function renderEvidenceDetail(detail) {
  const rationale = rationaleCopy[detail.evidence.rationaleCode] ?? humanizeCode(detail.evidence.rationaleCode);
  const eventFamilies = detail.event?.selectedFamilies?.length ? detail.event.selectedFamilies : detail.evidence.eventFamilies;
  const source = renderEvidenceSource(detail.source);
  const pragmatics = detail.pragmatics?.length ? `<div class="inspector-section"><div class="inspector-section-head"><span>Pragmatic interpretation</span><small>V0.3</small></div><div class="pragmatic-chip-list">${detail.pragmatics.map(renderPragmaticChip).join("")}</div></div>` : "";
  const turns = detail.chat.turns?.length ? detail.chat.turns.map(renderChatTurn).join("") : '<div class="analysis-empty-row">No turn context resolved for this item.</div>';
  const feedback = detail.feedback?.length ? `<div class="feedback-history">${detail.feedback.map((item) => `<div><b>${escapeHtml(humanizeCode(item.feedbackKind))}</b><span>${item.note ? escapeHtml(item.note) : "No note"}</span><small>${formatDateTime(item.createdAt)} · review only · does not alter analysis</small></div>`).join("")}</div>` : '<p class="muted-copy">No review feedback recorded for this evidence item.</p>';
  $("#evidence-detail").innerHTML = `<div class="evidence-detail-head">
      <div><div class="kicker">${escapeHtml(detail.evidence.role)} EVIDENCE</div><h3>${escapeHtml(rationale)}</h3></div>
      <span class="evidence-source-tag">${escapeHtml(sourceTypeLabel(detail.evidence.sourceType))}</span>
    </div>
    <div class="evidence-why-grid">
      <div><span>V0.5 rationale</span><b>${escapeHtml(detail.evidence.rationaleCode)}</b></div>
      <div><span>Actor</span><b>${escapeHtml(detail.evidence.actorLabel || "unresolved")}</b></div>
      <div><span>Relationship</span><b>${escapeHtml(detail.evidence.relationshipLabel || detail.chat.relationshipType || "unresolved")}</b></div>
      <div><span>Event</span><b>${escapeHtml(eventFamilies?.length ? eventFamilies.join(" · ") : "not event-based")}</b></div>
    </div>
    ${source}
    ${pragmatics}
    <div class="inspector-section chat-evidence-section">
      <div class="inspector-section-head"><span>Original chat</span><small>${escapeHtml(detail.chat.fileName || "local source")}</small></div>
      <div class="chat-thread">${turns}</div>
      <div class="privacy-inline"><span class="status-dot"></span>Original message text is served only from the local loopback process for this evidence view.</div>
    </div>
    <div class="inspector-section provenance-section">
      <div class="inspector-section-head"><span>Provenance</span><small>traceable</small></div>
      <div class="provenance-grid"><div><span>Pattern producer</span><b>${escapeHtml(`${detail.provenance.patternProducer?.name || "pattern-engine"} ${detail.provenance.patternProducer?.version || ""}`)}</b></div><div><span>Semantic model</span><b>${escapeHtml(detail.provenance.semanticModel?.modelId || "n/a")}</b></div><div><span>Pragmatic model</span><b>${escapeHtml(detail.provenance.pragmaticModel?.modelId || "n/a")}</b></div><div><span>Evidence scope</span><b>${escapeHtml((detail.provenance.evidenceScopeId || "n/a").slice(0, 28))}</b></div></div>
    </div>
    <div class="inspector-section feedback-section">
      <div class="inspector-section-head"><span>Self-pilot review</span><small>separate from analysis</small></div>
      <p class="muted-copy">Flag a likely interpretation problem or missing context. This is stored append-only as review feedback and <b>does not change V0.3, V0.4, V0.5 or any score.</b></p>
      <div class="feedback-form">
        <select id="feedback-kind">
          <option value="incorrect_interpretation">Incorrect interpretation</option>
          <option value="sarcasm_or_irony">Sarcasm / irony missed</option>
          <option value="not_relevant_event">Not the relevant event</option>
          <option value="missing_offline_context">Missing offline / call context</option>
          <option value="relationship_context">Relationship context matters</option>
          <option value="other">Other</option>
        </select>
        <textarea id="feedback-note" maxlength="2000" placeholder="What is wrong or missing here? (optional)"></textarea>
        <button id="save-feedback" class="secondary">Record review feedback</button>
      </div>
      ${feedback}
    </div>`;
  $("#save-feedback").addEventListener("click", saveEvidenceFeedback);
}

async function saveEvidenceFeedback() {
  if (!state.evidenceProjectId || !state.selectedPatternId || !state.selectedEvidenceId) return;
  const button = $("#save-feedback");
  button.disabled = true;
  try {
    await api(`/api/projects/${encodeURIComponent(state.evidenceProjectId)}/patterns/${encodeURIComponent(state.selectedPatternId)}/evidence/${encodeURIComponent(state.selectedEvidenceId)}/feedback`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ feedbackKind: $("#feedback-kind").value, note: $("#feedback-note").value }),
    });
    showToast("Review feedback recorded separately. The analysis itself was not changed.");
    await refreshPatternEvidence();
  } catch (error) {
    showToast(error.message, "error");
  } finally {
    if ($("#save-feedback")) $("#save-feedback").disabled = false;
  }
}

function renderEvidenceSource(source) {
  if (!source) return '<div class="callout warning"><div><strong>Lower-layer source unavailable.</strong><span>The pattern evidence reference exists, but the source object could not be resolved.</span></div></div>';
  let body = "";
  if (source.type === "behavior_observation") body = `<b>${escapeHtml(humanizeCode(source.behaviorType))}</b><span>${escapeHtml(source.actorLabel)} → ${escapeHtml(source.targetLabels.join(", ") || "target unresolved")} · ${escapeHtml(source.occurrence)}</span>`;
  else if (source.type === "behavior_opportunity") body = `<b>${escapeHtml(humanizeCode(source.opportunityType))} opportunity</b><span>${escapeHtml(source.actorLabel)} → ${escapeHtml(source.targetLabels.join(", ") || "target unresolved")} · ${escapeHtml(humanizeCode(source.outcomeStatus))}${source.observedBehaviors.length ? ` · observed: ${escapeHtml(source.observedBehaviors.map(humanizeCode).join(", "))}` : ""}</span>`;
  else if (source.type === "temporal_session") body = `<b>Temporal session</b><span>${escapeHtml(humanizeCode(source.boundaryReason))} · boundary ${escapeHtml(source.boundaryStatus)}</span>`;
  else if (source.type === "pragmatic_modifier") body = `<b>${escapeHtml(humanizeCode(source.modifier))}: ${escapeHtml(humanizeCode(source.value))}</b><span>V0.3 pragmatic modifier used directly by V0.5.</span>`;
  else body = `<b>${escapeHtml(sourceTypeLabel(source.type))}</b>`;
  return `<div class="inspector-section"><div class="inspector-section-head"><span>Immediate source</span><small>lower layer</small></div><div class="source-object-card">${body}<small>uncertainty: ${escapeHtml(source.uncertainty?.status || "n/a")}</small></div></div>`;
}

function renderPragmaticChip(annotation) {
  let value = annotation.value ? `${humanizeCode(annotation.modifier)}: ${humanizeCode(annotation.value)}` : "";
  if (annotation.values?.length) value = annotation.values.map((item) => humanizeCode(item.value)).join(" / ");
  if (annotation.participants?.length) value = `to ${annotation.participants.join(", ")}`;
  return `<span class="pragmatic-chip"><small>${escapeHtml(humanizeCode(annotation.type))}</small><b>${escapeHtml(value || annotation.targetType || "resolved")}</b><i>${escapeHtml(annotation.uncertainty?.status || "")}</i></span>`;
}

function renderChatTurn(turn) {
  return `<div class="chat-turn ${turn.isFocal ? "focal" : "counterpart"}">
    <div class="chat-turn-meta"><b>${escapeHtml(turn.participantLabel)}</b><span>${turn.timeRange?.from ? escapeHtml(formatDateTime(turn.timeRange.from)) : "time unresolved"}</span></div>
    <div class="chat-bubbles">${turn.messages.map((message) => `<div class="chat-bubble"><span>${escapeHtml(message.text)}</span><small>${escapeHtml(message.timestamp.localDateTime ? formatClock(message.timestamp.localDateTime) : message.timestamp.raw)}</small></div>`).join("")}</div>
  </div>`;
}

function sourceTypeLabel(value) {
  return ({ behavior_observation: "behavior observation", behavior_opportunity: "behavior opportunity", temporal_session: "temporal session", pragmatic_modifier: "pragmatic modifier", derived_aggregate: "derived aggregate" })[value] ?? humanizeCode(value);
}
function humanizeCode(value) { return String(value ?? "").replaceAll("_", " ").replace(/\b\w/g, (letter) => letter.toUpperCase()); }
function shortTimeKey(value) { return value.includes("-") ? value.slice(5) : value; }
function formatDateTime(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).replace("T", " ").slice(0, 16);
  return new Intl.DateTimeFormat("de-DE", { year: "numeric", month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" }).format(date);
}
function formatClock(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value).slice(11, 16);
  return new Intl.DateTimeFormat("de-DE", { hour: "2-digit", minute: "2-digit" }).format(date);
}

function resetImport() {
  state.file = null;
  state.preview = null;
  state.focalParticipantId = null;
  fileInput.value = "";
  dropZone.classList.remove("hidden");
  $("#parse-progress").classList.add("hidden");
  $("#import-workbench").classList.add("hidden");
  $("#relationship-type").value = "";
}

function formatNumber(value) {
  return new Intl.NumberFormat("de-DE").format(value ?? 0);
}
function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}
function formatDate(value) {
  const date = new Date(`${value.length === 16 ? value : value.slice(0, 19)}`);
  if (Number.isNaN(date.getTime())) return value.slice(0, 10);
  return new Intl.DateTimeFormat("de-DE", { year: "numeric", month: "short", day: "numeric" }).format(date);
}
function formatSpan(from, to) {
  const start = new Date(from);
  const end = new Date(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) return "—";
  const days = Math.max(0, (end - start) / 86_400_000);
  if (days < 2) return "< 2 days";
  if (days < 60) return `${Math.round(days)} days`;
  if (days < 730) return `${Math.round(days / 30.44)} mo`;
  return `${(days / 365.25).toFixed(1)} yr`;
}
function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

checkRuntime();
refreshProjects();
