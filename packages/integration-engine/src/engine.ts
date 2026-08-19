import { computePlanHash, INTEGRATION_PRODUCER, INTEGRATION_SCHEMA_VERSION, resolveResearchContext } from './config.js';
import { stableId } from './hash.js';
import { auditQuestionnaireUses, makeIntegrationIssue, validateInputSubjects, validatePlan } from './validation.js';
import type {
  IntegrationAlternativeExplanation,
  IntegrationComparison,
  IntegrationConstructDefinition,
  IntegrationConstructSummary,
  IntegrationDirection,
  IntegrationEvidenceEdge,
  IntegrationEvidenceRef,
  IntegrationInput,
  IntegrationIssue,
  IntegrationPlan,
  IntegrationRelation,
  IntegrationRelationCounts,
  IntegrationResult,
  IntegrationScopeAlignment,
  IntegrationUncertainty,
  QuestionnaireIntegrationInput,
  QuestionnaireScaleBinding,
  UpstreamBehaviorPattern,
  UpstreamQuestionnaireScaleScore,
  UpstreamSelfReportClaim,
} from './types.js';

interface Projection {
  direction: IntegrationDirection;
  refs: IntegrationEvidenceRef[];
  tentative: boolean;
  mixed: boolean;
  observable: boolean;
  reasons: string[];
}

function relationCounts(): IntegrationRelationCounts {
  return {
    agreement: 0,
    partial_agreement: 0,
    context_specific_agreement: 0,
    discrepancy: 0,
    missing_evidence: 0,
    insufficient_observability: 0,
    not_comparable: 0,
  };
}

function patternProjection(pattern: UpstreamBehaviorPattern): Projection {
  let direction: IntegrationDirection = 'unknown';
  if (pattern.evidenceBalance === 'support_dominant') direction = 'positive';
  if (pattern.evidenceBalance === 'counterevidence_dominant') direction = 'negative';
  if (pattern.evidenceBalance === 'mixed') direction = 'mixed';
  const observable = pattern.uncertainty.status !== 'not_observable' && !pattern.uncertainty.reasons.includes('construct_not_observable');
  return {
    direction,
    refs: [{ channel: 'communication', objectType: 'behavior_pattern', objectId: pattern.id }],
    tentative: pattern.sufficiency.overall !== 'adequate',
    mixed: direction === 'mixed',
    observable,
    reasons: [...pattern.uncertainty.reasons],
  };
}

function selfReportProjection(claim: UpstreamSelfReportClaim): Projection {
  let direction: IntegrationDirection = 'unknown';
  if (claim.stance === 'asserted' || claim.stance === 'tentative') direction = 'positive';
  if (claim.stance === 'denied') direction = 'negative';
  if (claim.stance === 'ambivalent') direction = 'mixed';
  return {
    direction,
    refs: [{ channel: 'self_report', objectType: 'self_report_claim', objectId: claim.id }],
    tentative: claim.stance === 'tentative',
    mixed: claim.stance === 'ambivalent',
    observable: true,
    reasons: [],
  };
}

