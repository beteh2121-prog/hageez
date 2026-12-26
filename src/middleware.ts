import { createServerClient, type CookieOptions } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';
import { getSupabaseAnonKey, getSupabaseUrl } from '@/lib/supabase/env';
import { DEFAULT_CURRENCY, isKnownCurrency, isStoreCurrency } from '@/lib/fourthwall/routes';

const PRODUCT_URL = /^\/([A-Za-z]{3})\/product\/([^/]+)\/?$/;

export async function middleware(request: NextRequest) {
  // Temporary diagnostic endpoint: proves the Worker and middleware execute
  // without entering the OpenNext request renderer.
  if (
    request.nextUrl.pathname === '/__worker-health' &&
    request.headers.get('x-worker-health-check') === 'hageez'
  ) {
    return NextResponse.json(
      { ok: true, layer: 'middleware' },
      { headers: { 'Cache-Control': 'no-store' } }
    );
  }

  // Temporary production probe: bypass all middleware work only for an explicit diagnostic request.
  if (request.headers.get('x-middleware-render-diagnostic') === 'bypass') {
    return NextResponse.next({ request });
  }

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

  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    getSupabaseUrl(),
    getSupabaseAnonKey(),
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options: CookieOptions }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) => {
            response.cookies.set(name, value, options);
          });
        },
      },
    }
  );

  await supabase.auth.getSession();

  const redirectWithCookies = (url: URL) => {
    const redirectResponse = NextResponse.redirect(url);
    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }
    return redirectResponse;
  };

  const isAdminRoute = request.nextUrl.pathname.startsWith('/admin');

  if (isAdminRoute) {
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return redirectWithCookies(new URL('/login', request.url));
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
