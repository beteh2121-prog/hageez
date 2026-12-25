import { b2Request, type B2StorageAccount } from '../src/lib/backblaze-b2';

interface Env {
  B2_PRIMARY_KEY_ID: string;
  B2_PRIMARY_APPLICATION_KEY: string;
  B2_SMOKE_TEST_TOKEN: string;
  B2_SMOKE_TEST_ENABLED?: string;
}

const account: B2StorageAccount = {
  id: 'isolated-smoke-test',
  alias: 'primary',
  bucket_name: 'hageez-blog-media-primary',
  endpoint_url: 'https://s3.us-east-005.backblazeb2.com',
  region: 'us-east-005',
};

const PREFIX = 'hageez-smoke-tests/';
const PROBE = 'HaGeez B2 connectivity check. This is a disposable plain-text test object.\n';
const encoder = new TextEncoder();

function json(body: unknown, status = 200): Response {
  return Response.json(body, {
    status,
    headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' },
  });
}

function authorized(request: Request, env: Env): boolean {
  const supplied = request.headers.get('authorization');
  if (!env.B2_SMOKE_TEST_TOKEN || !supplied?.startsWith('Bearer ')) return false;
  const actual = supplied.slice(7);
  // Compare fixed-length UTF-8 buffers without an early-exit string comparison.
  const expectedBytes = encoder.encode(env.B2_SMOKE_TEST_TOKEN);
  const actualBytes = encoder.encode(actual);
  if (expectedBytes.length !== actualBytes.length) return false;
  let difference = 0;
  for (let index = 0; index < expectedBytes.length; index += 1) {
    difference |= expectedBytes[index]! ^ actualBytes[index]!;
  }
  return difference === 0;
}

function validId(value: string | undefined): value is string {
  return !!value && /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // The deployed diagnostic remains inert until cleanup and lifecycle controls
    // have been verified and an operator explicitly enables it in Worker secrets.
    if (env.B2_SMOKE_TEST_ENABLED !== 'true') {
      return json({ error: 'B2 diagnostic is disabled pending object-cleanup safeguards.' }, 503);
    }
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 405, headers: { Allow: 'GET, POST' } });
    }
    if (request.method !== 'GET' && request.method !== 'POST') {
      return new Response('Method not allowed', { status: 405, headers: { Allow: 'GET, POST' } });
    }
    if (!authorized(request, env)) return json({ error: 'Unauthorized' }, 401);

    const url = new URL(request.url);
    if (request.method === 'POST' && url.pathname === '/write') {
      // The client cannot choose the object key or payload. This prevents this
      // diagnostic endpoint from becoming a general-purpose B2 upload proxy.
      const id = crypto.randomUUID();
      const key = `${PREFIX}${id}.txt`;
      let upstream: Response;
      try {
        upstream = await b2Request(
          env as unknown as Record<string, unknown>,
          account,
          'PUT',
          key,
          encoder.encode(PROBE),
          'text/plain'
        );
      } catch {
        return json({ error: 'B2 request could not be completed. Check Worker secret bindings and configuration.' }, 502);
      }
      if (!upstream.ok) {
        return json({ error: `B2 rejected the test write (HTTP ${upstream.status}).` }, 502);
      }
      return json({
        success: true,
        id,
        objectKey: key,
        bytesWritten: encoder.encode(PROBE).byteLength,
        note: 'Keep this ID for the matching read test. The test object is not automatically deleted.',
      }, 201);
    }

    const match = url.pathname.match(/^\/read\/([0-9a-f-]+)$/i);
    if (request.method === 'GET' && match && validId(match[1])) {
      let upstream: Response;
      try {
        upstream = await b2Request(
          env as unknown as Record<string, unknown>,
          account,
          'GET',
          `${PREFIX}${match[1]}.txt`
        );
      } catch {
        return json({ error: 'B2 read request could not be completed.' }, 502);
      }
      if (upstream.status === 404) return json({ error: 'Test object not found.' }, 404);
      if (!upstream.ok) return json({ error: `B2 read failed (HTTP ${upstream.status}).` }, 502);
      const body = await upstream.text();
      if (body !== PROBE) return json({ error: 'B2 returned content that did not match the test payload.' }, 502);
      return json({ success: true, verified: true, id: match[1], bytesRead: encoder.encode(body).byteLength });
    }

    return json({ error: 'Not found' }, 404);
  },
};