function questionnaireProjection(
  input: QuestionnaireIntegrationInput,
  binding: QuestionnaireScaleBinding,
): { projection: Projection; scale: UpstreamQuestionnaireScaleScore | null; issueCodes: IntegrationIssue['code'][] } {
  const scale = input.result.scaleScores.find((item) => item.scaleId === binding.scaleId) ?? null;
  if (!scale) {
    return {
      projection: { direction: 'unknown', refs: [{ channel: 'questionnaire', objectType: 'questionnaire_result', objectId: input.result.id }], tentative: false, mixed: false, observable: true, reasons: ['scale_missing'] },
      scale: null,
      issueCodes: ['QUESTIONNAIRE_SCALE_NOT_FOUND'],
    };
  }
  const refs: IntegrationEvidenceRef[] = [{ channel: 'questionnaire', objectType: 'questionnaire_scale_score', objectId: `${input.result.id}:${scale.scaleId}` }];
  if (scale.status !== 'scored' || scale.score === null) {
    return {
      projection: { direction: 'unknown', refs, tentative: false, mixed: false, observable: true, reasons: ['scale_unscorable'] },
      scale,
      issueCodes: ['QUESTIONNAIRE_UNSCORABLE'],
    };
  }
  if (!binding.interpretation) {
    return {
      projection: { direction: 'unknown', refs, tentative: false, mixed: false, observable: true, reasons: ['reference_required'] },
      scale,
      issueCodes: ['QUESTIONNAIRE_REFERENCE_MISSING'],
    };
  }
  const comparison = input.result.referenceComparisons.find((item) =>
    item.scaleId === binding.scaleId && item.referenceSetId === binding.interpretation?.referenceSetId,
  );
  if (!comparison || comparison.status !== 'computed' || comparison.zScore === null) {
    return {
      projection: { direction: 'unknown', refs, tentative: false, mixed: false, observable: true, reasons: ['reference_missing'] },
      scale,
      issueCodes: ['QUESTIONNAIRE_REFERENCE_MISSING'],
    };
  }
  refs.push({ channel: 'questionnaire', objectType: 'questionnaire_reference_comparison', objectId: `${input.result.id}:${comparison.referenceSetId}:${comparison.scaleId}` });
  const rule = binding.interpretation;
  const z = comparison.zScore;
  let direction: IntegrationDirection = 'mixed';
  if (Math.abs(z) > rule.neutralBandAbsZ) {
    const higher = z > 0;
    const positive = rule.higherRepresents === 'positive' ? higher : !higher;
    direction = positive ? 'positive' : 'negative';
  }
  return {
    projection: { direction, refs, tentative: false, mixed: direction === 'mixed', observable: true, reasons: [] },
    scale,
    issueCodes: [],
  };
}

function parseDate(value: string | null): number | null {
  if (!value) return null;
  const n = Date.parse(value);
  return Number.isFinite(n) ? n : null;
}

function temporalAlignment(pattern: UpstreamBehaviorPattern, claim: UpstreamSelfReportClaim): IntegrationScopeAlignment['temporal'] {
  const scope = claim.temporalScope;
  if (scope.kind === 'future_expectation') return 'disjoint';
  if (scope.kind === 'habitual_general' || scope.kind === 'lifetime_general' || scope.kind === 'current') return 'overlap';
  if (scope.kind === 'unspecified' || scope.kind === 'event_time') return 'unknown';
  const pFrom = parseDate(pattern.evidenceScope.observedPeriod.from);
  const pTo = parseDate(pattern.evidenceScope.observedPeriod.to);
  const cFrom = parseDate(scope.from);
  const cTo = parseDate(scope.to);
  if (pFrom === null || pTo === null || cFrom === null || cTo === null) return 'unknown';
  if (cTo < pFrom || cFrom > pTo) return 'disjoint';
  if (cFrom <= pFrom && cTo >= pTo) return 'overlap';
  if (pFrom <= cFrom && pTo >= cTo) return 'overlap';
  return 'partial_overlap';
}

function relationshipAlignment(pattern: UpstreamBehaviorPattern, claim: UpstreamSelfReportClaim): IntegrationScopeAlignment['relationship'] {
  const claimIds = claim.contextScope.relationshipIds;
  const claimTypes = claim.contextScope.relationshipTypes;
  if (claimIds.length === 0 && claimTypes.length === 0) return 'unknown';
  if (claimIds.length > 0) {
    const overlap = claimIds.some((id) => pattern.relationshipIds.includes(id));
    if (overlap) return 'same';
    if (pattern.relationshipIds.length > 0) return 'disjoint';
  }
  if (claimTypes.length > 0 && pattern.relationshipType) {
    return claimTypes.includes(pattern.relationshipType) ? 'compatible' : 'disjoint';
  }
  return 'unknown';
}

function hasExactPatternAnchor(pattern: UpstreamBehaviorPattern, claim: UpstreamSelfReportClaim): boolean {
  return claim.anchorRefs.some((anchor) => anchor.channel === 'communication' && anchor.objectType === 'behavior_pattern' && anchor.objectId === pattern.id);
}

