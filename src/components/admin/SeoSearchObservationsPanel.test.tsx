import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

const { mockCreateClient, mockToast } = vi.hoisted(() => ({
  mockCreateClient: vi.fn(),
  mockToast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock('@/lib/supabase/client', () => ({ createClient: () => mockCreateClient() }));
vi.mock('sonner', () => ({ toast: mockToast }));

import SeoSearchObservationsPanel from '@/components/admin/SeoSearchObservationsPanel';

type Row = {
  id: string;
  project_id: string;
  query: string;
  locale: string;
  market: string;
  device: 'desktop' | 'mobile' | 'tablet';
  observed_at: string;
  source_type: 'editor_entered' | 'provider_result';
  provider_name: string | null;
  position: number;
  result_type: string;
  title: string;
  result_url: string | null;
  domain: string | null;
  snippet: string | null;
  verification_status: 'unverified' | 'verified' | 'rejected';
  verified_by: string | null;
  editorial_note: string | null;
};

function createClientMock() {
  const rows: Row[] = [];
  const insertPayloads: Array<Record<string, unknown>> = [];
  const updatePayloads: Array<Record<string, unknown>> = [];
  let selectedId = '';

  function from(table: string) {
    let operation: 'select' | 'insert' | 'update' = 'select';
    let payload: Record<string, unknown> = {};
    const builder: Record<string, any> = {};
    builder.select = vi.fn(() => builder);
    builder.eq = vi.fn((key: string, value: string) => {
      if (key === 'id') selectedId = value;
      return builder;
    });
    builder.order = vi.fn(() => builder);
    builder.insert = vi.fn((value: Record<string, unknown>) => {
      operation = 'insert';
      payload = value;
      insertPayloads.push(value);
      return builder;
    });
    builder.update = vi.fn((value: Record<string, unknown>) => {
      operation = 'update';
      payload = value;
      updatePayloads.push(value);
      return builder;
    });
    builder.single = vi.fn(async () => {
      if (operation === 'insert') {
        const row = {
          id: 'observation-1',
          ...payload,
              verified_by: null,
        } as Row;
        rows.unshift(row);
        return { data: row, error: null };
      }
      if (operation === 'update') {
        const index = rows.findIndex((row) => row.id === selectedId);
        if (index < 0) return { data: null, error: { message: 'not found' } };
        rows[index] = {
          ...rows[index],
          ...payload,
          verified_by: payload.verification_status === 'verified' ? 'editor-12345678' : null,
        } as Row;
        return { data: rows[index], error: null };
      }
      return { data: null, error: null };
    });
    builder.then = (resolve: (value: { data: Row[]; error: null }) => unknown, reject?: (reason: unknown) => unknown) =>
      Promise.resolve({ data: table === 'seo_search_result_observations' ? rows : [], error: null }).then(resolve, reject);
    return builder;
  }

  return {
    client: {
      from,
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'editor-12345678' } } })) },
    },
    insertPayloads,
    updatePayloads,
    rows,
  };
}

const context = {
  query: 'Ethiopian Orthodox study books',
  locale: 'en-US',
  language: 'English',
  market: 'United States',
  device: 'all' as const,
  contentType: 'book' as const,
};

describe('SEO SERP observation capture panel', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => cleanup());

  it('persists an explicitly scoped manual observation and allows editor verification', async () => {
    const mock = createClientMock();
    mockCreateClient.mockReturnValue(mock.client);

    render(
      <SeoSearchObservationsPanel
        projectId="project-1"
        context={context}
        contextReady
        contextErrors={[]}
      />,
    );

    expect(await screen.findByText('No SERP observations have been recorded for this project.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Capture device *'), { target: { value: 'mobile' } });
    fireEvent.change(screen.getByLabelText('Result title *'), { target: { value: 'Orthodox study resources' } });
    fireEvent.change(screen.getByLabelText('Result URL (optional)'), { target: { value: 'https://example.org/books' } });
    fireEvent.change(screen.getByLabelText('Domain (optional)'), { target: { value: 'example.org' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save observation' }));

    expect(await screen.findByText('1. Orthodox study resources')).toBeTruthy();
    expect(mock.insertPayloads).toHaveLength(1);
    expect(mock.insertPayloads[0]).not.toHaveProperty('verification_status');
    expect(mock.insertPayloads[0]).toMatchObject({
      project_id: 'project-1',
      query: 'Ethiopian Orthodox study books',
      locale: 'en-US',
      market: 'United States',
      device: 'mobile',
      source_type: 'editor_entered',
      result_type: 'organic',
      verification_status: 'unverified',
    });

    fireEvent.click(screen.getByRole('button', { name: 'Verify' }));
    await waitFor(() => {
      expect(mock.updatePayloads).toEqual([{
        verification_status: 'verified',
      }]);
      expect(screen.getByText('verified')).toBeTruthy();
      expect(screen.getByText('Verified by an editor account.')).toBeTruthy();
    });
    expect(mockToast.success).toHaveBeenCalledWith('Observation marked editor-verified.');
  });

  it('requires a complete saved scope and an explicit device before capture', async () => {
    const mock = createClientMock();
    mockCreateClient.mockReturnValue(mock.client);

    render(
      <SeoSearchObservationsPanel
        projectId="project-2"
        context={{ ...context, market: '' }}
        contextReady={false}
        contextErrors={['Target market is required.']}
      />,
    );

    expect(screen.getByRole('button', { name: 'Save observation' })).toHaveProperty('disabled', true);
    expect(screen.getByText('Target market is required.')).toBeTruthy();
    expect(mock.insertPayloads).toHaveLength(0);
  });
});
