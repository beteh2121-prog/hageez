import { expect, test, type Page } from '@playwright/test';

const password = process.env.E2E_TEST_PASSWORD ?? '';
if (!password) {
  throw new Error('E2E_TEST_PASSWORD must be set for local-only browser acceptance.');
}

async function signIn(page: Page, email: string) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign In' }).click();
  await expect(page).toHaveURL(/\/account\/?$/);
}

test('unauthenticated visitors are redirected away from the editorial workspace', async ({ page }) => {
  await page.goto('/admin/seo-research');
  await expect(page).toHaveURL(/\/login\/?$/);
});

test('customers cannot enter the SEO research workspace', async ({ page }) => {
  await signIn(page, 'seo-customer@hageez-e2e.invalid');
  await page.goto('/admin/seo-research');
  await expect.poll(() => new URL(page.url()).pathname).toBe('/');
});

test('editors can create, edit, and reload a persisted whole-catalog research project', async ({ page }) => {
  await signIn(page, 'seo-editor@hageez-e2e.invalid');
  await page.goto('/admin/seo-research');

  await expect(page.getByRole('heading', { name: 'Unified SEO & AI-Search Research' })).toBeVisible();

  const projectTitle = `Browser acceptance ${Date.now()}`;
  await page.getByLabel(/Project name/).first().fill(projectTitle);
  await page.getByLabel(/Content type/).first().selectOption('book');
  await page.getByLabel(/^Topic/).first().fill('Ethiopian Orthodox study resources');
  await page.getByLabel(/Primary keyword/).first().fill('Orthodox study book');
  await page.getByLabel(/Target market/).first().fill('United States');
  await page.getByLabel(/Device focus/).first().selectOption('tablet');
  await page.getByRole('button', { name: 'Create project' }).click();

  await expect(page.getByRole('heading', { name: projectTitle })).toBeVisible();

  await page.getByPlaceholder('https://example.com/source').fill('https://example.org/seo-e2e-source');
  await page.getByPlaceholder('Source title (optional)').fill('E2E evidence source');
  await page.getByPlaceholder('Publisher (optional)').fill('Example Research');
  await page.getByPlaceholder('Short evidence excerpt or notes (optional)')
    .fill('A manually captured source excerpt for browser acceptance.');
  await page.getByRole('button', { name: 'Save source' }).click();
  await expect(page.getByText('E2E evidence source')).toBeVisible();

  // Capture both manual related-term and question candidates with evidence provenance.
  await page.getByLabel('Candidate type').selectOption('related_term');
  await page.getByLabel('Related term').fill('Ethiopian Orthodox prayer books');
  await page.getByRole('button', { name: 'Add candidate' }).click();
  await expect(page.getByText('Ethiopian Orthodox prayer books', { exact: true })).toBeVisible();

  await page.getByLabel('Candidate type').selectOption('question');
  await page.getByLabel('Question').fill('What should readers know about Orthodox study books?');
  await page.getByLabel('Evidence URL').fill('https://example.org/orthodox-study-books');
  await page.getByLabel('Evidence title').fill('Orthodox study book reference');
  await page.getByRole('button', { name: 'Add candidate' }).click();
  await expect(page.getByText('What should readers know about Orthodox study books?', { exact: true })).toBeVisible();

  // Prepare and persist an explicit editor decision; this must not mutate or publish content.
  await page.getByLabel('Evidence readiness').selectOption('insufficient');
  await page.getByLabel('Decision rationale').fill('The available source material needs further review before writing.');
  await page.getByRole('button', { name: 'Prepare decision record' }).click();
  await expect(page.getByRole('status').filter({ hasText: 'Decision draft prepared' })).toBeVisible();
  await page.getByRole('button', { name: 'Save decision to history' }).click();
  await expect(page.locator('p').filter({ hasText: 'The available source material needs further review before writing.' })).toBeVisible();
  await expect(page.getByText('A manually captured source excerpt for browser acceptance.')).toBeVisible();

  await page.getByLabel('Search intent notes').fill('Readers are researching reliable study resources.');
  await page.getByLabel('Editor Confidence (brief)').selectOption('medium');
  await page.getByLabel('Recommended format').fill('Detailed book guide');
  await page.getByLabel('Unique angle / value').fill('Source-backed context and clear bibliographic facts.');
  await page.getByLabel(/Outline — one heading per line/).fill('Overview\nKey details\nReader questions');
  await page.getByRole('button', { name: 'Save brief' }).click();
  await expect(page.getByText('Content brief saved.')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: projectTitle })).toBeVisible();
  await expect(page.getByText('E2E evidence source')).toBeVisible();
  await expect(page.getByText('Ethiopian Orthodox prayer books', { exact: true })).toBeVisible();
  await expect(page.getByText('What should readers know about Orthodox study books?', { exact: true })).toBeVisible();
  await expect(page.locator('p').filter({ hasText: 'The available source material needs further review before writing.' })).toBeVisible();
  await expect(page.getByText('A manually captured source excerpt for browser acceptance.')).toBeVisible();
  await expect(page.getByLabel('Search intent notes')).toHaveValue(
    'Readers are researching reliable study resources.'
  );

  await page.getByRole('button', { name: 'Edit project' }).click();
  const editForm = page.locator('form').filter({
    has: page.getByRole('button', { name: 'Save project changes' }),
  });
  await editForm.getByLabel('Target market').fill('United Kingdom');
  await editForm.getByLabel('Device focus').selectOption('mobile');
  await editForm.getByRole('button', { name: 'Save project changes' }).click();

  await page.reload();
  await expect(page.getByRole('heading', { name: projectTitle })).toBeVisible();
  await page.getByRole('button', { name: 'Edit project' }).click();
  const reloadedEditForm = page.locator('form').filter({
    has: page.getByRole('button', { name: 'Save project changes' }),
  });
  await expect(reloadedEditForm.getByLabel('Target market')).toHaveValue('United Kingdom');
  await expect(reloadedEditForm.getByLabel('Device focus')).toHaveValue('mobile');

  // Exercise source lifecycle before using the source as metric provenance.
  await page.getByRole('button', { name: 'Edit', exact: true }).click();
  await page.getByPlaceholder('Source title', { exact: true }).fill('Edited E2E evidence source');
  await page.getByPlaceholder('Publisher', { exact: true }).fill('Verified Research Publisher');
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Edited E2E evidence source')).toBeVisible();

  // Capture a source-backed metric; the value is explicitly editor-entered as provider-reported.
  const metrics = page.getByRole('region', { name: 'Keyword metrics' });
  await metrics.getByLabel('Metric *').selectOption('search_volume');
  await metrics.getByLabel('Value status *').selectOption('provider-reported');
  await metrics.getByLabel('Numeric value *').fill('1200');
  await metrics.getByLabel('Unit *').fill('searches/month');
  await metrics.getByLabel('Metric device scope *').selectOption('mobile');
  await metrics.getByLabel('Evidence source *').selectOption({ label: 'Edited E2E evidence source' });
  await metrics.getByLabel('Provider name *').fill('Example Keyword Provider');
  await metrics.getByRole('button', { name: 'Save metric' }).click();
  await expect(metrics.getByText('1200 searches/month')).toBeVisible();
  await expect(metrics.getByRole('link', { name: 'Edited E2E evidence source', exact: true })).toBeVisible();

  // Capture and review a manual SERP observation under the saved project scope.
  const observations = page.getByRole('region', { name: 'SERP observations' });
  await observations.getByLabel('Capture device *').selectOption('mobile');
  await observations.getByLabel('Observed position *').fill('3');
  await observations.getByLabel('Result title *').fill('E2E observed search result');
  await observations.getByLabel('Result URL (optional)').fill('https://example.org/e2e-result');
  await observations.getByRole('button', { name: 'Save observation' }).click();
  // Assert the durable saved row rather than a transient toast that may auto-dismiss
  // while the browser is waiting for the database response.
  await expect(observations.getByText('3. E2E observed search result')).toBeVisible();
  await observations.getByRole('button', { name: 'Verify', exact: true }).click();
  await expect(observations.getByText('verified', { exact: true })).toBeVisible();

  // Metric provenance is snapshotted, so deleting the source must not erase the metric.
  page.once('dialog', (dialog) => dialog.accept());
  const sourceReferences = page.getByRole('heading', { name: 'Source references' }).locator('xpath=../..');
  await sourceReferences.getByRole('button', { name: 'Delete', exact: true }).click();
  await expect(sourceReferences.getByText('Edited E2E evidence source')).toHaveCount(0);
  // The decision keeps its own immutable excerpt snapshot after the live source is deleted.
  await expect(page.getByText('A manually captured source excerpt for browser acceptance.')).toBeVisible();
  await expect(metrics.getByText('1200 searches/month')).toBeVisible();
  await expect(metrics.getByText('Edited E2E evidence source', { exact: false })).toBeVisible();

  // Switch projects and prove project-scoped evidence is not leaked into another workspace.
  const secondProjectTitle = `Isolation target ${Date.now()}`;
  await page.getByLabel(/Project name/).first().fill(secondProjectTitle);
  await page.getByLabel(/Content type/).first().selectOption('digital_download');
  await page.getByLabel(/^Topic/).first().fill('Second project isolation fixture');
  await page.getByLabel(/Primary keyword/).first().fill('Second project keyword');
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByRole('heading', { name: secondProjectTitle })).toBeVisible();

  await expect(metrics.getByText('No keyword metrics have been recorded for this project.')).toBeVisible();
  await expect(observations.getByText('No SERP observations have been recorded for this project.')).toBeVisible();
  await expect(observations.getByText('3. E2E observed search result')).toHaveCount(0);
  await expect(page.getByText('Ethiopian Orthodox prayer books', { exact: true })).toHaveCount(0);
  await expect(page.getByText('What should readers know about Orthodox study books?', { exact: true })).toHaveCount(0);
  await expect(page.getByText('No saved decisions for this project yet.')).toBeVisible();
  await expect(page.getByLabel('Search intent notes')).toHaveValue('');

  // Add evidence to the second project so switching back proves sources are scoped too.
  await page.getByPlaceholder('https://example.com/source').fill('https://example.org/second-project-source');
  await page.getByPlaceholder('Source title (optional)').fill('Second project source');
  await page.getByRole('button', { name: 'Save source' }).click();
  await expect(page.getByText('Second project source')).toBeVisible();

  // Returning to the original project restores only its own saved evidence and brief.
  await page.getByRole('button', { name: new RegExp(projectTitle) }).click();
  await expect(page.getByRole('heading', { name: projectTitle })).toBeVisible();
  await expect(metrics.getByText('1200 searches/month')).toBeVisible();
  await expect(observations.getByText('3. E2E observed search result')).toBeVisible();
  await expect(page.getByText('Ethiopian Orthodox prayer books', { exact: true })).toBeVisible();
  await expect(page.getByText('What should readers know about Orthodox study books?', { exact: true })).toBeVisible();
  await expect(page.locator('p').filter({ hasText: 'The available source material needs further review before writing.' })).toBeVisible();
  await expect(page.getByLabel('Search intent notes')).toHaveValue(
    'Readers are researching reliable study resources.'
  );
  await expect(page.getByText('Second project source')).toHaveCount(0);
});

