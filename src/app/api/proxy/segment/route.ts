import { getConfig } from '@/lib/config';
import { segmentCorsHeaders, segmentProxyResponse, segmentRequestHeaders } from '@/lib/media/segment-proxy';
import { fetchWithValidatedRedirects } from '@/lib/proxy-security';
import { DEFAULT_USER_AGENT } from '@/lib/user-agent';

export const runtime = 'nodejs';

export function OPTIONS() {
  return new Response(null, { status: 204, headers: segmentCorsHeaders() });
}

function fail(message: string, status: number) {
  return Response.json({ error: message }, { status, headers: segmentCorsHeaders() });
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const url = searchParams.get('url');
  const source = searchParams.get('moontv-source');
  if (!url) return fail('Missing url', 400);
  const range = request.headers.get('Range');
  // HLS and progressive media use a single byte range per request.
  if (range && !/^bytes=(?:\d+-\d*|-\d+)$/i.test(range)) return fail('Invalid Range header', 400);

  try {
    let ua = DEFAULT_USER_AGENT;
    if (source) {
      const config = await getConfig();
      const liveSource = config.LiveConfig?.find((entry) => entry.key === source);
      if (!liveSource) return fail('Source not found', 404);
      ua = liveSource.ua || ua;
    }

    const upstream = await fetchWithValidatedRedirects(url, {
      cache: 'no-store',
      signal: request.signal,
      headers: segmentRequestHeaders(request.headers, ua),
    }, { timeoutMs: 30000 });
    return segmentProxyResponse(upstream, Boolean(range));
  } catch (error) {
    if (error instanceof Error && (error.name === 'AbortError' || error.name === 'TimeoutError')) {
      return fail('Segment request timed out or was cancelled', 504);
    }
    return fail('Failed to fetch segment', 502);
  }
}
