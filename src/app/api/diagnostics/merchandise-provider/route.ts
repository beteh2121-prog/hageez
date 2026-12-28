import { NextResponse } from 'next/server';
import { createStaticClient } from '@/lib/supabase/static';
import { fetchFourthwallProductBySlug } from '@/lib/fourthwall/client';

export const dynamic = 'force-dynamic';

// This endpoint isolates the two primary merchandise data providers. It is
// intentionally restricted to the existing CRON_SECRET and returns only
// provider outcome/timing metadata — never product rows, payloads, or tokens.
const INCIDENT_SLUG = '2017-2nd-quarter-construction-works-only-direct-cost';

export async function GET(request: Request): Promise<NextResponse> {
  const secret = process.env.MERCH_DIAGNOSTIC_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return new NextResponse(null, { status: 404 });
  }

  const mode = new URL(request.url).searchParams.get('provider');
  if (mode !== 'fourthwall' && mode !== 'supabase') {
    return NextResponse.json({ error: 'Unsupported provider mode.' }, { status: 400 });
  }

  const startedAt = Date.now();

  if (mode === 'fourthwall') {
    try {
      const product = await fetchFourthwallProductBySlug(INCIDENT_SLUG, 'USD');
      return NextResponse.json({
        provider: mode,
        outcome: product ? 'found' : 'not-found-or-client-error',
        elapsedMs: Date.now() - startedAt,
      });
    } catch (error) {
      return NextResponse.json({
        provider: mode,
        outcome: 'threw',
        errorName: error instanceof Error ? error.name : 'UnknownError',
        elapsedMs: Date.now() - startedAt,
      }, { status: 502 });
    }
  }

  try {
    const supabase = createStaticClient();
    const { data, error } = await supabase
      .from('merch')
      .select('id')
      .eq('slug', INCIDENT_SLUG)
      .eq('status', 'active')
      .maybeSingle();

    if (error) {
      return NextResponse.json({
        provider: mode,
        outcome: 'query-error',
        errorCode: error.code,
        elapsedMs: Date.now() - startedAt,
      }, { status: 502 });
    }

    return NextResponse.json({
      provider: mode,
      outcome: data ? 'found' : 'not-found',
      elapsedMs: Date.now() - startedAt,
    });
  } catch (error) {
    return NextResponse.json({
      provider: mode,
      outcome: 'threw',
      errorName: error instanceof Error ? error.name : 'UnknownError',
      elapsedMs: Date.now() - startedAt,
    }, { status: 502 });
  }
}
