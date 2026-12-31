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
});

test('admins can enter the same editorial research workspace', async ({ page }) => {
  await signIn(page, 'seo-admin@hageez-e2e.invalid');
  await page.goto('/admin/seo-research');
  await expect(page.getByRole('heading', { name: 'Unified SEO & AI-Search Research' })).toBeVisible();
});
