import { canonicalJson, sha256, stableId } from './hash.js';
import type {
  QuestionnaireAdministration,
  QuestionnaireCompletionStatus,
  QuestionnaireEvidenceEdge,
  QuestionnaireIssue,
  QuestionnaireItemScore,
  QuestionnaireReferenceComparison,
  QuestionnaireReferenceSet,
  QuestionnaireResponse,
  QuestionnaireResponseOption,
  QuestionnaireResult,
  QuestionnaireScaleDefinition,
  QuestionnaireScaleScore,
  QuestionnaireScorabilityStatus,
  RegisteredQuestionnaireInstrument,
  ResponseValue,
} from './types.js';

export const QUESTIONNAIRE_SCHEMA_VERSION = '0.6.0' as const;
export const QUESTIONNAIRE_PRODUCER = { name: 'psychometrics', version: '0.6.0' } as const;
export const SCORING_RULE_ENGINE_VERSION = '0.6.0';

function issue(
  code: QuestionnaireIssue['code'],
  severity: QuestionnaireIssue['severity'],
  message: string,
  relatedIds: string[] = [],
): QuestionnaireIssue {
  return { code, severity, message, relatedIds };
}

function responseKey(value: ResponseValue): string {
  return JSON.stringify(value);
}

function findOption(options: QuestionnaireResponseOption[], value: ResponseValue): QuestionnaireResponseOption | undefined {
  const key = responseKey(value);
  return options.find((option) => responseKey(option.value) === key);
}

function responseScaleForItem(registered: RegisteredQuestionnaireInstrument, itemId: string) {
  const item = registered.version.items.find((candidate) => candidate.id === itemId);
  if (!item) return null;
  return registered.version.responseScales.find((candidate) => candidate.id === item.responseScaleId) ?? null;
}

function scoreOneScale(
  registered: RegisteredQuestionnaireInstrument,
  scale: QuestionnaireScaleDefinition,
  responseMap: Map<string, QuestionnaireResponse>,
  itemScores: QuestionnaireItemScore[],
): QuestionnaireScaleScore {
  const localScores: QuestionnaireItemScore[] = [];
  const missingItemIds: string[] = [];

  for (const rule of scale.itemRules) {
    const response = responseMap.get(rule.itemId);
    if (!response) {
      missingItemIds.push(rule.itemId);
      continue;
    }
    const responseScale = responseScaleForItem(registered, rule.itemId);
    if (!responseScale) {
      missingItemIds.push(rule.itemId);
      continue;
    }
    const option = findOption(responseScale.options, response.value);
    if (!option) {
      missingItemIds.push(rule.itemId);
      continue;
    }
    const optionScores = responseScale.options.map((x) => x.score);
    const min = Math.min(...optionScores);
    const max = Math.max(...optionScores);
    const scoredValue = rule.transform === 'reverse' ? min + max - option.score : option.score;
    const weight = rule.weight ?? 1;
    const base = {
      responseId: response.id,
      itemId: rule.itemId,
      scaleId: scale.id,
      rawValue: response.value,
      baseScore: option.score,
      scoredValue,
      transform: rule.transform,
      weight,
    };
    const itemScore: QuestionnaireItemScore = {
      id: stableId('qis', 'questionnaire-item-score:v1', base),
      ...base,
    };
    localScores.push(itemScore);
    itemScores.push(itemScore);
  }

  const scorable =
    scale.missing.strategy === 'require_complete'
      ? missingItemIds.length === 0
      : localScores.length >= scale.missing.minimumAnswered;

  let score: number | null = null;
  if (scorable) {
    const numerator = localScores.reduce((sum, x) => sum + x.scoredValue * x.weight, 0);
    if (scale.aggregation === 'sum') score = numerator;
    else {
      const denominator = localScores.reduce((sum, x) => sum + x.weight, 0);
      score = denominator > 0 ? numerator / denominator : null;
    }
  }

  return {
    scaleId: scale.id,
    label: scale.label,
    kind: scale.kind,
    parentScaleId: scale.parentScaleId,
    status: score === null ? 'insufficient_responses' : 'scored',
    score,
    answeredItemCount: localScores.length,
    requiredItemCount: scale.itemRules.length,
    missingItemIds,
    itemScoreIds: localScores.map((x) => x.id),
    aggregation: scale.aggregation,
    scoringRuleVersion: SCORING_RULE_ENGINE_VERSION,
  };
}

