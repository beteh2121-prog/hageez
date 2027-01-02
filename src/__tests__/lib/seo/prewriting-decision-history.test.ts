import { describe, expect, it } from 'vitest';
import { createPrewritingDecisionRecord } from '@/lib/seo/prewriting-decision';
import { assessResearchProjectForPrewriting } from '@/lib/seo/prewriting-workspace-adapter';
import {
  PREWRITING_ANALYZER_VERSION,
  PREWRITING_DECISION_SCHEMA_VERSION,
  buildPrewritingDecisionHistoryInsert,
} from '@/lib/seo/prewriting-decision-history';

describe('prewriting decision history serialization', () => {
  it('creates a bounded whole-catalog snapshot without client-owned audit fields', () => {
    const project = {
      id: '10000000-0000-0000-0000-000000000001',
      title: 'Orthodox study book',
      topic: 'Ethiopian Orthodox study book',
      primary_keyword: 'Orthodox study book',
      locale: 'en-US',
      content_type: 'book' as const,
      target_content_ref: 'book-record-123',
    };
    const sources = [{
      id: '20000000-0000-0000-0000-000000000001',
      url: 'https://example.org/evidence',
      title: 'Reference',
      publisher: 'Publisher',
      published_at: '2026-12-01',
      captured_at: '2026-12-31T10:00:00.000Z',
      verification_status: 'editor_verified' as const,
      evidence_excerpt: 'The source supports the stated bibliographic fact.',
    }];
    const assessment = assessResearchProjectForPrewriting({
      topic: project.topic,
      primaryKeyword: project.primary_keyword,
      locale: project.locale,
      contentType: project.content_type,
      evidenceReadiness: 'adequate',
    });
    const decision = createPrewritingDecisionRecord({
      id: 'local-draft',
      query: assessment.query,
      contentType: project.content_type,
      intent: assessment.intentAnalysis.primaryIntent,
      intentConfidence: assessment.intentAnalysis.confidence,
      contentTypeFit: assessment.contentTypeFit.fit,
      evidenceReadiness: 'adequate',
      selectedAction: assessment.recommendation,
      rationale: 'The editor reviewed the available source.',
      decidedBy: 'editor-id',
      decidedAt: '2026-12-31T10:00:00.000Z',
    });

    const payload = buildPrewritingDecisionHistoryInsert({
      project,
      sources,
      assessment,
      decision,
      submissionKey: '30000000-0000-0000-0000-000000000001',
    });

    expect(payload.project_snapshot).toEqual({
      title: project.title,
      topic: project.topic,
      primary_keyword: project.primary_keyword,
      locale: project.locale,
      content_type: 'book',
      target_content_ref: 'book-record-123',
    });
    expect(payload.record_schema_version).toBe(PREWRITING_DECISION_SCHEMA_VERSION);
    expect(payload.analyzer_version).toBe(PREWRITING_ANALYZER_VERSION);
    expect(payload.intent_analysis_snapshot.normalized_query).toBe('orthodox study book');
    const [source] = sources;
    const [evidenceSnapshot] = payload.evidence_snapshot;
    if (!source || !evidenceSnapshot) throw new Error('Expected the evidence snapshot to contain the supplied source.');
    expect(evidenceSnapshot).toMatchObject({
      source_id: source.id,
      url: source.url,
      published_at: source.published_at,
      verification_status: 'editor_verified',
      evidence_excerpt: 'The source supports the stated bibliographic fact.',
    });
    expect(payload).not.toHaveProperty('id');
    expect(payload).not.toHaveProperty('decided_by');
    expect(payload).not.toHaveProperty('decided_at');
  });

  it('preserves every supported HaGeez content type in the project snapshot', () => {
    const contentTypes = [
      'blog_article',
      'merchandise',
      'book',
      'ebook',
      'digital_download',
      'collection_category',
    ] as const;

    for (const contentType of contentTypes) {
      const assessment = assessResearchProjectForPrewriting({
        topic: 'A useful content topic',
        locale: 'en-US',
        contentType,
        evidenceReadiness: 'not_reviewed',
      });
      const decision = createPrewritingDecisionRecord({
        id: 'local-draft',
        query: assessment.query,
        contentType,
        intent: assessment.intentAnalysis.primaryIntent,
        intentConfidence: assessment.intentAnalysis.confidence,
        contentTypeFit: assessment.contentTypeFit.fit,
        evidenceReadiness: 'not_reviewed',
        selectedAction: assessment.recommendation,
        rationale: 'Reviewed for this content type.',
        decidedBy: 'editor-id',
        decidedAt: '2026-12-31T10:00:00.000Z',
      });
      const payload = buildPrewritingDecisionHistoryInsert({
        project: {
          id: '10000000-0000-0000-0000-000000000001',
          title: 'Project',
          topic: 'A useful content topic',
          primary_keyword: null,
          locale: 'en-US',
          content_type: contentType,
          target_content_ref: null,
        },
        sources: [],
        assessment,
        decision,
        submissionKey: '30000000-0000-0000-0000-000000000001',
      });
      expect(payload.project_snapshot.content_type).toBe(contentType);
    }
  });
});