test('editorial workspace records are shared across authorized editor accounts', async ({ page }) => {
  await signIn(page, 'seo-editor@hageez-e2e.invalid');
  await page.goto('/admin/seo-research');

  const projectTitle = `Shared editorial project ${Date.now()}`;
  await page.getByLabel(/Project name/).first().fill(projectTitle);
  await page.getByLabel(/Content type/).first().selectOption('ebook');
  await page.getByLabel(/^Topic/).first().fill('Shared editorial access acceptance');
  await page.getByLabel(/Primary keyword/).first().fill('Shared editorial workspace');
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByRole('heading', { name: projectTitle })).toBeVisible();

  await page.getByPlaceholder('https://example.com/source').fill('https://example.org/shared-editor-source');
  await page.getByPlaceholder('Source title (optional)').fill('Shared editor evidence source');
  await page.getByRole('button', { name: 'Save source' }).click();
  await expect(page.getByText('Shared editor evidence source')).toBeVisible();

  await page.getByLabel('Search intent notes').fill('Shared editorial project brief.');
  await page.getByLabel('Recommended format').fill('eBook landing page');
  await page.getByRole('button', { name: 'Save brief' }).click();
  await expect(page.getByText('Content brief saved.')).toBeVisible();

  // The current RLS contract is a shared editorial workspace, not per-editor tenancy.
  // Clear the first user's browser session before authenticating the second seeded editor.
  await page.evaluate(() => window.localStorage.clear());
  await signIn(page, 'seo-editor-secondary@hageez-e2e.invalid');
  await page.goto('/admin/seo-research');

  await expect(page.getByRole('heading', { name: projectTitle })).toBeVisible();
  await expect(page.getByText('Shared editor evidence source')).toBeVisible();
  await expect(page.getByLabel('Search intent notes')).toHaveValue('Shared editorial project brief.');
  await expect(page.getByLabel('Recommended format')).toHaveValue('eBook landing page');
});

