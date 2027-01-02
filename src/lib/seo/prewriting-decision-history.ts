import type { ResearchProjectPrewritingAssessment } from './prewriting-workspace-adapter';
import type { PrewritingDecisionRecord } from './prewriting-decision';

export const PREWRITING_DECISION_SCHEMA_VERSION = 1 as const;
export const PREWRITING_ANALYZER_VERSION = 'intent-rules-v1' as const;

export const PREWRITING_DECISION_HISTORY_COLUMNS = [
  'id',
  'project_id',
  'submission_key',
  'project_snapshot',
  'record_schema_version',
  'analyzer_version',
  'intent',
  'intent_confidence',
  'intent_analysis_snapshot',
  'content_type_fit',
  'content_type_fit_rationale',
  'evidence_readiness',
  'evidence_snapshot',
  'recommended_action',
  'selected_action',
  'rationale',
  'override_reason',
  'decided_by',
  'decided_at',
].join(',');

export interface DecisionHistoryProject {
  id: string;
  title: string;
  topic: string;
  primary_keyword: string | null;
  locale: string;
  content_type: PrewritingDecisionRecord['contentType'];
  target_content_ref: string | null;
}

export interface DecisionHistorySource {
  id: string;
  url: string;
  title: string | null;
  publisher: string | null;
  published_at: string | null;
  captured_at: string;
  verification_status: 'unverified' | 'editor_verified' | 'needs_review';
  evidence_excerpt: string | null;
}

export interface PrewritingDecisionHistoryInsert {
  project_id: string;
  submission_key: string;
  project_snapshot: {
    title: string;
    topic: string;
    primary_keyword: string | null;
    locale: string;
    content_type: DecisionHistoryProject['content_type'];
    target_content_ref: string | null;
  };
  record_schema_version: typeof PREWRITING_DECISION_SCHEMA_VERSION;
  analyzer_version: typeof PREWRITING_ANALYZER_VERSION;
  intent: PrewritingDecisionRecord['intent'];
  intent_confidence: PrewritingDecisionRecord['intentConfidence'];
  intent_analysis_snapshot: {
    query: string;
    normalized_query: string;
    signals: ResearchProjectPrewritingAssessment['intentAnalysis']['signals'];
    explanation: string;
    limitations: string[];
  };
  content_type_fit: PrewritingDecisionRecord['contentTypeFit'];
  content_type_fit_rationale: string;
  evidence_readiness: PrewritingDecisionRecord['evidenceReadiness'];
  evidence_snapshot: Array<{
    source_id: string;
    url: string;
    title: string | null;
    publisher: string | null;
    published_at: string | null;
    captured_at: string;
    verification_status: DecisionHistorySource['verification_status'];
    evidence_excerpt: string | null;
  }>;
  recommended_action: PrewritingDecisionRecord['recommendedAction'];
  selected_action: PrewritingDecisionRecord['selectedAction'];
  rationale: string;
  override_reason: string | null;
}

export interface PrewritingDecisionHistoryRow extends PrewritingDecisionHistoryInsert {
  id: string;
  decided_by: string;
  decided_at: string;
}

export function buildPrewritingDecisionHistoryInsert(input: {
  project: DecisionHistoryProject;
  sources: DecisionHistorySource[];
  assessment: ResearchProjectPrewritingAssessment;
  decision: PrewritingDecisionRecord;
  submissionKey: string;
}): PrewritingDecisionHistoryInsert {
  const { project, sources, assessment, decision, submissionKey } = input;

  return {
    project_id: project.id,
    submission_key: submissionKey,
    project_snapshot: {
      title: project.title,
      topic: project.topic,
      primary_keyword: project.primary_keyword ?? null,
      locale: project.locale,
      content_type: project.content_type,
      target_content_ref: project.target_content_ref ?? null,
    },
    record_schema_version: PREWRITING_DECISION_SCHEMA_VERSION,
    analyzer_version: PREWRITING_ANALYZER_VERSION,
    intent: decision.intent,
    intent_confidence: decision.intentConfidence,
    intent_analysis_snapshot: {
      query: assessment.intentAnalysis.query,
      normalized_query: assessment.intentAnalysis.normalizedQuery,
      signals: assessment.intentAnalysis.signals,
      explanation: assessment.intentAnalysis.explanation,
      limitations: assessment.intentAnalysis.limitations,
    },
    content_type_fit: decision.contentTypeFit,
    content_type_fit_rationale: assessment.contentTypeFit.rationale,
    evidence_readiness: decision.evidenceReadiness,
    evidence_snapshot: sources.map((source) => ({
      source_id: source.id,
      url: source.url,
      title: source.title,
      publisher: source.publisher,
      published_at: source.published_at ?? null,
      captured_at: source.captured_at,
      verification_status: source.verification_status,
      evidence_excerpt: source.evidence_excerpt ?? null,
    })),
    recommended_action: decision.recommendedAction,
    selected_action: decision.selectedAction,
    rationale: decision.rationale,
    override_reason: decision.overrideReason,
  };
}
