import type { SearchIntent, IntentConfidence } from './intent';
import type { ContentTypeFit, PlanningContentType } from './keyword-planning';

/**
 * Editor-facing decision for whether a researched topic is ready to enter
 * Phase 3. Recommendations are deterministic guidance, never an automatic
 * approval or a substitute for the editor's decision.
 */
export type PrewritingAction =
  | 'proceed'
  | 'revise_target'
  | 'gather_more_evidence'
  | 'stop';

export type PrewritingRecommendation = Exclude<PrewritingAction, 'stop'>;

/**
 * Evidence readiness is an explicit assessment supplied by the caller/editor.
 * This module does not infer evidence quality from counts or fabricate proof.
 */
export type EvidenceReadiness =
  | 'not_reviewed'
  | 'insufficient'
  | 'conflicting'
  | 'adequate';

export interface PrewritingRecommendationInput {
  intent: SearchIntent;
  intentConfidence: IntentConfidence;
  contentTypeFit: ContentTypeFit;
  evidenceReadiness: EvidenceReadiness;
}

export interface PrewritingDecisionRecord extends PrewritingRecommendationInput {
  id: string;
  query: string;
  contentType: PlanningContentType;
  recommendedAction: PrewritingRecommendation;
  selectedAction: PrewritingAction;
  /** Editor's explanation for the selected action. */
  rationale: string;
  /** Required when the editor chooses an action other than the recommendation. */
  overrideReason: string | null;
  decidedBy: string;
  decidedAt: string;
  isOverride: boolean;
}

export interface CreatePrewritingDecisionInput extends PrewritingRecommendationInput {
  id: string;
  query: string;
  contentType: PlanningContentType;
  selectedAction: PrewritingAction;
  rationale: string;
  overrideReason?: string | null;
  decidedBy: string;
  decidedAt: string;
}

const ACTIONS: readonly PrewritingAction[] = [
  'proceed',
  'revise_target',
  'gather_more_evidence',
  'stop',
];

const SEARCH_INTENTS: readonly SearchIntent[] = [
  'informational',
  'navigational',
  'commercial-investigation',
  'transactional',
  'mixed',
  'unclear',
];

const INTENT_CONFIDENCE_LEVELS: readonly IntentConfidence[] = [
  'high',
  'moderate',
  'low',
  'none',
];

const CONTENT_TYPE_FITS: readonly ContentTypeFit[] = [
  'aligned',
  'conditional',
  'misaligned',
  'unclear',
];

const EVIDENCE_READINESS_STATES: readonly EvidenceReadiness[] = [
  'not_reviewed',
  'insufficient',
  'conflicting',
  'adequate',
];

const CONTENT_TYPES: readonly PlanningContentType[] = [
  'blog_article',
  'merchandise',
  'book',
  'ebook',
  'digital_download',
  'collection_category',
];

/**
 * Suggests the next step from existing intent/content-fit assessments and an
 * explicit evidence-readiness judgement. "Stop" is intentionally never
 * automated: it remains an editor-selected decision.
 */
export function recommendPrewritingAction(
  input: PrewritingRecommendationInput,
): PrewritingRecommendation {
  if (
    input.intent === 'unclear'
    || input.intent === 'mixed'
    || input.intentConfidence === 'low'
    || input.intentConfidence === 'none'
    || input.contentTypeFit === 'conditional'
    || input.contentTypeFit === 'unclear'
    || input.evidenceReadiness !== 'adequate'
  ) {
    return 'gather_more_evidence';
  }

  if (input.contentTypeFit === 'misaligned') return 'revise_target';

  return 'proceed';
}

/** Creates a transparent record without persisting it or changing any content. */
export function createPrewritingDecisionRecord(
  input: CreatePrewritingDecisionInput,
): PrewritingDecisionRecord {
  const recommendedAction = recommendPrewritingAction(input);
  const isOverride = input.selectedAction !== recommendedAction;

  return {
    id: input.id,
    query: input.query.trim(),
    contentType: input.contentType,
    intent: input.intent,
    intentConfidence: input.intentConfidence,
    contentTypeFit: input.contentTypeFit,
    evidenceReadiness: input.evidenceReadiness,
    recommendedAction,
    selectedAction: input.selectedAction,
    rationale: input.rationale.trim(),
    overrideReason: isOverride ? input.overrideReason?.trim() || null : null,
    decidedBy: input.decidedBy.trim(),
    decidedAt: input.decidedAt,
    isOverride,
  };
}

function isValidTimestamp(value: unknown): boolean {
  if (typeof value !== 'string'
    || !/^\d{4}-\d{2}-\d{2}T/.test(value)
    || !Number.isFinite(Date.parse(value))) {
    return false;
  }
  const datePart = value.slice(0, 10);
  const parsedDate = new Date(`${datePart}T00:00:00.000Z`);
  return Number.isFinite(parsedDate.getTime())
    && parsedDate.toISOString().slice(0, 10) === datePart;
}

/** Returns validation messages; it never silently repairs an invalid record. */
export function validatePrewritingDecisionRecord(
  record: PrewritingDecisionRecord,
): string[] {
  const errors: string[] = [];

  if (!record || typeof record !== 'object') {
    return ['Decision record must be an object.'];
  }

  if (!SEARCH_INTENTS.includes(record.intent)) {
    errors.push('Search intent is not supported.');
  }
  if (!INTENT_CONFIDENCE_LEVELS.includes(record.intentConfidence)) {
    errors.push('Intent confidence is not supported.');
  }
  if (!CONTENT_TYPE_FITS.includes(record.contentTypeFit)) {
    errors.push('Content-type fit is not supported.');
  }
  if (!EVIDENCE_READINESS_STATES.includes(record.evidenceReadiness)) {
    errors.push('Evidence readiness is not supported.');
  }

  if (typeof record.id !== 'string' || !record.id.trim() || record.id.length > 128) {
    errors.push('Decision ID must contain 1–128 characters.');
  }
  if (typeof record.query !== 'string' || !record.query.trim() || record.query.length > 500) {
    errors.push('Query must contain 1–500 characters.');
  }
  if (!CONTENT_TYPES.includes(record.contentType)) {
    errors.push('Content type is not supported by the HaGeez planning contract.');
  }
  if (!ACTIONS.includes(record.selectedAction)) {
    errors.push('Selected action is not supported.');
  }
  if (
    record.recommendedAction !== 'proceed'
    && record.recommendedAction !== 'revise_target'
    && record.recommendedAction !== 'gather_more_evidence'
  ) {
    errors.push('Recommended action is not supported.');
  }
  if (typeof record.rationale !== 'string' || !record.rationale.trim() || record.rationale.length > 2000) {
    errors.push('Decision rationale must contain 1–2000 characters.');
  }
  if (typeof record.decidedBy !== 'string' || !record.decidedBy.trim() || record.decidedBy.length > 128) {
    errors.push('Decision actor must contain 1–128 characters.');
  }
  if (!isValidTimestamp(record.decidedAt)) {
    errors.push('Decision timestamp must be a valid ISO timestamp with a real calendar date.');
  }

  const expectedOverride = record.selectedAction !== record.recommendedAction;
  if (record.isOverride !== expectedOverride) {
    errors.push('Override flag must match the selected and recommended actions.');
  }
  if (expectedOverride && (typeof record.overrideReason !== 'string'
    || !record.overrideReason.trim()
    || record.overrideReason.length > 2000)) {
    errors.push('An editor override must include a 1–2000 character reason.');
  }
  if (!expectedOverride && record.overrideReason !== null) {
    errors.push('Override reason must be null when the editor follows the recommendation.');
  }

  return errors;
}
