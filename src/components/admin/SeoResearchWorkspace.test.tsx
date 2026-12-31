import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor, within } from '@testing-library/react';

const { mockCreateClient, mockToast } = vi.hoisted(() => ({
  mockCreateClient: vi.fn(),
  mockToast: { success: vi.fn(), error: vi.fn() },
}));

vi.mock('@/lib/supabase/client', () => ({
  createClient: () => mockCreateClient(),
}));

vi.mock('sonner', () => ({ toast: mockToast }));

import SeoResearchWorkspace from './SeoResearchWorkspace';

type QueryError = { message: string; code?: string };
type QueryResult = { data: unknown; error: QueryError | null };

function createQueryClient(options?: {
  projectError?: string;
  projectUpdateError?: string;
  sourceInsertError?: QueryError;
  sourceUpdateError?: QueryError;
  decisionInsertError?: QueryError;
  decisionHistory?: Array<Record<string, unknown>>;
}) {
  const insertedProjects: Array<Record<string, unknown>> = [];
  let savedBrief: Record<string, unknown> | null = null;
  let sourceInsertCalls = 0;
  let sourceUpdateCalls = 0;
  let projectListReads = 0;
  let lastProjectUpdate: Record<string, unknown> | null = null;
  let decisionInsertCalls = 0;
  let lastDecisionPayload: Record<string, unknown> | null = null;
  const decisionHistoryRows = [...(options?.decisionHistory ?? [])];
  let candidateRows: Array<Record<string, unknown>> = [];
  let candidateInsertCalls = 0;
  let lastCandidatePayload: Record<string, unknown> | null = null;
  let candidateSequence = 0;
  const project = {
    id: 'project-test-1',
    title: 'Orthodox book SEO',
    content_type: 'book',
    topic: 'Ethiopian Orthodox study book',
    primary_keyword: 'Orthodox study book',
    locale: 'en-US',
    language: 'English',
    target_market: null,
    device: 'all',
    status: 'draft',
    updated_at: '2026-12-29T00:00:00.000Z',
    target_content_ref: null,
  };

  const from = vi.fn((table: string) => {
    let operation = 'select';
    let inserted: Record<string, unknown> | null = null;
    let candidateProjectFilter = '';
    let candidateIdFilter = '';
    const builder: Record<string, unknown> = {};

    for (const method of ['select', 'order', 'eq', 'insert', 'update', 'delete', 'upsert']) {
      builder[method] = vi.fn((value?: unknown, second?: unknown) => {
        if (table === 'seo_research_candidates' && method === 'eq') {
          if (value === 'project_id') candidateProjectFilter = String(second ?? '');
          if (value === 'id') candidateIdFilter = String(second ?? '');
        }
        if (table === 'seo_research_sources' && method === 'insert') sourceInsertCalls += 1;
        if (table === 'seo_research_sources' && method === 'update') sourceUpdateCalls += 1;
        if (table === 'seo_prewrite_decisions' && method === 'insert') decisionInsertCalls += 1;
        if ((method === 'insert' || method === 'upsert') && value && typeof value === 'object') {
          if (table === 'seo_prewrite_decisions' && method === 'insert') lastDecisionPayload = value as Record<string, unknown>;
          operation = method;
          inserted = value as Record<string, unknown>;
          if (table === 'seo_content_briefs' && method === 'upsert') {
            savedBrief = { id: 'brief-test-1', ...(inserted ?? {}) };
          }
        } else if (method === 'update') {
          operation = 'update';
          inserted = value as Record<string, unknown>;
          if (table === 'seo_research_projects') lastProjectUpdate = inserted;
        } else if (method === 'delete') {
          operation = 'delete';
        } else if (method === 'upsert') {
          operation = 'upsert';
        }
        return builder;
      });
    }

    builder.single = vi.fn(async () => {
      if (table === 'seo_research_candidates' && operation === 'insert') {
        candidateInsertCalls += 1;
        lastCandidatePayload = inserted;
        const row = {
          id: `candidate-test-${++candidateSequence}`,
          ...(inserted ?? {}),
          normalized_text: String(inserted?.candidate_text ?? '').toLowerCase().trim(),
          created_at: '2026-12-31T10:00:00.000Z',
          updated_at: '2026-12-31T10:00:00.000Z',
        };
        candidateRows = [row, ...candidateRows];
        return { data: row, error: null };
      }
      if (table === 'seo_research_projects' && operation === 'update' && options?.projectUpdateError) {
        return { data: null, error: { message: options.projectUpdateError } };
      }
      if (table === 'seo_research_projects' && operation === 'update') {
        return { data: { ...project, ...(inserted ?? {}) }, error: null };
      }
      if (table === 'seo_research_projects' && operation === 'insert') {
        const created = {
          ...project,
          id: `project-test-${insertedProjects.length + 1}`,
          ...(inserted ?? {}),
        };
        insertedProjects.push(created);
        return { data: created, error: null };
      }
      if (table === 'seo_content_briefs' && operation === 'upsert') {
        return { data: { id: 'brief-test-1', ...(inserted ?? {}) }, error: null };
      }
      if (table === 'seo_prewrite_decisions' && operation === 'insert' && options?.decisionInsertError) {
        return { data: null, error: options.decisionInsertError };
      }
      if (table === 'seo_prewrite_decisions' && operation === 'insert') {
        const saved = {
          id: 'decision-test-1',
          ...(inserted ?? {}),
          decided_by: 'editor-test',
          decided_at: '2026-12-31T10:00:00.000Z',
        };
        decisionHistoryRows.unshift(saved);
        return { data: saved, error: null };
      }
      if (table === 'seo_research_sources' && operation === 'insert' && options?.sourceInsertError) {
        return { data: null, error: options.sourceInsertError };
      }
      if (table === 'seo_research_sources' && operation === 'update' && options?.sourceUpdateError) {
        return { data: null, error: options.sourceUpdateError };
      }
      if (table === 'seo_research_sources' && (operation === 'insert' || operation === 'update')) {
        return {
          data: {
            id: 'source-test-1',
            project_id: 'project-test-1',
            url: 'https://example.org/reference',
            title: 'Reference source',
            publisher: 'Example publisher',
            evidence_excerpt: 'Verified evidence excerpt.',
            verification_status: 'unverified',
            captured_at: '2026-12-29T00:00:00.000Z',
            ...(inserted ?? {}),
          },
          error: null,
        };
      }
      return { data: null, error: null };
    });
    builder.maybeSingle = vi.fn(async () => ({
      data: table === 'seo_content_briefs'
        ? savedBrief
        : table === 'seo_prewrite_decisions'
          ? decisionHistoryRows.find((row) => row.submission_key === lastDecisionPayload?.submission_key) ?? null
          : null,
      error: null,
    }));
    builder.then = (resolve: (result: QueryResult) => unknown, reject?: (reason: unknown) => unknown) => {
      let result: QueryResult;
      if (table === 'seo_research_projects' && options?.projectError) {
        result = { data: null, error: { message: options.projectError } };
      } else if (table === 'seo_research_projects') {
        projectListReads += 1;
        result = { data: insertedProjects.length ? insertedProjects : [], error: null };
      } else if (table === 'seo_prewrite_decisions') {
        result = { data: decisionHistoryRows, error: null };
      } else if (table === 'seo_research_candidates') {
        if (operation === 'delete') {
          candidateRows = candidateRows.filter((row) =>
            row.id !== candidateIdFilter || row.project_id !== candidateProjectFilter
          );
        }
        result = {
          data: candidateRows.filter((row) => !candidateProjectFilter || row.project_id === candidateProjectFilter),
          error: null,
        };
      } else {
        result = { data: [], error: null };
      }
      return Promise.resolve(result).then(resolve, reject);
    };
    return builder;
  });

  return {
    client: {
      from,
      auth: { getUser: vi.fn(async () => ({ data: { user: { id: 'editor-test' } } })) },
    },
    from,
    getSourceInsertCalls: () => sourceInsertCalls,
    getSourceUpdateCalls: () => sourceUpdateCalls,
    getProjectListReads: () => projectListReads,
    getInsertedProjects: () => insertedProjects,
    getLastProjectUpdate: () => lastProjectUpdate,
    getDecisionInsertCalls: () => decisionInsertCalls,
    getLastDecisionPayload: () => lastDecisionPayload,
    getCandidateInsertCalls: () => candidateInsertCalls,
    getLastCandidatePayload: () => lastCandidatePayload,
    getCandidateRows: () => candidateRows,
  };
}

