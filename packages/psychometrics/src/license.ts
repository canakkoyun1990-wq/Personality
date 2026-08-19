import type { LicenseUse, QuestionnaireInstrumentVersion } from './types.js';

export function isInstrumentUseAllowed(version: QuestionnaireInstrumentVersion, use: LicenseUse): boolean {
  return version.license.allowedUses.includes(use);
}