test('admins can create and persist a whole-catalog content brief in the editorial workspace', async ({ page }) => {
  await signIn(page, 'seo-admin@hageez-e2e.invalid');
  await page.goto('/admin/seo-research');
  await expect(page.getByRole('heading', { name: 'Unified SEO & AI-Search Research' })).toBeVisible();

  const projectTitle = `Admin browser acceptance ${Date.now()}`;
  await page.getByLabel(/Project name/).first().fill(projectTitle);
  await page.getByLabel(/Content type/).first().selectOption('collection_category');
  await page.getByLabel(/^Topic/).first().fill('Ethiopian Orthodox book collections');
  await page.getByLabel(/Primary keyword/).first().fill('Orthodox book collection');
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByRole('heading', { name: projectTitle })).toBeVisible();

  await page.getByLabel('Search intent notes').fill('Readers are comparing related book collections.');
  await page.getByLabel('Editor Confidence (brief)').selectOption('high');
  await page.getByLabel('Recommended format').fill('Collection landing page');
  await page.getByLabel('Unique angle / value').fill('A clearly organized collection with accurate item descriptions.');
  await page.getByLabel(/Outline — one heading per line/).fill('Collection overview\nHow to choose\nIncluded resources');
  await page.getByRole('button', { name: 'Save brief' }).click();
  await expect(page.getByText('Content brief saved.')).toBeVisible();

  await page.reload();
  await expect(page.getByRole('heading', { name: projectTitle })).toBeVisible();
  await expect(page.getByLabel('Search intent notes')).toHaveValue(
    'Readers are comparing related book collections.'
  );
  await expect(page.getByLabel('Editor Confidence (brief)')).toHaveValue('high');
  await expect(page.getByLabel('Recommended format')).toHaveValue('Collection landing page');
  await expect(page.getByLabel('Unique angle / value')).toHaveValue(
    'A clearly organized collection with accurate item descriptions.'
  );
  await expect(page.getByLabel(/Outline — one heading per line/)).toHaveValue(
    'Collection overview\nHow to choose\nIncluded resources'
  );
});