describe('SEO research workspace UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.unstubAllGlobals();
  });

  it('renders the whole-catalog project form and all supported content types', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);

    expect(await screen.findByRole('heading', { name: 'Unified SEO & AI-Search Research' })).toBeTruthy();
    expect(screen.getByLabelText(/Project name/)).toBeTruthy();
    expect(screen.getByLabelText(/Content type/)).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Blog article' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Physical merchandise' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'KDP book' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'eBook' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Digital download' })).toBeTruthy();
    expect(screen.getByRole('option', { name: 'Collection / category' })).toBeTruthy();
    expect(await screen.findByText('No research projects yet.')).toBeTruthy();
  });

  it('displays the database-readiness error and prevents project submission', async () => {
    const mock = createQueryClient({ projectError: 'relation does not exist' });
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);

    expect(await screen.findByText(/Research storage is not available yet/)).toBeTruthy();
    expect(screen.getByRole('button', { name: /Create project/ })).toHaveProperty('disabled', true);
  });

  it('creates a project through the Supabase client and selects it in the workspace', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Orthodox book SEO' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Ethiopian Orthodox study book' } });
    fireEvent.change(screen.getByLabelText(/Content type/), { target: { value: 'book' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));

    expect(await screen.findByRole('heading', { name: 'Orthodox book SEO' })).toBeTruthy();
    expect(mock.from).toHaveBeenCalledWith('seo_research_projects');
    expect(mockToast.success).toHaveBeenCalledWith('Research project created.');
  });

  it('does not reload the project list when selecting a newly created project', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Selection stability test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Avoid redundant project reads' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));

    expect(await screen.findByRole('heading', { name: 'Selection stability test' })).toBeTruthy();
    await waitFor(() => expect(mock.getProjectListReads()).toBe(1));
  });

  it('saves the editable content brief and marks the project brief-ready', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Brief persistence test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Search intent research' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Brief persistence test' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Search intent notes/), {
      target: { value: 'Readers are comparing reliable study resources.' },
    });
    fireEvent.change(screen.getByLabelText(/Editor Confidence \(brief\)/), { target: { value: 'medium' } });
    fireEvent.change(screen.getByLabelText(/Recommended format/), { target: { value: 'Detailed guide' } });
    fireEvent.change(screen.getByLabelText(/Unique angle/), { target: { value: 'Grounded source notes and clear context.' } });
    fireEvent.change(screen.getByLabelText(/Outline/), { target: { value: 'Overview\nKey details' } });
    fireEvent.click(screen.getByRole('button', { name: /Save brief/ }));

    await waitFor(() => {
      expect(mock.from).toHaveBeenCalledWith('seo_content_briefs');
      expect(mockToast.success).toHaveBeenCalledWith('Content brief saved.');
      expect(screen.getByText('Saved')).toBeTruthy();
    });
    expect(mock.from).toHaveBeenCalledWith('seo_research_projects');
  });


  it('creates, edits, and deletes a manual source reference without fetching its URL', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);
    vi.stubGlobal('confirm', vi.fn(() => true));

    render(<SeoResearchWorkspace />);

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Source lifecycle test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Source evidence handling' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Source lifecycle test' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Evidence readiness'), { target: { value: 'adequate' } });
    fireEvent.change(screen.getByLabelText('Decision rationale'), {
      target: { value: 'Prepared before adding a new evidence source.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Prepare decision record' }));
    expect(await screen.findByRole('button', { name: 'Save decision to history' })).toBeTruthy();

    const sourceSection = screen.getByRole('heading', { name: 'Source references' }).closest('section');
    if (!sourceSection) throw new Error('Source references section was not rendered.');

    fireEvent.change(within(sourceSection).getByPlaceholderText('https://example.com/source'), {
      target: { value: 'https://example.org/reference' },
    });
    fireEvent.change(within(sourceSection).getByPlaceholderText('Source title (optional)'), {
      target: { value: 'Reference source' },
    });
    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Save source' }));

    expect(await within(sourceSection).findByRole('link', { name: 'Reference source' })).toBeTruthy();
    expect(mock.from).toHaveBeenCalledWith('seo_research_sources');
    expect(mockToast.success).toHaveBeenCalledWith('Source reference saved. HaGeez did not fetch the URL.');
    expect(screen.queryByRole('button', { name: 'Save decision to history' })).toBeNull();
    expect(screen.getByLabelText('Evidence readiness')).toHaveProperty('value', 'not_reviewed');

    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(sourceSection).getByPlaceholderText('Source title'), {
      target: { value: 'Updated reference' },
    });
    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Save' }));
    expect(await within(sourceSection).findByRole('link', { name: 'Updated reference' })).toBeTruthy();
    expect(mockToast.success).toHaveBeenCalledWith('Source reference updated.');

    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Delete' }));
    await waitFor(() => expect(within(sourceSection).getByText('No source references saved.')).toBeTruthy());
    expect(mockToast.success).toHaveBeenCalledWith('Source reference deleted.');
  });


  it('clears the project edit form when the selected project is deleted', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);
    vi.stubGlobal('confirm', vi.fn(() => true));

    render(<SeoResearchWorkspace />);

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Project to delete' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Deletion state test' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Project to delete' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Edit project' }));
    expect(screen.getByRole('button', { name: 'Save project changes' })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByRole('heading', { name: 'Choose a research project' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Next project' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Fresh edit state' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Next project' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Save project changes' })).toBeNull();
  });



  it('resets project-specific edit state when switching projects', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);
    // Let the initial project-list request settle before creating records; otherwise
    // the mock can replay newly inserted rows and manufacture duplicate project IDs.
    await waitFor(() => expect(screen.getByText('No research projects yet.')).toBeTruthy());

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'First project' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'First topic' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'First project' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Second project' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Second topic' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Second project' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /First project/ }));
    fireEvent.change(screen.getByLabelText('Evidence readiness'), { target: { value: 'adequate' } });
    fireEvent.change(screen.getByLabelText('Decision rationale'), {
      target: { value: 'Prepared before switching projects.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Prepare decision record' }));
    expect(await screen.findByRole('button', { name: 'Save decision to history' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Edit project' }));
    expect(screen.getByRole('button', { name: 'Save project changes' })).toBeTruthy();

    const projectsSection = screen.getByRole('heading', { name: 'Research projects' }).closest('section');
    if (!projectsSection) throw new Error('Research projects section was not rendered.');
    const secondProjectTitle = within(projectsSection).getByText('Second project', { selector: 'span' });
    const secondProjectButton = secondProjectTitle.closest('button');
    if (!secondProjectButton) throw new Error('Second project list item was not rendered as a button.');
    fireEvent.click(secondProjectButton);
    await screen.findByText('No related terms or questions saved for this project.');
    expect(screen.queryByRole('button', { name: 'Save project changes' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Save decision to history' })).toBeNull();
    expect(screen.getByLabelText('Evidence readiness')).toHaveProperty('value', 'not_reviewed');

    fireEvent.click(screen.getByRole('button', { name: 'Edit project' }));
    expect(screen.getByLabelText('Project name')).toHaveProperty('value', 'Second project');
    expect(screen.getByLabelText('Topic')).toHaveProperty('value', 'Second topic');
  });

  it('keeps project edit state and entered values after an update failure', async () => {
    const mock = createQueryClient({ projectUpdateError: 'Project update was rejected.' });
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Project edit failure test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Original topic' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Project edit failure test' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Edit project' }));
    const editName = screen.getByLabelText('Project name');
    fireEvent.change(editName, { target: { value: 'Unsaved revised title' } });
    fireEvent.click(screen.getByRole('button', { name: 'Save project changes' }));

    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith('Project update was rejected.'));
    expect(screen.getByRole('button', { name: 'Save project changes' })).toBeTruthy();
    expect(screen.getByLabelText('Project name')).toHaveProperty('value', 'Unsaved revised title');
    expect(screen.getByRole('heading', { name: 'Project edit failure test' })).toBeTruthy();
    expect(mockToast.success).not.toHaveBeenCalledWith('Research project updated.');
  });


  it('rejects source URLs containing embedded credentials before insert or update', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Credential URL test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Safe source URL handling' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Credential URL test' })).toBeTruthy();

    const sourceSection = screen.getByRole('heading', { name: 'Source references' }).closest('section');
    if (!sourceSection) throw new Error('Source references section was not rendered.');

    const sourceInput = within(sourceSection).getByPlaceholderText('https://example.com/source');
    fireEvent.change(sourceInput, { target: { value: 'https://user:secret@example.org/reference' } });
    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Save source' }));
    expect(mockToast.error).toHaveBeenCalledWith('Source URLs cannot contain embedded credentials.');
    expect(mock.getSourceInsertCalls()).toBe(0);

    fireEvent.change(sourceInput, { target: { value: 'https://example.org/reference' } });
    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Save source' }));
    expect(await within(sourceSection).findByRole('link', { name: 'https://example.org/reference' })).toBeTruthy();

    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(sourceSection).getByPlaceholderText('Source URL'), {
      target: { value: 'https://user:secret@example.org/updated' },
    });
    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Save' }));
    expect(mockToast.error).toHaveBeenCalledTimes(2);
    expect(mockToast.error).toHaveBeenLastCalledWith('Source URLs cannot contain embedded credentials.');
    expect(mock.getSourceUpdateCalls()).toBe(0);
  });

  it('rejects non-HTTP source URLs before insert and reports duplicate source references', async () => {
    const mock = createQueryClient({
      sourceInsertError: { message: 'duplicate key value violates unique constraint', code: '23505' },
    });
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Source validation test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Source URL validation' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Source validation test' })).toBeTruthy();

    const sourceSection = screen.getByRole('heading', { name: 'Source references' }).closest('section');
    if (!sourceSection) throw new Error('Source references section was not rendered.');

    fireEvent.change(within(sourceSection).getByPlaceholderText('https://example.com/source'), {
      target: { value: 'ftp://example.org/reference' },
    });
    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Save source' }));
    expect(mockToast.error).toHaveBeenCalledWith('Source URLs must use HTTP or HTTPS.');
    expect(mock.getSourceInsertCalls()).toBe(0);

    fireEvent.change(within(sourceSection).getByPlaceholderText('https://example.com/source'), {
      target: { value: 'https://example.org/reference' },
    });
    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Save source' }));
    await waitFor(() => expect(mockToast.error).toHaveBeenCalledWith('This source is already saved in the project.'));
    expect(mockToast.success).not.toHaveBeenCalledWith('Source reference saved. HaGeez did not fetch the URL.');
  });

  it('keeps source edit open and explains when an edit duplicates another source URL', async () => {
    const mock = createQueryClient({
      sourceUpdateError: { message: 'duplicate key value violates unique constraint', code: '23505' },
    });
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Source edit duplicate test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Duplicate URL edit' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Source edit duplicate test' })).toBeTruthy();

    const sourceSection = screen.getByRole('heading', { name: 'Source references' }).closest('section');
    if (!sourceSection) throw new Error('Source references section was not rendered.');
    fireEvent.change(within(sourceSection).getByPlaceholderText('https://example.com/source'), {
      target: { value: 'https://example.org/original' },
    });
    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Save source' }));
    expect(await within(sourceSection).findByRole('link', { name: 'https://example.org/original' })).toBeTruthy();

    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Edit' }));
    fireEvent.change(within(sourceSection).getByPlaceholderText('Source URL'), {
      target: { value: 'https://example.org/already-saved' },
    });
    fireEvent.click(within(sourceSection).getByRole('button', { name: 'Save' }));

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith('This source is already saved in the project.');
      expect(within(sourceSection).getByPlaceholderText('Source URL')).toHaveProperty(
        'value',
        'https://example.org/already-saved',
      );
    });
    expect(mockToast.success).not.toHaveBeenCalledWith('Source reference updated.');
  });

  it('reloads the saved content brief when the workspace is reopened', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);

    const firstRender = render(<SeoResearchWorkspace />);
    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Brief reload test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Persisted brief content' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Brief reload test' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText(/Search intent notes/), {
      target: { value: 'Readers need a reliable comparison.' },
    });
    fireEvent.change(screen.getByLabelText(/Editor Confidence \(brief\)/), { target: { value: 'high' } });
    fireEvent.change(screen.getByLabelText(/Recommended format/), { target: { value: 'Evidence-led guide' } });
    fireEvent.change(screen.getByLabelText(/Unique angle/), {
      target: { value: 'Use verified sources and clear context.' },
    });
    fireEvent.change(screen.getByLabelText(/Outline/), {
      target: { value: 'Overview\nEvidence\nReader questions' },
    });
    fireEvent.click(screen.getByRole('button', { name: /Save brief/ }));
    expect(await screen.findByText('Saved')).toBeTruthy();

    firstRender.unmount();
    render(<SeoResearchWorkspace />);

    expect(await screen.findByRole('heading', { name: 'Brief reload test' })).toBeTruthy();
    await waitFor(() => {
      expect(screen.getByLabelText(/Search intent notes/)).toHaveProperty(
        'value',
        'Readers need a reliable comparison.',
      );
      expect(screen.getByLabelText(/Editor Confidence \(brief\)/)).toHaveProperty('value', 'high');
      expect(screen.getByLabelText(/Recommended format/)).toHaveProperty('value', 'Evidence-led guide');
      expect(screen.getByLabelText(/Unique angle/)).toHaveProperty(
        'value',
        'Use verified sources and clear context.',
      );
      expect(screen.getByLabelText(/Outline/)).toHaveProperty(
        'value',
        'Overview\nEvidence\nReader questions',
      );
    });
  });


  it('updates project details and exits edit mode after a successful save', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Project before edit' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Original project topic' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Project before edit' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Edit project' }));
    fireEvent.change(screen.getByLabelText('Project name'), {
      target: { value: 'Project after edit' },
    });
    fireEvent.change(screen.getByLabelText('Topic'), {
      target: { value: 'Updated project topic' },
    });
    const primaryKeywordInputs = screen.getAllByLabelText('Primary keyword');
    const editPrimaryKeyword = primaryKeywordInputs[1];
    if (!editPrimaryKeyword) throw new Error('Project edit primary keyword field was not rendered.');
    fireEvent.change(editPrimaryKeyword, {
      target: { value: 'updated orthodox keyword' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Save project changes' }));

    await waitFor(() => {
      expect(screen.getByRole('heading', { name: 'Project after edit' })).toBeTruthy();
      expect(screen.queryByRole('button', { name: 'Save project changes' })).toBeNull();
      expect(mockToast.success).toHaveBeenCalledWith('Research project updated.');
    });
  });

  it('shows manual intent analysis and requires a reason for an editor override', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);

    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Prewriting decision test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Ethiopian Orthodox study book' } });
    fireEvent.change(screen.getByLabelText(/Locale/), { target: { value: 'am-ET' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));

    expect(await screen.findByRole('heading', { name: 'Prewriting decision test' })).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Search intent & pre-writing decision' })).toBeTruthy();
    expect(screen.getByText('unclear')).toBeTruthy();
    expect(screen.getByText(/does not yet support locale "am-ET"/)).toBeTruthy();
    expect(screen.getByText(/not a live SERP result/)).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Evidence readiness'), { target: { value: 'adequate' } });
    fireEvent.change(screen.getByLabelText('Selected action'), { target: { value: 'proceed' } });
    fireEvent.change(screen.getByLabelText('Decision rationale'), {
      target: { value: 'The editor has reviewed the available first-party evidence.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Prepare decision record' }));

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith(
        'Explain why the selected action differs from the recommendation.',
      );
    });

    fireEvent.change(screen.getByLabelText(/Override reason/), {
      target: { value: 'Manual review supports proceeding despite unsupported automated locale rules.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Prepare decision record' }));

    expect(await screen.findByText(/Decision draft prepared for proceed/)).toBeTruthy();
    expect(mockToast.success).toHaveBeenCalledWith(
      'Decision draft prepared. Save it to the project history when ready.',
    );
  });

  it('saves a prewriting decision and reloads its immutable history entry', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);

    const firstRender = render(<SeoResearchWorkspace />);
    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Decision history persistence test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Ethiopian Orthodox study book' } });
    fireEvent.change(screen.getByLabelText(/Content type/), { target: { value: 'book' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Decision history persistence test' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Evidence readiness'), { target: { value: 'adequate' } });
    fireEvent.change(screen.getByLabelText('Decision rationale'), {
      target: { value: 'The editor reviewed the available references and project context.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Prepare decision record' }));
    expect(await screen.findByRole('button', { name: 'Save decision to history' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Save decision to history' }));
    expect(await screen.findByText('Saved by editor account editor-t…')).toBeTruthy();
    expect(mock.getDecisionInsertCalls()).toBe(1);

    const payload = mock.getLastDecisionPayload();
    expect(payload).toMatchObject({
      project_id: 'project-test-1',
      record_schema_version: 1,
      analyzer_version: 'intent-rules-v1',
      project_snapshot: {
        title: 'Decision history persistence test',
        content_type: 'book',
        target_content_ref: null,
      },
    });
    expect(payload).not.toHaveProperty('id');
    expect(payload).not.toHaveProperty('decided_by');
    expect(payload).not.toHaveProperty('decided_at');
    expect(payload).toHaveProperty('submission_key');

    firstRender.unmount();
    render(<SeoResearchWorkspace />);
    expect(await screen.findByRole('heading', { name: 'Decision history persistence test' })).toBeTruthy();
    expect(await screen.findByText('The editor reviewed the available references and project context.')).toBeTruthy();
  });

  it('recovers an already-saved decision after a duplicate submission response', async () => {
    const submissionKey = '30000000-0000-0000-0000-000000000001';
    vi.stubGlobal('crypto', { randomUUID: vi.fn(() => submissionKey) });
    const existingDecision = {
      id: 'decision-existing',
      project_id: 'project-test-1',
      submission_key: submissionKey,
      project_snapshot: {
        title: 'Duplicate retry test',
        topic: 'Ethiopian Orthodox study book',
        primary_keyword: null,
        locale: 'en-US',
        content_type: 'book',
        target_content_ref: null,
      },
      record_schema_version: 1,
      analyzer_version: 'intent-rules-v1',
      intent: 'unclear',
      intent_confidence: 'none',
      intent_analysis_snapshot: {
        query: 'Ethiopian Orthodox study book',
        normalized_query: 'ethiopian orthodox study book',
        signals: [],
        explanation: 'No supported signal.',
        limitations: [],
      },
      content_type_fit: 'unclear',
      content_type_fit_rationale: 'Manual review is required.',
      evidence_readiness: 'adequate',
      evidence_snapshot: [],
      recommended_action: 'gather_more_evidence',
      selected_action: 'gather_more_evidence',
      rationale: 'The editor reviewed the available evidence.',
      override_reason: null,
      decided_by: 'editor-test',
      decided_at: '2026-12-31T10:00:00.000Z',
    };
    const mock = createQueryClient({
      decisionInsertError: { message: 'duplicate key value violates unique constraint', code: '23505' },
      decisionHistory: [existingDecision],
    });
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);
    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Duplicate retry test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Ethiopian Orthodox study book' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Duplicate retry test' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Evidence readiness'), { target: { value: 'adequate' } });
    fireEvent.change(screen.getByLabelText('Decision rationale'), {
      target: { value: 'The editor reviewed the available evidence.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Prepare decision record' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Save decision to history' }));

    expect(await screen.findByText('Saved by editor account editor-t…')).toBeTruthy();
    expect(mockToast.success).toHaveBeenCalledWith(
      'This decision was already saved. The existing history entry has been restored.',
    );
    expect(mock.getDecisionInsertCalls()).toBe(1);
  });

  it('invalidates a prepared decision when its evidence-readiness context changes', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);
    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Stale evidence context test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Ethiopian Orthodox study book' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Stale evidence context test' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Evidence readiness'), { target: { value: 'adequate' } });
    fireEvent.change(screen.getByLabelText('Decision rationale'), {
      target: { value: 'The editor reviewed the available evidence.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Prepare decision record' }));
    expect(await screen.findByRole('button', { name: 'Save decision to history' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Evidence readiness'), { target: { value: 'insufficient' } });
    expect(screen.queryByRole('button', { name: 'Save decision to history' })).toBeNull();
    expect(mock.getDecisionInsertCalls()).toBe(0);
  });

  it('keeps the prepared decision available after a transient save failure', async () => {
    const options: { decisionInsertError?: QueryError } = {
      decisionInsertError: { message: 'Temporary database connection failure', code: '08006' },
    };
    const mock = createQueryClient(options);
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);
    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Decision retry test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Ethiopian Orthodox study book' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Decision retry test' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Evidence readiness'), { target: { value: 'adequate' } });
    fireEvent.change(screen.getByLabelText('Decision rationale'), {
      target: { value: 'The editor reviewed the available evidence.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Prepare decision record' }));
    const saveButton = await screen.findByRole('button', { name: 'Save decision to history' });
    fireEvent.click(saveButton);

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith('Temporary database connection failure');
      expect(screen.getByRole('button', { name: 'Save decision to history' })).toBeTruthy();
    });
    expect(mock.getDecisionInsertCalls()).toBe(1);

    options.decisionInsertError = undefined;
    fireEvent.click(screen.getByRole('button', { name: 'Save decision to history' }));
    expect(await screen.findByText('Saved by editor account editor-t…')).toBeTruthy();
    expect(mock.getDecisionInsertCalls()).toBe(2);
  });

  it('retains an unsaved decision draft when database authorization denies the insert', async () => {
    const mock = createQueryClient({
      decisionInsertError: { message: 'new row violates row-level security policy', code: '42501' },
    });
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);
    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Decision authorization test' } });
    fireEvent.change(screen.getByLabelText(/Topic/), { target: { value: 'Ethiopian Orthodox study book' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));
    expect(await screen.findByRole('heading', { name: 'Decision authorization test' })).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Evidence readiness'), { target: { value: 'adequate' } });
    fireEvent.change(screen.getByLabelText('Decision rationale'), {
      target: { value: 'The editor reviewed the available evidence.' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Prepare decision record' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Save decision to history' }));

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith('new row violates row-level security policy');
      expect(screen.getByRole('button', { name: 'Save decision to history' })).toBeTruthy();
    });
    expect(screen.getByText('No saved decisions for this project yet.')).toBeTruthy();
    expect(mock.getDecisionInsertCalls()).toBe(1);
  });

  it('runs the full manual-first workspace flow for all six catalog types and reloads saved state', async () => {
    const contentTypes = [
      'blog_article',
      'merchandise',
      'book',
      'ebook',
      'digital_download',
      'collection_category',
    ] as const;

    for (const contentType of contentTypes) {
      const mock = createQueryClient();
      mockCreateClient.mockReturnValue(mock.client);

      const firstView = render(<SeoResearchWorkspace />);
      fireEvent.change(screen.getByLabelText(/Project name/), {
        target: { value: `Acceptance ${contentType}` },
      });
      fireEvent.change(screen.getByLabelText(/Topic/), {
        target: { value: 'best Ethiopian Orthodox study books' },
      });
      fireEvent.change(screen.getByLabelText(/Content type/), { target: { value: contentType } });
      fireEvent.click(screen.getByRole('button', { name: /Create project/ }));

      expect(await screen.findByRole('heading', { name: `Acceptance ${contentType}` })).toBeTruthy();
      expect(await screen.findByRole('heading', { name: 'Search intent & pre-writing decision' })).toBeTruthy();
      expect(screen.getByText('commercial investigation')).toBeTruthy();
      expect(screen.getByText('Content-type fit: aligned')).toBeTruthy();
      expect(screen.getByText(/not a live SERP result/)).toBeTruthy();

      fireEvent.change(screen.getByLabelText('Evidence readiness'), { target: { value: 'adequate' } });
      fireEvent.change(screen.getByLabelText('Decision rationale'), {
        target: { value: `Editor-reviewed decision for ${contentType}.` },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Prepare decision record' }));
      fireEvent.click(await screen.findByRole('button', { name: 'Save decision to history' }));

      expect(await screen.findByText('Saved by editor account editor-t…')).toBeTruthy();
      expect(mock.getLastDecisionPayload()).toMatchObject({
        project_id: 'project-test-1',
        project_snapshot: { content_type: contentType },
        intent: 'commercial-investigation',
        evidence_readiness: 'adequate',
      });

      fireEvent.change(screen.getByLabelText('Related term'), {
        target: { value: `Manual candidate for ${contentType}` },
      });
      fireEvent.click(screen.getByRole('button', { name: 'Add candidate' }));
      expect(await screen.findByText(`Manual candidate for ${contentType}`)).toBeTruthy();
      expect(mock.getCandidateInsertCalls()).toBe(1);
      expect(mock.getLastCandidatePayload()).toMatchObject({
        project_id: 'project-test-1',
        candidate_type: 'related_term',
        candidate_text: `Manual candidate for ${contentType}`,
        source_type: 'editor_entered',
        verification_status: 'unverified',
      });

      firstView.unmount();
      mockCreateClient.mockReturnValue(mock.client);
      const refreshedView = render(<SeoResearchWorkspace />);
      expect(await screen.findByRole('heading', { name: `Acceptance ${contentType}` })).toBeTruthy();
      expect(await screen.findByText(`Editor-reviewed decision for ${contentType}.`)).toBeTruthy();
      expect(await screen.findByText(`Manual candidate for ${contentType}`)).toBeTruthy();
      refreshedView.unmount();
    }
  }, 20000);

  it('persists an explicit target market and tablet device in the shared project scope', async () => {
    const mock = createQueryClient();
    mockCreateClient.mockReturnValue(mock.client);

    render(<SeoResearchWorkspace />);
    fireEvent.change(screen.getByLabelText(/Project name/), { target: { value: 'Shared context test' } });
    fireEvent.change(screen.getByLabelText(/^Topic/), { target: { value: 'Orthodox study book' } });
    fireEvent.change(screen.getByLabelText(/Target market/), { target: { value: 'United States' } });
    fireEvent.change(screen.getByLabelText(/Device focus/), { target: { value: 'tablet' } });
    fireEvent.click(screen.getByRole('button', { name: /Create project/ }));

    expect(await screen.findByRole('heading', { name: 'Shared context test' })).toBeTruthy();
    expect(await screen.findByRole('heading', { name: 'Shared search context' })).toBeTruthy();
    const contextRegion = screen.getByRole('region', { name: 'Shared search context' });
    expect(within(contextRegion).getByRole('status').textContent).toBe('Scope ready');
    expect(within(contextRegion).getByText('Orthodox study book')).toBeTruthy();
    expect(within(contextRegion).getByText('United States')).toBeTruthy();
    expect(within(contextRegion).getByText('tablet')).toBeTruthy();
    expect(within(contextRegion).getByText(/not verified SERP observations/)).toBeTruthy();
    expect(mock.getInsertedProjects()[0]).toMatchObject({
      target_market: 'United States',
      device: 'tablet',
    });

    fireEvent.click(screen.getByRole('button', { name: /Edit project/ }));
    const marketInputs = screen.getAllByLabelText(/Target market/);
    const deviceInputs = screen.getAllByLabelText(/Device focus/);
    const editMarketInput = marketInputs[marketInputs.length - 1];
    const editDeviceInput = deviceInputs[deviceInputs.length - 1];
    if (!editMarketInput || !editDeviceInput) {
      throw new Error('Expected project edit market and device inputs.');
    }
    fireEvent.change(editMarketInput, { target: { value: 'Ethiopia' } });
    fireEvent.change(editDeviceInput, { target: { value: 'mobile' } });
    fireEvent.click(screen.getByRole('button', { name: /Save project changes/ }));

    expect(await within(contextRegion).findByText('Ethiopia')).toBeTruthy();
    expect(within(contextRegion).getByText('mobile')).toBeTruthy();
    expect(mock.getLastProjectUpdate()).toMatchObject({
      target_market: 'Ethiopia',
      device: 'mobile',
    });
  });

});
