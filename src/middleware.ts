import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseAnonKey, getSupabaseUrl } from '@/lib/supabase/env';
import { DEFAULT_CURRENCY, isKnownCurrency, isStoreCurrency } from '@/lib/fourthwall/routes';

const PRODUCT_URL = /^\/([A-Za-z]{3})\/product\/([^/]+)\/?$/;

export async function middleware(request: NextRequest) {
  // /eur/product/x → /EUR/product/x; a real but unsupported code (SEK…) → /USD/…
  // Redirects keep ?color=…&size=… intact.
  const productMatch = PRODUCT_URL.exec(request.nextUrl.pathname);
  const requestedCurrency = productMatch?.[1];
  if (productMatch && requestedCurrency && isKnownCurrency(requestedCurrency)) {
    const upper = requestedCurrency.toUpperCase();
    const target = isStoreCurrency(upper) ? upper : DEFAULT_CURRENCY;
    if (target !== requestedCurrency) {
      const url = request.nextUrl.clone();
      url.pathname = `/${target}/product/${productMatch[2]}`;
      return NextResponse.redirect(url, 308);
    }
  }

  const response = NextResponse.next({ request });

  const supabase = createServerClient(
    getSupabaseUrl(),
    getSupabaseAnonKey(),
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value;
        },
        set(name: string, value: string, options: CookieOptions) {
          response.cookies.set({ name, value, ...options });
        },
        remove(name: string, options: CookieOptions) {
          response.cookies.set({ name, value: '', ...options });
        },
      },
    }
  );

  // Refresh session cookies on requests as recommended by Supabase SSR.
  // getSession() is not trusted for authorization decisions below.
  await supabase.auth.getSession();

  // Preserve any refreshed auth cookies when an authorization redirect is returned.
  const redirectWithCookies = (url: URL) => {
    const redirectResponse = NextResponse.redirect(url);
    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }
    return redirectResponse;
  };

  const isAdminRoute = request.nextUrl.pathname.startsWith('/admin');

  if (isAdminRoute) {
    // getUser() validates the access token with Supabase Auth.
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      const loginUrl = new URL('/login', request.url);
      return redirectWithCookies(loginUrl);
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (profileError || !profile || (profile.role !== 'admin' && profile.role !== 'editor')) {
      return redirectWithCookies(new URL('/', request.url));
    }
  }

  return response;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico|.*\\.png$|.*\\.jpg$|.*\\.svg$).*)'],
};
