import { INTEGRATION_PRODUCER } from './config.js';
import { stableId } from './hash.js';
import type {
  IntegrationInput,
  IntegrationIssue,
  IntegrationPlan,
  QuestionnaireDirectionRule,
  ResearchIndependenceStatus,
  QuestionnaireUseAudit,
} from './types.js';

function issue(code: IntegrationIssue['code'], severity: IntegrationIssue['severity'], message: string, relatedIds: string[] = []): IntegrationIssue {
  const base = { code, severity, message, relatedIds };
  return { id: stableId('intiss', 'integration-issue:v1', base), ...base };
}

function validateRule(rule: QuestionnaireDirectionRule): IntegrationIssue[] {
  const issues: IntegrationIssue[] = [];
  if (rule.kind === 'reference_z_band' && (!(rule.neutralBandAbsZ > 0) || !Number.isFinite(rule.neutralBandAbsZ))) {
    issues.push(issue('INVALID_QUESTIONNAIRE_DIRECTION_RULE', 'error', 'reference_z_band requires neutralBandAbsZ > 0.'));
  }
  if (!rule.referenceSetId || !rule.sourceRef) {
    issues.push(issue('INVALID_QUESTIONNAIRE_DIRECTION_RULE', 'error', 'Questionnaire direction rule requires referenceSetId and sourceRef.'));
  }
  return issues;
}

export function validatePlan(plan: IntegrationPlan): IntegrationIssue[] {
  const issues: IntegrationIssue[] = [];
  const seen = new Set<string>();
  for (const definition of plan.definitions) {
    if (!definition.id.trim() || !definition.label.trim() || !definition.sourceRef.trim()) {
      issues.push(issue('INVALID_CONSTRUCT_DEFINITION', 'error', 'Construct definition requires non-empty id, label and sourceRef.', [definition.id]));
    }
    if (seen.has(definition.id)) {
      issues.push(issue('DUPLICATE_CONSTRUCT_DEFINITION', 'error', `Duplicate construct definition: ${definition.id}`, [definition.id]));
    }
    seen.add(definition.id);
    const hasCommunication = definition.communicationPatternType !== null;
    const hasQuestionnaire = definition.questionnaireBindings.length > 0;
    if (hasCommunication && hasQuestionnaire) {
      issues.push(issue(
        'FORBIDDEN_COMMUNICATION_QUESTIONNAIRE_BRIDGE',
        'error',
        'V0.8 cannot define a construct that directly bridges communication patterns and questionnaire scales; psychometric communication mapping is reserved for V0.9.',
        [definition.id],
      ));
    }
    for (const pair of definition.allowedPairs) {
      if (pair === 'communication_self_report' && (!hasCommunication || !definition.selfReport)) {
        issues.push(issue('INVALID_CONSTRUCT_DEFINITION', 'error', 'communication_self_report requires a communication pattern and self-report mapping.', [definition.id]));
      }
      if (pair === 'questionnaire_self_report' && (!hasQuestionnaire || !definition.selfReport)) {
        issues.push(issue('INVALID_CONSTRUCT_DEFINITION', 'error', 'questionnaire_self_report requires questionnaire and self-report mappings.', [definition.id]));
      }
    }
    for (const binding of definition.questionnaireBindings) {
      if (!binding.instrumentVersionId || !binding.scaleId) {
        issues.push(issue('INVALID_CONSTRUCT_DEFINITION', 'error', 'Questionnaire binding requires instrumentVersionId and scaleId.', [definition.id]));
      }
      if (binding.interpretation) issues.push(...validateRule(binding.interpretation));
    }
  }

  const research = plan.researchContext;
  if (research?.purpose === 'held_out_validation' && (!research.studyId || !research.modelGenerationId)) {
    issues.push(issue('HELD_OUT_RESEARCH_CONTEXT_INCOMPLETE', 'error', 'Held-out validation requires studyId and modelGenerationId.'));
  }
  return issues;
}

export function validateInputSubjects(input: IntegrationInput): IntegrationIssue[] {
  const issues: IntegrationIssue[] = [];
  for (const result of input.questionnaireInputs) {
    if (result.result.subjectId !== input.subjectId) {
      issues.push(issue('SUBJECT_MISMATCH', 'error', 'Questionnaire result subject does not match integration subject.', [result.result.id]));
    }
  }
  for (const result of input.selfReportResults) {
    if (result.subjectId !== input.subjectId) {
      issues.push(issue('SUBJECT_MISMATCH', 'error', 'Self-report result subject does not match integration subject.', [result.id]));
    }
  }
  for (const result of input.patternResults) {
    for (const pattern of result.patterns) {
      if (pattern.focalSubjectId !== input.subjectId) {
        issues.push(issue('SUBJECT_MISMATCH', 'error', 'Behavior pattern focal subject does not match integration subject.', [pattern.id]));
      }
    }
  }
  return issues;
}

export function auditQuestionnaireUses(
  input: IntegrationInput,
  studyId: string | null,
  modelGenerationId: string | null,
  purpose: 'none' | 'exploratory' | 'held_out_validation',
): { audits: QuestionnaireUseAudit[]; issues: IntegrationIssue[]; overall: ResearchIndependenceStatus } {
  const issues: IntegrationIssue[] = [];
  const audits: QuestionnaireUseAudit[] = [];
  let overall: ResearchIndependenceStatus = purpose === 'held_out_validation' ? 'independent' : 'not_applicable';

  for (const questionnaire of input.questionnaireInputs) {
    let independence: ResearchIndependenceStatus = 'not_applicable';
    if (purpose === 'held_out_validation') {
      const heldOut = questionnaire.measurementUses.find((use) =>
        use.role === 'held_out_validation_criterion'
        && use.studyId === studyId
        && ['validation', 'test', 'holdout'].includes(use.split),
      );
      if (!heldOut) {
        independence = 'unresolved';
        overall = overall === 'contaminated' ? 'contaminated' : 'unresolved';
        issues.push(issue('HELD_OUT_USE_MISSING', 'error', 'Questionnaire result lacks a matching held-out validation use.', [questionnaire.result.id]));
      } else {
        const contaminated = questionnaire.measurementUses.some((use) =>
          use.modelExposure.some((exposure) =>
            exposure.modelGenerationId === modelGenerationId
            && ['training_target', 'tuning_target'].includes(exposure.exposureType),
          ),
        );
        if (contaminated) {
          independence = 'contaminated';
          overall = 'contaminated';
          issues.push(issue('HELD_OUT_CONTAMINATED', 'error', 'Questionnaire result was exposed to training/tuning for the model generation under held-out evaluation.', [questionnaire.result.id]));
        } else {
          independence = 'independent';
        }
      }
    }
    audits.push({
      questionnaireResultId: questionnaire.result.id,
      measurementUseIds: questionnaire.measurementUses.map((x) => x.id),
      roles: [...new Set(questionnaire.measurementUses.map((x) => x.role))].sort(),
      studyIds: [...new Set(questionnaire.measurementUses.map((x) => x.studyId))].sort((a, b) => String(a).localeCompare(String(b))),
      splits: [...new Set(questionnaire.measurementUses.map((x) => x.split))].sort(),
      modelGenerationId,
      independence,
    });
  }

  if (purpose === 'held_out_validation' && input.questionnaireInputs.length === 0) {
    overall = 'unresolved';
    issues.push(issue('HELD_OUT_USE_MISSING', 'error', 'Held-out validation requires at least one questionnaire criterion.'));
  }

  return { audits, issues, overall };
}

export { issue as makeIntegrationIssue, INTEGRATION_PRODUCER };
