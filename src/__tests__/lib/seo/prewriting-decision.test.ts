import { describe, expect, it } from 'vitest';
import {
  createPrewritingDecisionRecord,
  recommendPrewritingAction,
  validatePrewritingDecisionRecord,
  type CreatePrewritingDecisionInput,
} from '@/lib/seo/prewriting-decision';

const alignedInput = {
  intent: 'commercial-investigation' as const,
  intentConfidence: 'high' as const,
  contentTypeFit: 'aligned' as const,
  evidenceReadiness: 'adequate' as const,
};

function makeDecision(
  overrides: Partial<CreatePrewritingDecisionInput> = {},
) {
  return createPrewritingDecisionRecord({
    ...alignedInput,
    id: 'decision-1',
    query: 'best Ethiopian Orthodox study book',
    contentType: 'book',
    selectedAction: 'proceed',
    rationale: 'The reviewed evidence and content type support this target.',
    decidedBy: 'editor-1',
    decidedAt: '2026-12-30T10:00:00.000Z',
    ...overrides,
  });
}

describe('recommendPrewritingAction', () => {
  it('recommends proceeding only when intent, fit and evidence are ready', () => {
    expect(recommendPrewritingAction(alignedInput)).toBe('proceed');
  });

  it('requests more evidence when intent is unclear or mixed', () => {
    expect(recommendPrewritingAction({
      ...alignedInput,
      intent: 'unclear',
      intentConfidence: 'none',
    })).toBe('gather_more_evidence');
    expect(recommendPrewritingAction({
      ...alignedInput,
      intent: 'mixed',
      intentConfidence: 'moderate',
    })).toBe('gather_more_evidence');
  });

  it('does not recommend changing the target before weak intent is resolved', () => {
    expect(recommendPrewritingAction({
      ...alignedInput,
      intent: 'unclear',
      intentConfidence: 'none',
      contentTypeFit: 'misaligned',
    })).toBe('gather_more_evidence');
  });

  it('recommends revising a clearly mismatched content type', () => {
    expect(recommendPrewritingAction({
      ...alignedInput,
      intent: 'informational',
      contentTypeFit: 'misaligned',
    })).toBe('revise_target');
  });

  it('requests evidence for conditional fit and non-adequate evidence states', () => {
    expect(recommendPrewritingAction({
      ...alignedInput,
      contentTypeFit: 'conditional',
    })).toBe('gather_more_evidence');
    for (const evidenceReadiness of ['not_reviewed', 'insufficient', 'conflicting'] as const) {
      expect(recommendPrewritingAction({ ...alignedInput, evidenceReadiness }))
        .toBe('gather_more_evidence');
    }
  });

  it('never automatically recommends stop', () => {
    const inputs = [
      alignedInput,
      { ...alignedInput, intent: 'unclear' as const, intentConfidence: 'none' as const },
      { ...alignedInput, contentTypeFit: 'misaligned' as const },
      { ...alignedInput, evidenceReadiness: 'conflicting' as const },
    ];
    for (const input of inputs) {
      expect(recommendPrewritingAction(input)).not.toBe('stop');
    }
  });
});

describe('prewriting decision records', () => {
  it('records the recommendation and editor decision without an override', () => {
    const record = makeDecision();

    expect(record.recommendedAction).toBe('proceed');
    expect(record.selectedAction).toBe('proceed');
    expect(record.isOverride).toBe(false);
    expect(record.overrideReason).toBeNull();
    expect(validatePrewritingDecisionRecord(record)).toEqual([]);
  });

  it('preserves an editor override and requires its reason', () => {
    const record = makeDecision({
      selectedAction: 'stop',
      rationale: 'The editor does not want to pursue this topic.',
      overrideReason: 'The topic is outside the current editorial priority.',
    });

    expect(record.recommendedAction).toBe('proceed');
    expect(record.selectedAction).toBe('stop');
    expect(record.isOverride).toBe(true);
    expect(validatePrewritingDecisionRecord(record)).toEqual([]);
    expect(validatePrewritingDecisionRecord({
      ...record,
      overrideReason: null,
    })).toContain('An editor override must include a 1–2000 character reason.');
  });

  it.each(['proceed', 'revise_target', 'gather_more_evidence', 'stop'] as const)(
    'accepts editor-selected action %s with explicit rationale and override reason when required',
    (selectedAction) => {
      const isOverride = selectedAction !== 'proceed';
      const record = makeDecision({
        selectedAction,
        rationale: 'The editor reviewed the evidence and selected this action.',
        overrideReason: isOverride ? 'The editor has a documented reason to differ from the recommendation.' : null,
      });

      expect(record.selectedAction).toBe(selectedAction);
      expect(record.isOverride).toBe(isOverride);
      expect(validatePrewritingDecisionRecord(record)).toEqual([]);
    },
  );

  it('normalizes surrounding whitespace but does not invent rationale', () => {
    const record = makeDecision({
      query: '  best Ethiopian Orthodox study book  ',
      rationale: '  Proceed after review.  ',
    });

    expect(record.query).toBe('best Ethiopian Orthodox study book');
    expect(record.rationale).toBe('Proceed after review.');
    expect(validatePrewritingDecisionRecord(record)).toEqual([]);
  });

  it('rejects missing identity, rationale and malformed calendar timestamps', () => {
    const record = makeDecision();
    const errors = validatePrewritingDecisionRecord({
      ...record,
      id: ' ',
      query: '',
      rationale: ' ',
      decidedBy: '',
      decidedAt: '2026-02-30T10:00:00.000Z',
    });

    expect(errors).toContain('Decision ID must contain 1–128 characters.');
    expect(errors).toContain('Query must contain 1–500 characters.');
    expect(errors).toContain('Decision rationale must contain 1–2000 characters.');
    expect(errors).toContain('Decision actor must contain 1–128 characters.');
    expect(errors).toContain('Decision timestamp must be a valid ISO timestamp with a real calendar date.');
  });


  it('rejects unsupported intent, confidence, fit and evidence states', () => {
    const record = makeDecision();
    const invalid = {
      ...record,
      intent: 'unexpected-intent',
      intentConfidence: 'certain',
      contentTypeFit: 'perfect',
      evidenceReadiness: 'verified',
    };

    const errors = validatePrewritingDecisionRecord(invalid as never);

    expect(errors).toContain('Search intent is not supported.');
    expect(errors).toContain('Intent confidence is not supported.');
    expect(errors).toContain('Content-type fit is not supported.');
    expect(errors).toContain('Evidence readiness is not supported.');
  });

  it('rejects a non-string timestamp without throwing', () => {
    const record = makeDecision();
    const errors = validatePrewritingDecisionRecord({
      ...record,
      decidedAt: null,
    } as never);

    expect(errors).toContain('Decision timestamp must be a valid ISO timestamp with a real calendar date.');
  });

  it('rejects a non-object decision record without throwing', () => {
    expect(validatePrewritingDecisionRecord(null as never)).toEqual([
      'Decision record must be an object.',
    ]);
  });

  it('detects a tampered override flag and unsupported selected action', () => {
    const record = makeDecision({ selectedAction: 'stop', overrideReason: 'Editorial decision.' });
    const errors = validatePrewritingDecisionRecord({
      ...record,
      selectedAction: 'publish' as never,
      isOverride: false,
    });

    expect(errors).toContain('Selected action is not supported.');
    expect(errors).toContain('Override flag must match the selected and recommended actions.');
  });
});
