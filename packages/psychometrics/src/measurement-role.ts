import { stableId } from './hash.js';
import { QUESTIONNAIRE_PRODUCER } from './scoring.js';
import type {
  QuestionnaireIssue,
  QuestionnaireMeasurementUse,
  QuestionnaireMeasurementUseRequest,
  QuestionnaireMeasurementUseResult,
  QuestionnaireResearchSplit,
} from './types.js';

function issue(
  code: QuestionnaireIssue['code'],
  message: string,
  relatedIds: string[] = [],
): QuestionnaireIssue {
  return { code, severity: 'error', message, relatedIds };
}

function allowedSplit(role: QuestionnaireMeasurementUseRequest['role'], split: QuestionnaireResearchSplit): boolean {
  if (role === 'independent_user_measurement') return split === 'none';
  if (role === 'calibration_training_target') return split === 'train' || split === 'tune';
  return split === 'validation' || split === 'test' || split === 'holdout';
}

export function assignQuestionnaireMeasurementUse(
  request: QuestionnaireMeasurementUseRequest,
  existingUses: QuestionnaireMeasurementUse[] = [],
): QuestionnaireMeasurementUseResult {
  const issues: QuestionnaireIssue[] = [];
  const studyId = request.studyId ?? null;
  const split = request.split ?? (request.role === 'independent_user_measurement' ? 'none' : 'holdout');
  const cohort = request.cohort ?? null;
  const modelExposure = request.modelExposure ? structuredClone(request.modelExposure) : [];

  if (request.role !== 'independent_user_measurement' && !studyId) {
    issues.push(issue('RESEARCH_ROLE_REQUIRES_STUDY', 'Research measurement roles require a studyId.', [request.questionnaireResultId]));
  }
  if (!allowedSplit(request.role, split)) {
    issues.push(issue('ROLE_SPLIT_MISMATCH', 'Measurement role and research split are incompatible.', [request.questionnaireResultId]));
  }

  if (request.role === 'held_out_validation_criterion') {
    for (const exposure of modelExposure) {
      const contaminatedInRequest = exposure.exposureType === 'training_target' || exposure.exposureType === 'tuning_target';
      const contaminatedExisting = existingUses.some(
        (use) =>
          use.questionnaireResultId === request.questionnaireResultId &&
          use.studyId === studyId &&
          use.modelExposure.some(
            (x) =>
              x.modelGenerationId === exposure.modelGenerationId &&
              (x.exposureType === 'training_target' || x.exposureType === 'tuning_target'),
          ),
      );
      const roleContamination = existingUses.some(
        (use) =>
          use.questionnaireResultId === request.questionnaireResultId &&
          use.studyId === studyId &&
          use.role === 'calibration_training_target' &&
          use.modelExposure.some((x) => x.modelGenerationId === exposure.modelGenerationId),
      );
      if (contaminatedInRequest || contaminatedExisting || roleContamination) {
        issues.push(
          issue(
            'HELD_OUT_CONTAMINATED',
            'A result exposed as training/tuning target cannot be independent held-out validation for the same model generation.',
            [request.questionnaireResultId, exposure.modelGenerationId],
          ),
        );
      }
    }
  }

  if (issues.length) return { use: null, issues };
  const payload = {
    questionnaireResultId: request.questionnaireResultId,
    role: request.role,
    studyId,
    split,
    cohort,
    modelExposure,
  };
  return {
    use: {
      id: stableId('quse', 'questionnaire-measurement-use:v1', payload),
      ...payload,
      producer: QUESTIONNAIRE_PRODUCER,
    },
    issues: [],
  };
}
