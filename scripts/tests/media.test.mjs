import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { promisify } from 'node:util';
import test from 'node:test';
import { setTimeout as delay } from 'node:timers/promises';

import { GET as health } from '../../src/app/api/healthz/route.ts';
import { createSegmentFetcher } from '../../src/lib/download/segment-fetch.ts';
import { segmentProxyResponse, segmentRequestHeaders } from '../../src/lib/media/segment-proxy.ts';

const fullSize = 2 * 1024 * 1024;
const data = new Uint8Array(fullSize).map((_, index) => (index + Math.floor(index / 65536)) % 251);
const segmentUrl = 'https://fixture.example/segment.ts';

function serve(range) {
  if (!range) return new Response(data, { headers: { 'Accept-Ranges': 'bytes' } });
  const [, first, last] = /^bytes=(\d+)-(\d+)$/.exec(range);
  return new Response(data.subarray(Number(first), Number(last) + 1), {
    status: 206,
    headers: { 'Content-Range': `bytes ${first}-${last}/${data.length}`, ETag: '"fixture-v1"' },
  });
}

test('passes Range and If-Range without forwarding cookies', () => {
  const headers = segmentRequestHeaders(new Headers({ Range: 'bytes=0-0', 'If-Range': '"v1"', Cookie: ['demo', 'example'].join('=') }), 'fixture');
  assert.equal(headers.get('Range'), 'bytes=0-0');
  assert.equal(headers.get('If-Range'), '"v1"');
  assert.equal(headers.get('Cookie'), null);
  assert.equal(headers.get('Accept-Encoding'), 'identity');
});

test('keeps 206/body/Content-Range and avoids shared caching', async () => {
  const upstream = new Response(Uint8Array.of(42), { status: 206, headers: {
    'Accept-Ranges': 'bytes', 'Content-Range': 'bytes 0-0/10', 'Content-Length': '1',
  } });
  const response = await segmentProxyResponse(upstream, true);
  assert.equal(response.status, 206);
  assert.equal(response.headers.get('Content-Range'), 'bytes 0-0/10');
  assert.equal(response.headers.get('Content-Length'), '1');
  assert.match(response.headers.get('Cache-Control'), /no-store/);
  assert.deepEqual(await response.bytes(), Uint8Array.of(42));
});

test('passes 416 range length and cancels unused error body', async () => {
  let cancelled = false;
  const upstream = new Response(new ReadableStream({ cancel: () => { cancelled = true; } }), {
    status: 416, headers: { 'Content-Range': 'bytes */10' },
  });
  const response = await segmentProxyResponse(upstream, true);
  assert.equal(response.status, 416);
  assert.equal(response.headers.get('Content-Range'), 'bytes */10');
  assert.equal(response.body, null);
  assert.equal(cancelled, true);
});

test('200 fallback does not invent range support and its stream can be cancelled', async () => {
  let cancelled = false;
  const upstream = new Response(new ReadableStream({ cancel: () => { cancelled = true; } }));
  const response = await segmentProxyResponse(upstream, true);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Accept-Ranges'), null);
  await response.body.cancel();
  assert.equal(cancelled, true);
});

test('small and unknown segments make only one ordinary request each', async () => {
  const seen = [];
  const download = createSegmentFetcher(6, async (_url, { headers }) => {
    seen.push(headers.get('Range'));
    return new Response(Uint8Array.of(1, 2, 3), { headers: { 'Accept-Ranges': 'bytes' } });
  });
  await download(segmentUrl);
  await download(segmentUrl);
  assert.deepEqual(seen, [null, null]);
});

test('large source splits within one task-wide budget including response bodies', async () => {
  let active = 0;
  let peak = 0;
  const seen = [];
  const download = createSegmentFetcher(3, async (_url, { headers }) => {
    const range = headers.get('Range');
    seen.push([range, headers.get('If-Range')]);
    const ready = serve(range);
    const content = await ready.bytes();
    peak = Math.max(peak, ++active);
    return new Response(new ReadableStream({ async pull(controller) {
      await delay(5);
      active--;
      controller.enqueue(content);
      controller.close();
    } }), { status: ready.status, headers: ready.headers });
  });
  await download(segmentUrl);
  const parts = await Promise.all(Array.from({ length: 6 }, (_, i) => download(`${segmentUrl}?n=${i}`)));
  for (const part of parts) assert.deepEqual(new Uint8Array(part), data);
  assert.equal(peak, 3);
  assert.equal(seen.filter(([range]) => range === 'bytes=0-0').length, 6);
  assert.ok(seen.some(([range, tag]) => range === 'bytes=0-1048575' && tag === '"fixture-v1"'));
});

