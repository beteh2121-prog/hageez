import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const { mockCreateClient, mockToast } = vi.hoisted(() => ({
  mockCreateClient: vi.fn(),
  mockToast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/lib/supabase/client', () => ({ createClient: () => mockCreateClient() }));
vi.mock('sonner', () => ({ toast: mockToast }));

import SeoResearchCandidatesPanel from './SeoResearchCandidatesPanel';
import { createClient } from '@/lib/supabase/client';

type Candidate = {
  id: string;
  project_id: string;
  candidate_type: 'related_term' | 'question';
  candidate_text: string;
  normalized_text: string;
  source_type: 'editor_entered' | 'provider_result';
  provider_name: string | null;
  evidence_url: string | null;
  evidence_title: string | null;
  evidence_publisher: string | null;
  evidence_captured_at: string | null;
  verification_status: 'unverified' | 'editor_verified' | 'needs_review' | 'rejected';
  editorial_note: string | null;
  created_at: string;
  updated_at: string;
};

function makeCandidate(overrides: Partial<Candidate> = {}): Candidate {
  return {
    id: 'candidate-1',
    project_id: 'project-1',
    candidate_type: 'related_term',
    candidate_text: 'Ethiopian Orthodox study books',
    normalized_text: 'ethiopian orthodox study books',
    source_type: 'editor_entered',
    provider_name: null,
    evidence_url: null,
    evidence_title: null,
    evidence_publisher: null,
    evidence_captured_at: null,
    verification_status: 'unverified',
    editorial_note: null,
    created_at: '2026-12-31T10:00:00.000Z',
    updated_at: '2026-12-31T10:00:00.000Z',
    ...overrides,
  };
}

function createMockClient(initial: Candidate[] = []) {
  let rows = [...initial];
  let insertPayload: Record<string, unknown> | null = null;
  let updatePayload: Record<string, unknown> | null = null;
  let lastUpdatedId = '';
  let deleteCalls = 0;
  let insertError: { message: string } | null = null;

  const client = {
    from: vi.fn((table: string) => {
      let operation = 'select';
      let projectId = '';
      let candidateId = '';
      const builder: Record<string, any> = {};

      builder.select = vi.fn(() => builder);
      builder.eq = vi.fn((column: string, value: string) => {
        if (column === 'project_id') projectId = value;
        if (column === 'id') candidateId = value;
        return builder;
      });
      builder.order = vi.fn(async () => ({ data: rows.filter((row) => row.project_id === projectId), error: null }));
      builder.insert = vi.fn((payload: Record<string, unknown>) => {
        operation = 'insert';
        insertPayload = payload;
        return builder;
      });
      builder.update = vi.fn((payload: Record<string, unknown>) => {
        operation = 'update';
        updatePayload = payload;
        return builder;
      });
      builder.delete = vi.fn(() => {
        operation = 'delete';
        deleteCalls += 1;
        return builder;
      });
      builder.single = vi.fn(async () => {
        if (operation === 'insert') {
          if (insertError) return { data: null, error: insertError };
          const row = makeCandidate({
            id: 'candidate-new',
            project_id: String(insertPayload?.project_id),
            candidate_type: insertPayload?.candidate_type as Candidate['candidate_type'],
            candidate_text: String(insertPayload?.candidate_text),
            normalized_text: String(insertPayload?.candidate_text).toLowerCase().trim(),
            evidence_url: insertPayload?.evidence_url as string | null,
            evidence_title: insertPayload?.evidence_title as string | null,
          });
          rows = [row, ...rows];
          return { data: row, error: null };
        }
        if (operation === 'update') {
          lastUpdatedId = candidateId;
          rows = rows.map((row) => row.id === candidateId
            ? { ...row, ...updatePayload, updated_by: 'editor-1' }
            : row);
          return { data: rows.find((row) => row.id === candidateId) ?? null, error: null };
        }
        return { data: null, error: null };
      });
      builder.then = (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
        Promise.resolve(operation === 'delete'
          ? { data: null, error: null }
          : { data: null, error: null }).then(resolve, reject);

      if (table !== 'seo_research_candidates') throw new Error(`Unexpected table: ${table}`);
      return builder;
    }),
  };

  return {
    client,
    getInsertPayload: () => insertPayload,
    getUpdatePayload: () => updatePayload,
    getUpdatedId: () => lastUpdatedId,
    getDeleteCalls: () => deleteCalls,
    setInsertError: (error: { message: string } | null) => { insertError = error; },
  };
}

describe('SeoResearchCandidatesPanel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('loads saved candidates and adds an editor-entered question with evidence provenance', async () => {
    const mock = createMockClient([makeCandidate()]);
    mockCreateClient.mockReturnValue(mock.client);

    render(
      <SeoResearchCandidatesPanel
        projectId="project-1"
        supabase={mock.client as unknown as ReturnType<typeof createClient>}
      />,
    );

    expect(await screen.findByText('Ethiopian Orthodox study books')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Candidate type'), { target: { value: 'question' } });
    fireEvent.change(screen.getByLabelText('Question'), { target: { value: 'What is Timkat?' } });
    fireEvent.change(screen.getByLabelText('Evidence URL'), { target: { value: 'https://example.org/timkat' } });
    fireEvent.change(screen.getByLabelText('Evidence title'), { target: { value: 'Timkat reference' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add candidate' }));

    expect(await screen.findByText('What is Timkat?')).toBeTruthy();
    expect(mock.getInsertPayload()).toMatchObject({
      project_id: 'project-1',
      candidate_type: 'question',
      candidate_text: 'What is Timkat?',
      source_type: 'editor_entered',
      evidence_url: 'https://example.org/timkat',
      evidence_title: 'Timkat reference',
      verification_status: 'unverified',
    });
    expect(mockToast.success).toHaveBeenCalledWith('Research candidate saved.');
  });

  it('updates the review status and removes a candidate within the selected project', async () => {
    const mock = createMockClient([makeCandidate()]);
    mockCreateClient.mockReturnValue(mock.client);
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    render(
      <SeoResearchCandidatesPanel
        projectId="project-1"
        supabase={mock.client as unknown as ReturnType<typeof createClient>}
      />,
    );

    const status = await screen.findByLabelText('Review status for Ethiopian Orthodox study books');
    fireEvent.change(status, { target: { value: 'editor_verified' } });

    await waitFor(() => {
      expect(mock.getUpdatePayload()).toEqual({ verification_status: 'editor_verified' });
      expect(mock.getUpdatedId()).toBe('candidate-1');
    });

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }));
    await waitFor(() => expect(mock.getDeleteCalls()).toBe(1));
    expect(mockToast.success).toHaveBeenCalledWith('Research candidate removed.');
  });

  it('keeps an explicit error state when a candidate cannot be saved', async () => {
    const mock = createMockClient();
    mock.setInsertError({ message: 'duplicate candidate' });
    mockCreateClient.mockReturnValue(mock.client);

    render(
      <SeoResearchCandidatesPanel
        projectId="project-1"
        supabase={mock.client as unknown as ReturnType<typeof createClient>}
      />,
    );

    fireEvent.change(screen.getByLabelText('Related term'), { target: { value: 'Orthodox study books' } });
    fireEvent.click(screen.getByRole('button', { name: 'Add candidate' }));

    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith('duplicate candidate'));
    expect(screen.queryByText('Orthodox study books')).toBeNull();
  });
  it('clears the previous project candidates when the selected project changes', async () => {
    const mock = createMockClient([
      makeCandidate({ id: 'candidate-project-1', project_id: 'project-1', candidate_text: 'First project term' }),
      makeCandidate({ id: 'candidate-project-2', project_id: 'project-2', candidate_text: 'Second project term' }),
    ]);
    mockCreateClient.mockReturnValue(mock.client);

    const view = render(
      <SeoResearchCandidatesPanel
        projectId="project-1"
        supabase={mock.client as unknown as ReturnType<typeof createClient>}
      />,
    );

    expect(await screen.findByText('First project term')).toBeTruthy();
    view.rerender(
      <SeoResearchCandidatesPanel
        projectId="project-2"
        supabase={mock.client as unknown as ReturnType<typeof createClient>}
      />,
    );

    expect(await screen.findByText('Second project term')).toBeTruthy();
    await waitFor(() => expect(screen.queryByText('First project term')).toBeNull());
  });

});