function scopeAlignment(pattern: UpstreamBehaviorPattern, claim: UpstreamSelfReportClaim): IntegrationScopeAlignment {
  const temporal = temporalAlignment(pattern, claim);
  const relationship = relationshipAlignment(pattern, claim);
  const anchor = hasExactPatternAnchor(pattern, claim) ? 'exact' : 'none';
  let overall: IntegrationScopeAlignment['overall'] = 'unknown';
  if (temporal === 'disjoint' || relationship === 'disjoint') overall = 'disjoint';
  else if (anchor === 'exact') overall = 'exact_or_strong';
  else if (temporal === 'partial_overlap') overall = 'partial';
  else if (relationship === 'same' || relationship === 'compatible') overall = 'compatible';
  else if (temporal === 'overlap') overall = 'compatible';
  return { subject: 'same', temporal, relationship, anchor, overall };
}

function genericScope(overall: IntegrationScopeAlignment['overall'] = 'unknown'): IntegrationScopeAlignment {
  return { subject: 'same', temporal: 'unknown', relationship: 'unknown', anchor: 'none', overall };
}

function questionnaireSelfScope(claim: UpstreamSelfReportClaim): IntegrationScopeAlignment {
  if (claim.temporalScope.kind === 'future_expectation') {
    return { subject: 'same', temporal: 'disjoint', relationship: 'unknown', anchor: 'none', overall: 'disjoint' };
  }
  const contextLimited = claim.contextScope.relationshipIds.length > 0 || claim.contextScope.relationshipTypes.length > 0 || claim.contextScope.situationTags.length > 0;
  if (contextLimited) return { subject: 'same', temporal: 'unknown', relationship: 'unknown', anchor: 'none', overall: 'partial' };
  if (claim.temporalScope.kind === 'unspecified' || claim.temporalScope.kind === 'event_time') return genericScope('partial');
  return genericScope('compatible');
}

function reidentifyComparison(comparison: IntegrationComparison): IntegrationComparison {
  const { id: _id, ...base } = comparison;
  return { id: stableId('intcmp', 'integration-comparison:v1', base), ...base };
}

function isContextLimited(pattern: UpstreamBehaviorPattern, claim: UpstreamSelfReportClaim, scope: IntegrationScopeAlignment): boolean {
  if (scope.relationship === 'same' || scope.relationship === 'compatible') {
    return pattern.scopeLevel === 'dyad' || pattern.scopeLevel === 'relationship_type' || claim.contextScope.relationshipIds.length > 0 || claim.contextScope.relationshipTypes.length > 0;
  }
  return false;
}

function alternatives(relation: IntegrationRelation, scope: IntegrationScopeAlignment, left: Projection, right: Projection): IntegrationAlternativeExplanation[] {
  const out: IntegrationAlternativeExplanation[] = [];
  if (relation === 'discrepancy' || relation === 'partial_agreement') {
    out.push({ type: 'method_variance', status: 'plausible', rationale: 'Different measurement channels can carry method-specific variance.' });
  }
  if (scope.relationship === 'unknown' || scope.relationship === 'disjoint' || scope.overall === 'partial') {
    out.push({ type: 'context_specificity', status: 'plausible', rationale: 'Relationship or context scope may differ across sources.' });
  }
  if (scope.temporal === 'partial_overlap' || scope.temporal === 'disjoint' || scope.temporal === 'unknown') {
    out.push({ type: 'temporal_mismatch', status: 'plausible', rationale: 'Sources may refer to different or insufficiently specified time periods.' });
  }
  if (!left.observable || !right.observable) {
    out.push({ type: 'observability_limited', status: 'plausible', rationale: 'At least one source is explicitly limited in observability.' });
  }
  if (left.tentative || right.tentative || left.mixed || right.mixed) {
    out.push({ type: 'self_report_ambiguity', status: 'unresolved', rationale: 'The source projection is tentative or mixed.' });
  }
  return out;
}

