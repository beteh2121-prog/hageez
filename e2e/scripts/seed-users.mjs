import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const password = process.env.E2E_TEST_PASSWORD;

if (!url || !serviceRoleKey || !password) {
  throw new Error('Local Supabase URL, service-role key, and E2E_TEST_PASSWORD are required.');
}

const supabase = createClient(url, serviceRoleKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const accounts = [
  { email: 'seo-editor@hageez-e2e.invalid', role: 'editor', fullName: 'SEO E2E Editor' },
  { email: 'seo-editor-secondary@hageez-e2e.invalid', role: 'editor', fullName: 'SEO E2E Second Editor' },
  { email: 'seo-admin@hageez-e2e.invalid', role: 'admin', fullName: 'SEO E2E Admin' },
  { email: 'seo-customer@hageez-e2e.invalid', role: 'customer', fullName: 'SEO E2E Customer' },
];

const { data: listed, error: listError } = await supabase.auth.admin.listUsers({
  page: 1,
  perPage: 1000,
});
if (listError) throw listError;

for (const account of accounts) {
  const existing = listed.users.find((user) => user.email === account.email);
  const userResult = existing
    ? await supabase.auth.admin.updateUserById(existing.id, {
        password,
        email_confirm: true,
        user_metadata: { full_name: account.fullName },
      })
    : await supabase.auth.admin.createUser({
        email: account.email,
        password,
        email_confirm: true,
        user_metadata: { full_name: account.fullName },
      });

  if (userResult.error || !userResult.data.user) {
    throw userResult.error ?? new Error(`Could not create local E2E user: ${account.email}`);
  }

  const { error: profileError } = await supabase.from('profiles').upsert({
    id: userResult.data.user.id,
    email: account.email,
    full_name: account.fullName,
    role: account.role,
  }, { onConflict: 'id' });

  if (profileError) throw profileError;
}

console.log('Created local-only editor, admin, and customer E2E accounts.');
