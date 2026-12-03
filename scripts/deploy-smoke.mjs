const [site, segment] = process.argv.slice(2);
if (!site) {
  console.error('Usage: node scripts/deploy-smoke.mjs <site-url> [public-range-test-segment-url]');
  process.exit(2);
}

function httpUrl(input) {
  const url = new URL(input);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password) {
    throw new Error('Use an HTTP(S) URL without embedded credentials');
  }
  return url;
}

async function request(url, headers = {}) {
  return fetch(url, { headers, signal: AbortSignal.timeout(10000), redirect: 'manual' });
}

try {
  const base = httpUrl(site);
  const health = await request(new URL('/api/healthz', base));
  if (health.status !== 200 || (await health.json()).ok !== true) {
    throw new Error(`Health check failed (HTTP ${health.status})`);
  }
  console.log('OK: /api/healthz (liveness)');
  if (segment) {
    const url = new URL('/api/proxy/segment', base);
    url.searchParams.set('url', httpUrl(segment).href);
    const response = await request(url, { Range: 'bytes=0-0' });
    const contentRange = response.headers.get('Content-Range');
    if (response.status !== 206 || !/^bytes 0-0\/[1-9]\d*$/.test(contentRange ?? '')) {
      await response.body?.cancel().catch(() => undefined);
      throw new Error(`Range check failed (HTTP ${response.status}; expected 206 and bytes 0-0/<total>)`);
    }
    // Guard against accidentally downloading a large response or a misbehaving proxy.
    const reader = response.body?.getReader();
    let bytes = 0;
    if (reader) {
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.length;
          if (bytes > 1) throw new Error('Range check returned more than one byte');
        }
      } finally {
        await reader.cancel().catch(() => undefined);
        reader.releaseLock();
      }
    }
    if (bytes !== 1) throw new Error('Range check did not return exactly one byte');
    console.log('OK: /api/proxy/segment (HTTP 206, valid Content-Range, one byte)');
  }
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