function uncertainty(relation: IntegrationRelation, scope: IntegrationScopeAlignment, left: Projection, right: Projection): IntegrationUncertainty {
  const reasons: IntegrationUncertainty['reasons'] = [];
  if (scope.overall === 'unknown') reasons.push('scope_unknown');
  if (scope.overall === 'partial') reasons.push('scope_partial');
  if (left.direction === 'unknown' || right.direction === 'unknown') reasons.push('source_direction_unknown');
  if (left.direction === 'mixed' || right.direction === 'mixed') reasons.push('source_mixed');
  if (!left.observable || !right.observable) reasons.push('communication_not_observable');
  if (left.tentative || right.tentative) reasons.push('self_report_tentative');
  if (left.mixed || right.mixed) reasons.push('self_report_ambivalent');
  let status: IntegrationUncertainty['status'] = 'resolved';
  if (relation === 'not_comparable') status = 'not_comparable';
  else if (relation === 'missing_evidence' || relation === 'insufficient_observability') status = 'insufficient';
  else if (reasons.length > 0 || relation === 'partial_agreement') status = 'mixed';
  return { status, reasons: [...new Set(reasons)].sort() };
}

function resolveRelation(left: Projection, right: Projection, scope: IntegrationScopeAlignment, contextLimited: boolean): { relation: IntegrationRelation; rationale: IntegrationComparison['rationaleCodes'] } {
  const rationale: IntegrationComparison['rationaleCodes'] = [];
  if (!left.observable || !right.observable) {
    rationale.push('COMMUNICATION_NOT_OBSERVABLE');
    return { relation: 'insufficient_observability', rationale };
  }
  if (scope.temporal === 'disjoint') rationale.push('TEMPORAL_SCOPE_DISJOINT');
  if (scope.relationship === 'disjoint') rationale.push('RELATIONSHIP_SCOPE_DISJOINT');
  if (scope.overall === 'disjoint') return { relation: 'not_comparable', rationale };
  if (scope.anchor === 'exact') rationale.push('EXACT_PATTERN_ANCHOR');
  if (scope.relationship === 'same' || scope.relationship === 'compatible') rationale.push('RELATIONSHIP_SCOPE_MATCH');
  if (scope.temporal === 'partial_overlap') rationale.push('TEMPORAL_SCOPE_PARTIAL');
  if (left.direction === 'unknown' || right.direction === 'unknown') {
    rationale.push('SOURCE_DIRECTION_UNKNOWN');
    return { relation: 'not_comparable', rationale };
  }
  if (left.direction === 'mixed' || right.direction === 'mixed') {
    rationale.push('SOURCE_MIXED');
    return { relation: 'partial_agreement', rationale };
  }
  if (left.direction === right.direction) {
    rationale.push('DIRECTIONS_AGREE');
    if (contextLimited) return { relation: 'context_specific_agreement', rationale };
    if (scope.overall === 'partial' || scope.overall === 'unknown') return { relation: 'partial_agreement', rationale };
    rationale.push('GENERAL_SCOPE_COMPATIBLE');
    return { relation: 'agreement', rationale };
  }
  rationale.push('DIRECTIONS_DISAGREE');
  return { relation: 'discrepancy', rationale };
}

function selfReportClaims(definition: IntegrationConstructDefinition, input: IntegrationInput): UpstreamSelfReportClaim[] {
  if (!definition.selfReport) return [];
  const tags = new Set(definition.selfReport.constructTags);
  const allowed = new Set(definition.selfReport.allowedClaimTypes);
  return input.selfReportResults
    .flatMap((result) => result.claims)
    .filter((claim) => claim.subjectId === input.subjectId && allowed.has(claim.claimType) && claim.constructTags.some((tag) => tags.has(tag)));
}

function makeComparison(
  runId: string,
  planHash: string,
  constructId: string,
  pair: IntegrationComparison['pair'],
  left: Projection,
  right: Projection,
  scope: IntegrationScopeAlignment,
  contextLimited: boolean,
): IntegrationComparison {
  const resolved = resolveRelation(left, right, scope, contextLimited);
  const base = {
    runId,
    constructId,
    pair,
    left: left.refs,
    right: right.refs,
    leftDirection: left.direction,
    rightDirection: right.direction,
    relation: resolved.relation,
    scope,
    rationaleCodes: resolved.rationale,
    alternativeExplanations: alternatives(resolved.relation, scope, left, right),
    uncertainty: uncertainty(resolved.relation, scope, left, right),
    schemaVersion: INTEGRATION_SCHEMA_VERSION,
    producer: INTEGRATION_PRODUCER,
    planHash,
  };
  return { id: stableId('intcmp', 'integration-comparison:v1', base), ...base };
}

