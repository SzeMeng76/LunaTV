const PROXY_HEADERS = [
  'Content-Type', 'Content-Range', 'Accept-Ranges', 'ETag', 'Last-Modified', 'Retry-After',
];

export function segmentCorsHeaders() {
  return new Headers({
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
    'Access-Control-Allow-Headers': 'Range, If-Range, Content-Type',
    'Access-Control-Expose-Headers': 'Content-Length, Content-Range, Accept-Ranges, ETag, Last-Modified, Retry-After',
  });
}

export function segmentRequestHeaders(incoming: Headers, userAgent: string) {
  const headers = new Headers({
    'User-Agent': userAgent,
    'Accept': 'video/mp2t, video/*, */*',
    'Accept-Encoding': 'identity',
  });
  const range = incoming.get('Range');
  if (range) {
    headers.set('Range', range);
    const ifRange = incoming.get('If-Range');
    if (ifRange) headers.set('If-Range', ifRange);
  }
  return headers;
}

export async function segmentProxyResponse(upstream: Response, rangedRequest: boolean) {
  const headers = segmentCorsHeaders();
  for (const key of PROXY_HEADERS) {
    const value = upstream.headers.get(key);
    if (value !== null) headers.set(key, value);
  }
  if (upstream.ok && !headers.has('Content-Type')) headers.set('Content-Type', 'video/mp2t');
  // Fetch may have decoded a compressed body, in which case the upstream
  // Content-Length no longer matches the bytestream sent to the browser.
  const encoding = upstream.headers.get('Content-Encoding');
  const length = upstream.headers.get('Content-Length');
  if (upstream.ok && length !== null && (!encoding || encoding === 'identity')) {
    headers.set('Content-Length', length);
  }
  // Only normal, successful full responses may be reused by this browser.
  // Partial and error responses must stay out of both browser and shared caches.
  const policy = upstream.headers.get('Cache-Control');
  let cache = 'private, no-store';
  if (upstream.status === 200 && !rangedRequest) {
    if (!policy) cache = 'private, max-age=300';
    else if (!/no-store|no-cache|private/i.test(policy)) {
      const maxAge = /(?:^|,)\s*max-age\s*=\s*(\d+)\s*(?:,|$)/i.exec(policy);
      if (maxAge) cache = `private, max-age=${Math.min(300, Number(maxAge[1]))}, must-revalidate`;
    }
  }
  headers.set('Cache-Control', cache);
  if (!upstream.ok) {
    await upstream.body?.cancel().catch(() => undefined);
    headers.delete('Content-Type');
    if (upstream.status === 416) return new Response(null, { status: 416, headers });
    return Response.json({ error: `Failed to fetch segment: ${upstream.status}` }, {
      status: upstream.status >= 400 ? upstream.status : 502, headers,
    });
  }
  // Passing the stream through preserves backpressure and propagates cancellation.
  return new Response(upstream.body, { status: upstream.status, headers });
}
