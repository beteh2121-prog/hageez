export const dynamic = 'force-dynamic';

export async function GET() {
  return Response.json(
    { ok: true, layer: 'app-route-handler' },
    { headers: { 'Cache-Control': 'no-store' } }
  );
}