function missingComparison(runId: string, planHash: string, definition: IntegrationConstructDefinition, pair: IntegrationComparison['pair'], leftMissing: boolean, rightMissing: boolean): IntegrationComparison {
  const rationale: IntegrationComparison['rationaleCodes'] = [];
  if (leftMissing) rationale.push('LEFT_SOURCE_MISSING');
  if (rightMissing) rationale.push('RIGHT_SOURCE_MISSING');
  const left: IntegrationEvidenceRef[] = [];
  const right: IntegrationEvidenceRef[] = [];
  const base = {
    runId,
    constructId: definition.id,
    pair,
    left,
    right,
    leftDirection: 'unknown' as const,
    rightDirection: 'unknown' as const,
    relation: 'missing_evidence' as const,
    scope: genericScope(),
    rationaleCodes: rationale,
    alternativeExplanations: [{ type: 'insufficient_evidence' as const, status: 'plausible' as const, rationale: 'A planned comparison channel lacks eligible evidence.' }],
    uncertainty: { status: 'insufficient' as const, reasons: ['source_direction_unknown' as const] },
    schemaVersion: INTEGRATION_SCHEMA_VERSION,
    producer: INTEGRATION_PRODUCER,
    planHash,
  };
  return { id: stableId('intcmp', 'integration-comparison:v1', base), ...base };
}

function buildCoverageContexts(input: IntegrationInput): IntegrationResult['coverageContexts'] {
  const patternIds = new Set(input.patternResults.flatMap((result) => result.patterns.map((pattern) => pattern.id)));
  const contexts: IntegrationResult['coverageContexts'] = [];
  for (const result of input.selfReportResults) {
    for (const claim of result.claims) {
      if (claim.claimType !== 'observability_context') continue;
      const targetPatternIds = claim.anchorRefs
        .filter((anchor) => anchor.channel === 'communication' && anchor.objectType === 'behavior_pattern' && patternIds.has(anchor.objectId))
        .map((anchor) => anchor.objectId);
      const targetCommunicationScopeIds = claim.anchorRefs
        .filter((anchor) => anchor.channel === 'communication' && anchor.objectType === 'other')
        .map((anchor) => anchor.objectId);
      if (targetPatternIds.length === 0 && targetCommunicationScopeIds.length === 0) continue;
      const base = {
        selfReportClaimId: claim.id,
        targetPatternIds: [...new Set(targetPatternIds)].sort(),
        targetCommunicationScopeIds: [...new Set(targetCommunicationScopeIds)].sort(),
        relation: 'coverage_contextualized_by' as const,
        producer: INTEGRATION_PRODUCER,
        schemaVersion: INTEGRATION_SCHEMA_VERSION,
      };
      contexts.push({ id: stableId('intcov', 'integration-coverage-context:v1', base), ...base });
    }
  }
  return contexts.sort((a, b) => a.id.localeCompare(b.id));
}

