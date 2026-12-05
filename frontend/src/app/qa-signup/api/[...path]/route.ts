import { isRegistrationQaPreview } from '@/lib/qaPreview';

const responseHeaders = {
  'Cache-Control': 'no-store',
  'X-Robots-Tag': 'noindex, nofollow',
  'X-MyHelper-Synthetic-API': '1',
};

function isFixtureRequest(request: Request, path: string): boolean {
  return isRegistrationQaPreview() && new URL(request.url).pathname === '/qa-signup/api' + path;
}

export function GET(request: Request): Response {
  if (!isFixtureRequest(request, '/auth/care-needs')) return new Response(null, { status: 404 });

  return Response.json({
    success: true,
    data: [{ id: 1, key: 'synthetic', labelDe: 'Test-Fähigkeit' }],
  }, { headers: responseHeaders });
}

export async function POST(request: Request): Promise<Response> {
  if (!isFixtureRequest(request, '/auth/register')) return new Response(null, { status: 404 });
  if (request.headers.get('origin') !== new URL(request.url).origin) {
    return new Response(null, { status: 403, headers: responseHeaders });
  }

  const length = Number(request.headers.get('content-length'));
  if (!Number.isSafeInteger(length) || length < 1 || length > 8192) {
    return new Response(null, { status: 400, headers: responseHeaders });
  }

  const payload: unknown = await request.json().catch(() => null);
  if (typeof payload !== 'object' || payload === null || !('email' in payload) ||
      typeof payload.email !== 'string' || !/^meta-preview-[a-z0-9-]+@example\.test$/.test(payload.email)) {
    return Response.json({ success: false }, { status: 400, headers: responseHeaders });
  }

  // Deliberately do not persist data, send email, or contact any other service.
  return Response.json({ success: true }, { status: 201, headers: responseHeaders });
}
