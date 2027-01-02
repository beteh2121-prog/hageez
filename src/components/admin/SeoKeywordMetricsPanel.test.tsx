import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';

const { mockCreateClient, mockToast } = vi.hoisted(() => ({
  mockCreateClient: vi.fn(),
  mockToast: { error: vi.fn(), success: vi.fn() },
}));

vi.mock('@/lib/supabase/client', () => ({ createClient: () => mockCreateClient() }));
vi.mock('sonner', () => ({ toast: mockToast }));

import SeoKeywordMetricsPanel from '@/components/admin/SeoKeywordMetricsPanel';

type Row = Record<string, unknown>;

function createClientMock() {
  const rows: Row[] = [];
  const insertPayloads: Row[] = [];

  function from(table: string) {
    let operation = 'select';
    let payload: Row = {};
    const builder: Record<string, any> = {};
    builder.select = vi.fn(() => builder);
    builder.eq = vi.fn(() => builder);
    builder.order = vi.fn(() => builder);
    builder.insert = vi.fn((value: Row) => {
      operation = 'insert';
      payload = value;
      insertPayloads.push(value);
      return builder;
    });
    builder.single = vi.fn(async () => {
      if (operation !== 'insert') return { data: null, error: null };
      const row = {
        id: 'metric-' + String(rows.length + 1),
        captured_at: '2026-12-31T12:00:00.000Z',
        ...payload,
      };
      rows.unshift(row);
      return { data: row, error: null };
    });
    builder.then = (resolve: (value: { data: Row[]; error: null }) => unknown, reject?: (reason: unknown) => unknown) =>
      Promise.resolve({ data: table === 'seo_keyword_metrics' ? rows : [], error: null }).then(resolve, reject);
    return builder;
  }

  return {
    client: { from, auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'editor-1' } } })) } },
    insertPayloads,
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

const source = {
  id: 'source-1',
  title: 'Official keyword report',
  url: 'https://example.org/report',
  publisher: 'Example provider',
};

describe('SEO keyword metric capture panel', () => {
  beforeEach(() => vi.clearAllMocks());
  afterEach(() => cleanup());

  it('stores unavailable metrics as null without fabricating a number', async () => {
    const mock = createClientMock();
    mockCreateClient.mockReturnValue(mock.client);

    render(
      <SeoKeywordMetricsPanel
        projectId="project-1"
        context={context}
        contextReady
        contextErrors={[]}
        sources={[]}
      />,
    );

    expect(await screen.findByText('No keyword metrics have been recorded for this project.')).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Metric device scope *'), { target: { value: 'all' } });
    fireEvent.change(screen.getByLabelText('Unit *'), { target: { value: 'searches/month' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save metric' }));

    expect(await screen.findByText('Unavailable')).toBeTruthy();
    expect(mock.insertPayloads).toHaveLength(1);
    expect(mock.insertPayloads[0]).toMatchObject({
      project_id: 'project-1',
      keyword: 'Ethiopian Orthodox study books',
      metric_type: 'search_volume',
      value: null,
      status: 'unavailable',
      evidence_source_id: null,
      device: 'all',
      market: 'United States',
      locale: 'en-US',
    });
    expect(mockToast.success).toHaveBeenCalledWith('Keyword metric saved with its source and search scope.');
  });

  it('requires a source and provider identity for provider-reported values', async () => {
    const mock = createClientMock();
    mockCreateClient.mockReturnValue(mock.client);

    render(
      <SeoKeywordMetricsPanel
        projectId="project-2"
        context={{ ...context, device: 'mobile' }}
        contextReady
        contextErrors={[]}
        sources={[source]}
      />,
    );

    await screen.findByText('No keyword metrics have been recorded for this project.');
    fireEvent.change(screen.getByLabelText('Value status *'), { target: { value: 'provider-reported' } });
    fireEvent.change(screen.getByLabelText('Numeric value *'), { target: { value: '42' } });
    fireEvent.change(screen.getByLabelText('Unit *'), { target: { value: 'searches/month' } });
    fireEvent.change(screen.getByLabelText('Evidence source *'), { target: { value: 'source-1' } });
    fireEvent.change(screen.getByLabelText('Provider name *'), { target: { value: 'Example provider' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save metric' }));

    expect(await screen.findByText('42 searches/month')).toBeTruthy();
    expect(mock.insertPayloads).toHaveLength(1);
    expect(mock.insertPayloads[0]).toMatchObject({
      project_id: 'project-2',
      value: 42,
      status: 'provider_reported',
      evidence_source_id: 'source-1',
      provider_name: 'Example provider',
      device: 'mobile',
    });
  });
});