function buildEvidenceEdges(runId: string, comparisons: IntegrationComparison[], coverageContexts: IntegrationResult['coverageContexts']): IntegrationEvidenceEdge[] {
  const edges: IntegrationEvidenceEdge[] = [];
  const push = (edge: Omit<IntegrationEvidenceEdge, 'id' | 'producer'>) => edges.push({
    id: stableId('intedge', 'integration-evidence-edge:v1', edge),
    ...edge,
    producer: INTEGRATION_PRODUCER,
  });
  for (const comparison of comparisons) {
    for (const ref of [...comparison.left, ...comparison.right]) {
      if (ref.objectType === 'questionnaire_result') continue;
      push({
        runId,
        fromId: comparison.id,
        fromType: 'integration_comparison',
        relation: 'compares',
        toId: ref.objectId,
        toType: ref.objectType === 'behavior_pattern' ? 'behavior_pattern'
          : ref.objectType === 'questionnaire_scale_score' ? 'questionnaire_scale_score'
          : ref.objectType === 'questionnaire_reference_comparison' ? 'questionnaire_reference_comparison'
          : 'self_report_claim',
      });
    }
  }
  for (const context of coverageContexts) {
    for (const patternId of context.targetPatternIds) {
      push({ runId, fromId: context.id, fromType: 'integration_coverage_context', relation: 'contextualizes', toId: patternId, toType: 'behavior_pattern' });
    }
    push({ runId, fromId: context.id, fromType: 'integration_coverage_context', relation: 'contextualized_by', toId: context.selfReportClaimId, toType: 'self_report_claim' });
  }
  return edges.sort((a, b) => a.id.localeCompare(b.id));
}

function channelsForDefinition(definition: IntegrationConstructDefinition, comparisons: IntegrationComparison[], input: IntegrationInput): Set<'communication' | 'questionnaire' | 'self_report'> {
  const channels = new Set<'communication' | 'questionnaire' | 'self_report'>();
  if (definition.communicationPatternType && input.patternResults.some((result) => result.patterns.some((pattern) => pattern.patternType === definition.communicationPatternType))) channels.add('communication');
  if (definition.questionnaireBindings.some((binding) => input.questionnaireInputs.some((q) => q.result.instrumentVersionId === binding.instrumentVersionId && q.result.scaleScores.some((s) => s.scaleId === binding.scaleId)))) channels.add('questionnaire');
  if (selfReportClaims(definition, input).length > 0) channels.add('self_report');
  for (const cmp of comparisons) {
    if (cmp.constructId !== definition.id) continue;
    for (const ref of [...cmp.left, ...cmp.right]) channels.add(ref.channel);
  }
  return channels;
}

function constructSummary(definition: IntegrationConstructDefinition, comparisons: IntegrationComparison[], input: IntegrationInput): IntegrationConstructSummary {
  const relevant = comparisons.filter((cmp) => cmp.constructId === definition.id);
  const counts = relationCounts();
  for (const cmp of relevant) counts[cmp.relation] += 1;
  const channelsObserved = [...channelsForDefinition(definition, relevant, input)].sort();
  let overallStatus: IntegrationConstructSummary['overallStatus'] = 'no_evidence';
  if (channelsObserved.length === 1) overallStatus = 'single_channel_only';
  if (relevant.length > 0) {
    const convergent = counts.agreement + counts.context_specific_agreement;
    if (counts.discrepancy > 0 && convergent > 0) overallStatus = 'mixed';
    else if (counts.discrepancy > 0 && convergent === 0 && counts.partial_agreement === 0) overallStatus = 'discrepant';
    else if (convergent > 0 && counts.discrepancy === 0 && counts.not_comparable === 0 && counts.missing_evidence === 0 && counts.insufficient_observability === 0) overallStatus = 'convergent';
    else if (counts.partial_agreement > 0 && counts.discrepancy === 0) overallStatus = 'mixed';
    else if (counts.not_comparable + counts.missing_evidence + counts.insufficient_observability === relevant.length) overallStatus = 'not_comparable';
  }
  return { constructId: definition.id, comparisonIds: relevant.map((x) => x.id).sort(), relationCounts: counts, channelsObserved, overallStatus };
}