test('uses probe 200 once, without a duplicate GET', async () => {
  const seen = [];
  const download = createSegmentFetcher(2, async (_url, { headers }) => {
    seen.push(headers.get('Range'));
    return serve(null);
  });
  await download(segmentUrl);
  await download(segmentUrl);
  await download(segmentUrl);
  assert.deepEqual(seen, [null, 'bytes=0-0', null]);
});

test('malformed split aborts remaining requests then falls back to one whole segment', async () => {
  let siblingAborted = false;
  let wholeRequests = 0;
  const download = createSegmentFetcher(2, async (_url, { headers, signal }) => {
    const range = headers.get('Range');
    if (range === null) {
      if (++wholeRequests === 2) assert.ok(siblingAborted);
      return serve(null);
    }
    if (range === 'bytes=0-0') return serve(range);
    if (range === 'bytes=0-1048575') return new Response(null, {
      status: 206, headers: { 'Content-Range': 'bytes 1-1048576/2097152' },
    });
    return new Promise((_resolve, reject) => signal.addEventListener('abort', () => {
      siblingAborted = true;
      reject(signal.reason);
    }, { once: true }));
  });
  await download(segmentUrl);
  assert.deepEqual(new Uint8Array(await download(segmentUrl)), data);
  assert.equal(wholeRequests, 2);
});

test('explicit HLS BYTERANGE rejects full responses and truncated data', async () => {
  const options = { range: { offset: 20, length: 3 } };
  const download = createSegmentFetcher(2, async (_url, { headers }) => {
    assert.equal(headers.get('Range'), 'bytes=20-22');
    return serve(null);
  });
  await assert.rejects(download(segmentUrl, options), /Content-Range/);
  const truncated = createSegmentFetcher(2, async () => new Response(Uint8Array.of(42), {
    status: 206, headers: { 'Content-Range': 'bytes 20-22/100' },
  }));
  await assert.rejects(truncated(segmentUrl, options), /片段长度|分片长度/);
});

test('cancelling a queued request releases no extra network request', async () => {
  const aborter = new AbortController();
  let release;
  let requests = 0;
  const download = createSegmentFetcher(1, async () => {
    requests++;
    await new Promise((resolve) => { release = resolve; });
    return new Response(Uint8Array.of(1));
  });
  const first = download(segmentUrl);
  const second = download(segmentUrl, { signal: aborter.signal });
  aborter.abort();
  await assert.rejects(second, { name: 'AbortError' });
  release();
  await first;
  assert.equal(requests, 1);
});

test('liveness does not need credentials, storage, or a cache', async () => {
  const response = health();
  assert.deepEqual(await response.json(), { ok: true });
  assert.equal(response.headers.get('Cache-Control'), 'no-store');
});

test('deployment smoke checker exercises health and confirms a real 1-byte HTTP response', async (t) => {
  const sample = 'https://fixture.example/sample.ts';
  const server = createServer(async (request, res) => {
    const url = new URL(request.url, 'http://localhost');
    let response;
    if (url.pathname === '/api/healthz') {
      response = health();
    } else if (url.pathname === '/api/proxy/segment' && url.searchParams.get('url') === sample &&
        request.headers.range === 'bytes=0-0') {
      response = await segmentProxyResponse(serve(request.headers.range), true);
    } else {
      response = new Response(null, { status: 400 });
    }
    res.writeHead(response.status, Object.fromEntries(response.headers));
    res.end(Buffer.from(await response.arrayBuffer()));
  });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise((resolve) => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;
  const run = promisify(execFile);
  const args = ['scripts/deploy-smoke.mjs', base];
  const { stdout } = await run(process.execPath, [...args, sample], { timeout: 5000 });
  assert.match(stdout, /liveness/);
  assert.match(stdout, /HTTP 206, valid Content-Range, one byte/);
  await assert.rejects(run(process.execPath, [...args, `${sample}?bad`], { timeout: 5000 }), /Range check failed/);
});