function referenceComparisons(
  registered: RegisteredQuestionnaireInstrument,
  scores: QuestionnaireScaleScore[],
  referenceSets: QuestionnaireReferenceSet[],
  issues: QuestionnaireIssue[],
): QuestionnaireReferenceComparison[] {
  const out: QuestionnaireReferenceComparison[] = [];
  for (const ref of referenceSets) {
    const compatible =
      ref.instrumentVersionId === registered.version.id && ref.definitionHash === registered.definitionHash;
    if (!compatible) {
      issues.push(issue('REFERENCE_SET_INCOMPATIBLE', 'warning', 'Reference set does not match instrument definition.', [ref.id]));
      for (const score of scores) {
        out.push({
          referenceSetId: ref.id,
          scaleId: score.scaleId,
          zScore: null,
          percentile: null,
          status: 'incompatible_reference',
        });
      }
      continue;
    }
    for (const score of scores) {
      const stat = ref.statistics.find((x) => x.scaleId === score.scaleId);
      if (!stat || score.score === null) {
        out.push({
          referenceSetId: ref.id,
          scaleId: score.scaleId,
          zScore: null,
          percentile: null,
          status: 'reference_statistic_missing',
        });
        if (!stat) {
          issues.push(issue('REFERENCE_STATISTIC_MISSING', 'warning', 'Reference statistic missing for scale.', [ref.id, score.scaleId]));
        }
        continue;
      }
      const zScore =
        stat.mean !== undefined && stat.standardDeviation !== undefined && stat.standardDeviation > 0
          ? (score.score - stat.mean) / stat.standardDeviation
          : null;
      let percentile: number | null = null;
      if (stat.percentiles?.length) {
        const sorted = [...stat.percentiles].sort((a, b) => a.score - b.score);
        const match = [...sorted].reverse().find((x) => score.score !== null && score.score >= x.score);
        percentile = match?.percentile ?? sorted[0]?.percentile ?? null;
      }
      out.push({
        referenceSetId: ref.id,
        scaleId: score.scaleId,
        zScore,
        percentile,
        status: zScore !== null || percentile !== null ? 'computed' : 'reference_statistic_missing',
      });
    }
  }
  return out;
}

function qualityStatus(administration: QuestionnaireAdministration) {
  if (administration.qualityAssessments.some((x) => x.status === 'flagged')) return 'flagged' as const;
  if (
    administration.qualityAssessments.length > 0 &&
    administration.qualityAssessments.every((x) => x.status === 'passed')
  ) {
    return 'passed_declared_checks' as const;
  }
  return 'not_assessed' as const;
}

function buildEvidenceEdges(
  administration: QuestionnaireAdministration,
  resultId: string,
  itemScores: QuestionnaireItemScore[],
  scaleScores: QuestionnaireScaleScore[],
  comparisons: QuestionnaireReferenceComparison[],
): QuestionnaireEvidenceEdge[] {
  const edges: QuestionnaireEvidenceEdge[] = [];
  const push = (edge: Omit<QuestionnaireEvidenceEdge, 'id' | 'producer'>) => {
    edges.push({
      id: stableId('qedge', 'questionnaire-evidence-edge:v1', edge),
      ...edge,
      producer: QUESTIONNAIRE_PRODUCER,
    });
  };
  push({
    fromId: resultId,
    fromType: 'questionnaire_result',
    relation: 'derived_from',
    toId: administration.id,
    toType: 'administration',
  });
  for (const itemScore of itemScores) {
    push({
      fromId: itemScore.id,
      fromType: 'item_score',
      relation: 'scored_from',
      toId: itemScore.responseId,
      toType: 'response',
    });
  }
  for (const scaleScore of scaleScores) {
    for (const itemScoreId of scaleScore.itemScoreIds) {
      push({
        fromId: `${resultId}:${scaleScore.scaleId}`,
        fromType: 'scale_score',
        relation: 'scored_from',
        toId: itemScoreId,
        toType: 'item_score',
      });
    }
  }
  for (const comparison of comparisons) {
    push({
      fromId: `${resultId}:${comparison.referenceSetId}:${comparison.scaleId}`,
      fromType: 'reference_comparison',
      relation: 'compared_with',
      toId: comparison.referenceSetId,
      toType: 'reference_set',
    });
  }
  return edges;
}

