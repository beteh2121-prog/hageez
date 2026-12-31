import { beforeEach, describe, expect, it, vi } from 'vitest';

const { mockCreateClient, mockRedirect } = vi.hoisted(() => ({
  mockCreateClient: vi.fn(),
  mockRedirect: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: () => mockCreateClient(),
}));

vi.mock('next/navigation', () => ({
  redirect: (path: string) => mockRedirect(path),
}));

vi.mock('@/components/admin/AdminSidebar', () => ({
  default: () => null,
}));

import AdminLayout from './layout';

function createServerClient(options: {
  user?: { id: string; email?: string } | null;
  authError?: { message: string } | null;
  profile?: { role: string; email?: string } | null;
  profileError?: { message: string } | null;
}) {
  const profileQuery = {} as {
    select: ReturnType<typeof vi.fn>;
    eq: ReturnType<typeof vi.fn>;
    single: ReturnType<typeof vi.fn>;
  };
  profileQuery.select = vi.fn(() => profileQuery);
  profileQuery.eq = vi.fn(() => profileQuery);
  profileQuery.single = vi.fn(async () => ({
    data: options.profile ?? null,
    error: options.profileError ?? null,
  }));

  return {
    auth: {
      getUser: vi.fn(async () => ({
        data: { user: options.user ?? null },
        error: options.authError ?? null,
      })),
    },
    from: vi.fn(() => profileQuery),
  };
}

describe('admin layout authorization boundary', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockRedirect.mockImplementation((path: string) => {
      throw new Error(`redirect:${path}`);
    });
  });

  it('redirects unauthenticated visitors to login', async () => {
    mockCreateClient.mockReturnValue(createServerClient({ user: null }));

    await expect(AdminLayout({ children: 'protected content' })).rejects.toThrow('redirect:/login');
    expect(mockRedirect).toHaveBeenCalledWith('/login');
  });

  it('redirects when Supabase reports an authentication error', async () => {
    mockCreateClient.mockReturnValue(createServerClient({
      user: { id: 'user-1' },
      authError: { message: 'session error' },
    }));

    await expect(AdminLayout({ children: 'protected content' })).rejects.toThrow('redirect:/login');
    expect(mockRedirect).toHaveBeenCalledWith('/login');
  });

  it('redirects authenticated customers away from the admin area', async () => {
    mockCreateClient.mockReturnValue(createServerClient({
      user: { id: 'customer-1' },
      profile: { role: 'customer', email: 'customer@example.test' },
    }));

    await expect(AdminLayout({ children: 'protected content' })).rejects.toThrow('redirect:/');
    expect(mockRedirect).toHaveBeenCalledWith('/');
  });

  it('redirects when the profile cannot be verified', async () => {
    mockCreateClient.mockReturnValue(createServerClient({
      user: { id: 'editor-1' },
      profile: null,
      profileError: { message: 'profile unavailable' },
    }));

    await expect(AdminLayout({ children: 'protected content' })).rejects.toThrow('redirect:/');
    expect(mockRedirect).toHaveBeenCalledWith('/');
  });

  it.each(['editor', 'admin'])('allows the %s role through the admin layout', async (role) => {
    const client = createServerClient({
      user: { id: `${role}-1`, email: `${role}@example.test` },
      profile: { role, email: `${role}@example.test` },
    });
    mockCreateClient.mockReturnValue(client);

    const output = await AdminLayout({ children: 'protected content' });

    expect(mockRedirect).not.toHaveBeenCalled();
    expect(client.from).toHaveBeenCalledWith('profiles');
    expect(output).toBeTruthy();
  });
});