export function integrateEvidenceChannels(input: IntegrationInput, plan: IntegrationPlan): IntegrationResult {
  const planIssues = validatePlan(plan);
  const subjectIssues = validateInputSubjects(input);
  const preIssues = [...planIssues, ...subjectIssues];
  if (preIssues.some((x) => x.severity === 'error')) {
    const error = new Error(preIssues.map((x) => x.message).join(' '));
    (error as Error & { issues?: IntegrationIssue[] }).issues = preIssues;
    throw error;
  }
  const research = resolveResearchContext(plan);
  const audit = auditQuestionnaireUses(input, research.studyId, research.modelGenerationId, research.purpose);
  if (audit.issues.some((x) => x.severity === 'error')) {
    const error = new Error(audit.issues.map((x) => x.message).join(' '));
    (error as Error & { issues?: IntegrationIssue[] }).issues = audit.issues;
    throw error;
  }
  const planHash = computePlanHash(plan);
  const inputFingerprint = stableId('intfp', 'integration-input-fingerprint:v1', {
    subjectId: input.subjectId,
    patternRuns: input.patternResults.map((x) => x.run.id).sort(),
    patternIds: input.patternResults.flatMap((x) => x.patterns.map((p) => p.id)).sort(),
    questionnaireResultIds: input.questionnaireInputs.map((x) => x.result.id).sort(),
    questionnaireScaleIds: input.questionnaireInputs.flatMap((x) => x.result.scaleScores.map((s) => `${x.result.id}:${s.scaleId}`)).sort(),
    measurementUseIds: input.questionnaireInputs.flatMap((x) => x.measurementUses.map((u) => u.id)).sort(),
    selfReportResultIds: input.selfReportResults.map((x) => x.id).sort(),
    selfReportClaimIds: input.selfReportResults.flatMap((x) => x.claims.map((c) => c.id)).sort(),
    planHash,
    research,
  });
  const runBase = {
    subjectId: input.subjectId,
    inputFingerprint,
    planHash,
    producer: INTEGRATION_PRODUCER,
    schemaVersion: INTEGRATION_SCHEMA_VERSION,
    deterministic: true as const,
    researchPurpose: research.purpose,
    researchIndependence: audit.overall,
  };
  const run = { id: stableId('intrun', 'integration-run:v1', runBase), ...runBase };
  const comparisons: IntegrationComparison[] = [];
  const issues: IntegrationIssue[] = [...audit.issues];

  for (const definition of plan.definitions) {
    const claims = selfReportClaims(definition, input);
    if (definition.allowedPairs.includes('communication_self_report')) {
      const patterns = input.patternResults.flatMap((result) => result.patterns).filter((pattern) => pattern.patternType === definition.communicationPatternType);
      if (patterns.length === 0 || claims.length === 0) {
        comparisons.push(missingComparison(run.id, planHash, definition, 'communication_self_report', patterns.length === 0, claims.length === 0));
        issues.push(makeIntegrationIssue('MISSING_COMPARISON_SOURCE', 'info', 'Planned communication/self-report comparison lacks eligible evidence.', [definition.id]));
      } else {
        let anyPair = false;
        for (const pattern of patterns) {
          const anchoredClaims = claims.filter((claim) => claim.anchorRefs.some((anchor) => anchor.objectType === 'behavior_pattern' && anchor.objectId === pattern.id));
          const candidates = anchoredClaims.length > 0 ? anchoredClaims : claims;
          for (const claim of candidates) {
            const scope = scopeAlignment(pattern, claim);
            const left = patternProjection(pattern);
            const right = selfReportProjection(claim);
            const cmp = makeComparison(run.id, planHash, definition.id, 'communication_self_report', left, right, scope, isContextLimited(pattern, claim, scope));
            comparisons.push(cmp);
            anyPair = true;
            if (cmp.relation === 'not_comparable' && scope.overall === 'disjoint') issues.push(makeIntegrationIssue('SCOPE_DISJOINT', 'info', 'Communication and self-report scopes are disjoint.', [pattern.id, claim.id]));
            if (cmp.relation === 'insufficient_observability') issues.push(makeIntegrationIssue('COMMUNICATION_NOT_OBSERVABLE', 'info', 'Communication pattern is explicitly not observable in current inputs.', [pattern.id]));
          }
        }
        if (!anyPair) comparisons.push(missingComparison(run.id, planHash, definition, 'communication_self_report', false, true));
      }
    }

    if (definition.allowedPairs.includes('questionnaire_self_report')) {
      const questionnaireCandidates: Array<{ input: QuestionnaireIntegrationInput; binding: QuestionnaireScaleBinding }> = [];
      for (const binding of definition.questionnaireBindings) {
        for (const questionnaire of input.questionnaireInputs) {
          if (questionnaire.result.instrumentVersionId === binding.instrumentVersionId) questionnaireCandidates.push({ input: questionnaire, binding });
        }
      }
      if (questionnaireCandidates.length === 0 || claims.length === 0) {
        comparisons.push(missingComparison(run.id, planHash, definition, 'questionnaire_self_report', questionnaireCandidates.length === 0, claims.length === 0));
        issues.push(makeIntegrationIssue('MISSING_COMPARISON_SOURCE', 'info', 'Planned questionnaire/self-report comparison lacks eligible evidence.', [definition.id]));
      } else {
        for (const candidate of questionnaireCandidates) {
          const q = questionnaireProjection(candidate.input, candidate.binding);
          for (const code of q.issueCodes) {
            issues.push(makeIntegrationIssue(code, 'info', 'Questionnaire projection could not establish a directional comparison.', [candidate.input.result.id, candidate.binding.scaleId]));
          }
          for (const claim of claims) {
            const left = q.projection;
            const right = selfReportProjection(claim);
            const scope = questionnaireSelfScope(claim);
            let cmp = makeComparison(run.id, planHash, definition.id, 'questionnaire_self_report', left, right, scope, false);
            if (q.issueCodes.includes('QUESTIONNAIRE_REFERENCE_MISSING')) {
              cmp.rationaleCodes = [...new Set([...cmp.rationaleCodes, 'QUESTIONNAIRE_REFERENCE_MISSING' as const])].sort() as IntegrationComparison['rationaleCodes'];
              cmp.uncertainty = { status: 'not_comparable', reasons: [...new Set([...cmp.uncertainty.reasons, 'questionnaire_reference_missing' as const])].sort() as IntegrationUncertainty['reasons'] };
              cmp = reidentifyComparison(cmp);
            }
            if (q.issueCodes.includes('QUESTIONNAIRE_UNSCORABLE')) {
              cmp.rationaleCodes = [...new Set([...cmp.rationaleCodes, 'QUESTIONNAIRE_SCALE_UNSCORABLE' as const])].sort() as IntegrationComparison['rationaleCodes'];
              cmp.uncertainty = { status: 'not_comparable', reasons: [...new Set([...cmp.uncertainty.reasons, 'questionnaire_unscorable' as const])].sort() as IntegrationUncertainty['reasons'] };
              cmp = reidentifyComparison(cmp);
            }
            comparisons.push(cmp);
          }
        }
      }
    }
  }

  comparisons.sort((a, b) => a.constructId.localeCompare(b.constructId) || a.pair.localeCompare(b.pair) || a.id.localeCompare(b.id));
  const coverageContexts = buildCoverageContexts(input);
  const constructSummaries = plan.definitions.map((definition) => constructSummary(definition, comparisons, input)).sort((a, b) => a.constructId.localeCompare(b.constructId));
  const evidenceEdges = buildEvidenceEdges(run.id, comparisons, coverageContexts);
  const counts = relationCounts();
  for (const cmp of comparisons) counts[cmp.relation] += 1;
  const summary = {
    constructCount: constructSummaries.length,
    comparisonCount: comparisons.length,
    coverageContextCount: coverageContexts.length,
    relationCounts: counts,
    convergentConstructCount: constructSummaries.filter((x) => x.overallStatus === 'convergent').length,
    discrepantConstructCount: constructSummaries.filter((x) => x.overallStatus === 'discrepant').length,
    mixedConstructCount: constructSummaries.filter((x) => x.overallStatus === 'mixed').length,
    notComparableConstructCount: constructSummaries.filter((x) => x.overallStatus === 'not_comparable').length,
    issueCount: issues.length,
  };

  return {
    schemaVersion: INTEGRATION_SCHEMA_VERSION,
    producerVersion: INTEGRATION_PRODUCER.version,
    run,
    planHash,
    comparisons,
    constructSummaries,
    coverageContexts,
    questionnaireUseAudits: audit.audits,
    evidenceEdges,
    issues: issues.sort((a, b) => a.id.localeCompare(b.id)),
    summary,
  };
}
