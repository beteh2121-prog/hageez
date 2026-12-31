import { analyzeSearchIntent, type SearchIntentAnalysis } from './intent';
import {
  assessContentTypeFit,
  type ContentTypeFitAssessment,
  type PlanningContentType,
} from './keyword-planning';
import {
  recommendPrewritingAction,
  type EvidenceReadiness,
  type PrewritingRecommendation,
} from './prewriting-decision';

/**
 * Minimal read model from the existing Phase 1A research project.
 * The editor-entered brief confidence is intentionally not accepted here:
 * Phase 2 confidence describes the intent analyzer, not the editor's assessment.
 */
export interface ResearchProjectPrewritingContext {
  topic: string;
  primaryKeyword?: string | null;
  locale: string;
  contentType: PlanningContentType;
  /** Explicit editor assessment; never inferred from source count. */
  evidenceReadiness: EvidenceReadiness;
}

export interface ResearchProjectPrewritingAssessment {
  query: string;
  intentAnalysis: SearchIntentAnalysis;
  contentTypeFit: ContentTypeFitAssessment;
  evidenceReadiness: EvidenceReadiness;
  recommendation: PrewritingRecommendation;
}

/**
 * Adapts the existing research-project fields to the provider-neutral Phase 2
 * domain. A non-empty primary keyword takes precedence; otherwise the project
 * topic is used. No brief fields are mutated and no persistence is performed.
 */
export function assessResearchProjectForPrewriting(
  context: ResearchProjectPrewritingContext,
): ResearchProjectPrewritingAssessment {
  const primaryKeyword = typeof context.primaryKeyword === 'string'
    ? context.primaryKeyword.trim()
    : '';
  const topic = typeof context.topic === 'string' ? context.topic.trim() : '';
  const query = primaryKeyword || topic;

  const intentAnalysis = analyzeSearchIntent({
    query,
    locale: context.locale,
  });
  const contentTypeFit = assessContentTypeFit(
    intentAnalysis.primaryIntent,
    context.contentType,
  );
  const recommendation = recommendPrewritingAction({
    intent: intentAnalysis.primaryIntent,
    intentConfidence: intentAnalysis.confidence,
    contentTypeFit: contentTypeFit.fit,
    evidenceReadiness: context.evidenceReadiness,
  });

  return {
    query,
    intentAnalysis,
    contentTypeFit,
    evidenceReadiness: context.evidenceReadiness,
    recommendation,
  };
}