export function scoreQuestionnaire(
  registered: RegisteredQuestionnaireInstrument,
  administration: QuestionnaireAdministration,
  referenceSets: QuestionnaireReferenceSet[] = [],
): QuestionnaireResult {
  const issues: QuestionnaireIssue[] = [];
  if (administration.status !== 'submitted') {
    issues.push(issue('ADMINISTRATION_NOT_SUBMITTED', 'error', 'Only submitted administrations can produce a canonical result.', [administration.id]));
  }
  if (administration.instrumentId !== registered.instrument.id) {
    issues.push(issue('INSTRUMENT_ID_MISMATCH', 'error', 'Administration instrument id mismatch.', [administration.id]));
  }
  if (administration.instrumentVersionId !== registered.version.id) {
    issues.push(issue('INSTRUMENT_VERSION_MISMATCH', 'error', 'Administration instrument version mismatch.', [administration.id]));
  }
  if (administration.definitionHash !== registered.definitionHash) {
    issues.push(issue('DEFINITION_HASH_MISMATCH', 'error', 'Administration definition hash mismatch.', [administration.id]));
  }

  const responseMap = new Map<string, QuestionnaireResponse>();
  const knownItemIds = new Set(registered.version.items.map((x) => x.id));
  const unexpectedResponseItemIds: string[] = [];
  for (const response of administration.responses) {
    if (responseMap.has(response.itemId)) {
      issues.push(issue('DUPLICATE_RESPONSE', 'error', 'Duplicate response for item.', [response.itemId]));
      continue;
    }
    if (!knownItemIds.has(response.itemId)) {
      unexpectedResponseItemIds.push(response.itemId);
      issues.push(issue('UNKNOWN_ITEM_RESPONSE', 'warning', 'Response references unknown item.', [response.itemId]));
      continue;
    }
    const responseScale = responseScaleForItem(registered, response.itemId);
    if (!responseScale || !findOption(responseScale.options, response.value)) {
      issues.push(issue('RESPONSE_VALUE_NOT_ALLOWED', 'error', 'Response value is not allowed for item.', [response.itemId]));
      continue;
    }
    responseMap.set(response.itemId, response);
  }

  const requiredItems = registered.version.items.filter((x) => x.required);
  const missingRequiredItemIds = requiredItems.filter((x) => !responseMap.has(x.id)).map((x) => x.id);
  if (missingRequiredItemIds.length) {
    issues.push(issue('MISSING_REQUIRED_ITEMS', 'warning', 'Required questionnaire items are missing.', missingRequiredItemIds));
  }

  const completion: QuestionnaireCompletionStatus =
    responseMap.size === 0 ? 'empty' : missingRequiredItemIds.length === 0 ? 'complete' : 'partial';
  const itemScores: QuestionnaireItemScore[] = [];
  const scaleScores = registered.version.scales.map((scale) => scoreOneScale(registered, scale, responseMap, itemScores));
  for (const scaleScore of scaleScores) {
    if (scaleScore.status === 'insufficient_responses') {
      issues.push(issue('SCALE_INSUFFICIENT_RESPONSES', 'warning', 'Scale has insufficient responses.', [scaleScore.scaleId]));
    }
  }
  const scoredCount = scaleScores.filter((x) => x.status === 'scored').length;
  const scorability: QuestionnaireScorabilityStatus =
    scoredCount === 0 ? 'unscorable' : scoredCount === scaleScores.length ? 'scorable' : 'partially_scorable';
  const fatal = issues.some((x) => x.severity === 'error');
  const protocolStatus = {
    completion,
    scorability: fatal ? ('unscorable' as const) : scorability,
    responseQuality: qualityStatus(administration),
    reasons: issues.map((x) => x.code),
  };
  const missingness = {
    requiredItemCount: requiredItems.length,
    answeredRequiredItemCount: requiredItems.length - missingRequiredItemIds.length,
    missingRequiredItemIds,
    unexpectedResponseItemIds,
  };

  const normalizedResponses = [...responseMap.values()]
    .map((x) => ({ id: x.id, itemId: x.itemId, value: x.value }))
    .sort((a, b) => a.itemId.localeCompare(b.itemId));
  const responseFingerprint = sha256(canonicalJson(normalizedResponses));
  const runId = stableId('qrun', 'questionnaire-scoring-run:v1', {
    administrationId: administration.id,
    definitionHash: registered.definitionHash,
    responseFingerprint,
    scoringRuleVersion: SCORING_RULE_ENGINE_VERSION,
  });
  const run = {
    id: runId,
    administrationId: administration.id,
    instrumentVersionId: registered.version.id,
    definitionHash: registered.definitionHash,
    responseFingerprint,
    producer: QUESTIONNAIRE_PRODUCER,
    scoringRuleVersion: SCORING_RULE_ENGINE_VERSION,
    nondeterminism: 'deterministic' as const,
  };
  const resultId = stableId('qres', 'questionnaire-result:v1', {
    runId,
    subjectId: administration.subjectId,
    scaleScores,
  });
  const comparisons = fatal ? [] : referenceComparisons(registered, scaleScores, referenceSets, issues);
  const evidenceEdges = buildEvidenceEdges(administration, resultId, itemScores, scaleScores, comparisons);

  return {
    id: resultId,
    sourceChannel: 'questionnaire',
    scoreKind: 'instrument_score',
    subjectId: administration.subjectId,
    administrationId: administration.id,
    instrumentId: registered.instrument.id,
    instrumentVersionId: registered.version.id,
    definitionHash: registered.definitionHash,
    run,
    protocolStatus,
    missingness,
    itemScores,
    scaleScores,
    referenceComparisons: comparisons,
    evidenceEdges,
    issues,
    producer: QUESTIONNAIRE_PRODUCER,
  };
}
