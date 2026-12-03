export type ByteRange = { offset: number; length: number };

const SPLIT_THRESHOLD = 2 * 1024 * 1024;
const MAX_PROFILES = 64;
const MAX_SPLIT_SIZE = 32 * 1024 * 1024;

function reason(signal?: AbortSignal) {
  return signal?.reason ?? new DOMException('Download cancelled', 'AbortError');
}

function throwIfAborted(signal?: AbortSignal) {
  if (signal?.aborted) throw reason(signal);
}

// Avoid requiring AbortSignal.any()/timeout() in older mobile browsers.
function forwardAbort(signal: AbortSignal | undefined, target: AbortController) {
  if (!signal) return () => {};
  const abort = () => target.abort(reason(signal));
  if (signal.aborted) abort();
  else signal.addEventListener('abort', abort, { once: true });
  return () => signal.removeEventListener('abort', abort);
}

// Each permit spans both the headers and the body. No download holds a permit
// while waiting for another permit, including during split-range fallback.
function createLimiter(limit: number) {
  let active = 0;
  const waiting: Array<() => void> = [];
  return async function run<T>(signal: AbortSignal | undefined, work: () => Promise<T>) {
    throwIfAborted(signal);
    if (active >= limit) {
      await new Promise<void>((resolve, reject) => {
        const ready = () => {
          signal?.removeEventListener('abort', abort);
          resolve();
        };
        const abort = () => {
          const index = waiting.indexOf(ready);
          if (index >= 0) waiting.splice(index, 1);
          reject(reason(signal));
        };
        waiting.push(ready);
        signal?.addEventListener('abort', abort, { once: true });
      });
    } else {
      active++;
    }
    try {
      throwIfAborted(signal);
      return await work();
    } finally {
      const next = waiting.shift();
      // Hand the permit directly to the next waiter to preserve the limit.
      if (next) next();
      else active--;
    }
  };
}

function parseContentRange(value: string | null) {
  const match = value?.match(/^bytes (\d+)-(\d+)\/(\d+|\*)$/i);
  if (!match) return null;
  const start = Number(match[1]);
  const end = Number(match[2]);
  const total = match[3] === '*' ? null : Number(match[3]);
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(end) || end < start ||
      (total !== null && (!Number.isSafeInteger(total) || end >= total))) {
    return null;
  }
  return { start, end, total };
}

async function discard(response: Response) {
  await response.body?.cancel().catch(() => undefined);
}

async function readRange(response: Response, start: number, end: number, total?: number) {
  const range = parseContentRange(response.headers.get('Content-Range'));
  if (response.status !== 206 || range?.start !== start || range.end !== end ||
      (total !== undefined && range.total !== total)) {
    await discard(response);
    throw new Error(`下载失败: ${response.status}（Content-Range 不匹配）`);
  }
  const data = await response.arrayBuffer();
  if (data.byteLength !== end - start + 1) throw new Error('下载失败: 分片长度不匹配');
  return { data, total: range.total };
}

function profileKey(url: string) {
  try {
    const parsed = new URL(url, globalThis.location?.href ?? 'http://localhost');
    // Different upstreams can share one reverse proxy.
    const upstream = parsed.searchParams.get('url');
    return upstream
      ? `${parsed.origin}${parsed.pathname}|${new URL(upstream).origin}`
      : parsed.origin;
  } catch {
    return url;
  }
}

export function createSegmentFetcher(concurrency: number, fetchImpl: typeof fetch = fetch) {
  const limit = Math.min(16, Math.max(1, Math.trunc(concurrency) || 1));
  const run = createLimiter(limit);
  const profiles = new Map<string, boolean>();

  return async (
    url: string,
    options: { headers?: HeadersInit; range?: ByteRange | null; signal?: AbortSignal; timeout?: number } = {},
  ): Promise<ArrayBuffer> => {
    const { headers, range, signal, timeout = 60000 } = options;
    const key = profileKey(url);
    const request = <T>(read: (response: Response) => Promise<T>, start?: number, end?: number,
      groupSignal = signal, ifRange?: string) => run(groupSignal, async () => {
      const requestHeaders = new Headers(headers);
      if (start !== undefined) requestHeaders.set('Range', `bytes=${start}-${end}`);
      if (ifRange) requestHeaders.set('If-Range', ifRange);
      const controller = new AbortController();
      const unlink = forwardAbort(groupSignal, controller);
      const timer = setTimeout(() => controller.abort(new DOMException('Segment download timed out', 'TimeoutError')), timeout);
      try {
        const response = await fetchImpl(url, { headers: requestHeaders, signal: controller.signal });
        return await read(response);
      } finally {
        clearTimeout(timer);
        unlink();
      }
    });

    if (range) {
      const end = range.offset + range.length - 1;
      if (!Number.isSafeInteger(range.offset) || !Number.isSafeInteger(end) || range.offset < 0 || range.length <= 0) {
        throw new Error('无效的 HLS 字节范围');
      }
      return request(async (response) => (await readRange(response, range.offset, end)).data, range.offset, end);
    }

    const readFull = async (response: Response, fromProbe = false) => {
      if (response.status !== 200) {
        await discard(response);
        throw new Error(`下载失败: ${response.status}`);
      }
      const data = await response.arrayBuffer();
      if (!profiles.has(key) && profiles.size >= MAX_PROFILES) {
        const first = profiles.keys().next();
        if (!first.done) profiles.delete(first.value);
      }
      profiles.set(key, !fromProbe && data.byteLength >= SPLIT_THRESHOLD && data.byteLength <= MAX_SPLIT_SIZE &&
        response.headers.get('Accept-Ranges')?.toLowerCase() === 'bytes');
      return data;
    };

    // The first/small/unknown segment is one normal GET, not a 0-0 probe
    // followed by the same download. Learn eligibility from a full response.
    if (limit > 1 && profiles.get(key)) {
      try {
        const probe = await request(async (response) => {
          if (response.status === 200) return { full: await readFull(response, true) };
          const { total } = await readRange(response, 0, 0);
          const etag = response.headers.get('ETag');
          return { total, etag: etag?.startsWith('"') ? etag : undefined };
        }, 0, 0);
        if (probe.full) return probe.full;
        if (probe.total && probe.total >= SPLIT_THRESHOLD && probe.total <= MAX_SPLIT_SIZE) {
          const total = probe.total;
          const middle = Math.ceil(total / 2);
          const group = new AbortController();
          const unlink = forwardAbort(signal, group);
          const ranges = [[0, middle - 1], [middle, total - 1]].map(([start, end]) =>
            request((response) => readRange(response, start, end, total), start, end, group.signal, probe.etag));
          try {
            const [left, right] = await Promise.all(ranges);
            const result = new Uint8Array(total);
            result.set(new Uint8Array(left.data));
            result.set(new Uint8Array(right.data), middle);
            return result.buffer;
          } catch (error) {
            group.abort();
            await Promise.allSettled(ranges);
            throw error;
          } finally {
            unlink();
          }
        }
      } catch {
        throwIfAborted(signal);
        // Do not keep splitting after the origin returns malformed ranges.
        return request((response) => readFull(response, true));
      }
    }
    return request((response) => readFull(response));
  };
}
