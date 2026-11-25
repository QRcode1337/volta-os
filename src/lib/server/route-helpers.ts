import 'server-only';
import fs from 'node:fs';
import { gzipSync } from 'node:zlib';
import { NextResponse } from 'next/server';
import { HttpError } from './http-error';
import { rejectNonLocalMutation, rejectNonLocalRead } from './local-only';
import { redactDeep } from './redact';

export { HttpError };

export const NO_STORE = { 'Cache-Control': 'no-store' } as const;

/** `{ error }` JSON for any thrown value: HttpError keeps its status and extra fields, anything else is a logged 500. */
export function errorResponse(err: unknown, tag = 'volta api'): NextResponse {
  if (err instanceof HttpError) return NextResponse.json({ error: err.message, ...err.extra }, { status: err.status, headers: NO_STORE });
  console.error(`[${tag}]`, err);
  return NextResponse.json({ error: (err as Error)?.message || 'failed' }, { status: 500, headers: NO_STORE });
}

export interface RouteInput<P> {
  req: Request;
  /** Resolved dynamic segments ({} for static routes). */
  params: P;
  /** Parsed JSON object body; {} unless the route was declared with `json`. */
  body: Record<string, unknown>;
  url: URL;
}

export interface RouteOptions {
  /** Writes or starts work: require same-origin + application/json (rejectNonLocalMutation) instead of the read guard. */
  mutation?: boolean;
  /** Parse a JSON object body (implies mutation). An empty body is {}. */
  json?: boolean;
  /** Body cap in bytes when `json` (default 64 KB). */
  maxBytes?: number;
  /** Log tag for unexpected errors. */
  tag?: string;
  /** Pass the JSON result through redactDeep before sending (for payloads built from captured text). */
  redact?: boolean;
}

/**
 * The single route wrapper: localhost / tailnet guard, optional bounded JSON body, `no-store` JSON out (optionally
 * secret-masked), HttpError -> its status. Return a Response (file stream, SSE, redirect) to send it untouched.
 */
export function route<P extends Record<string, string> = Record<string, never>>(
  handler: (input: RouteInput<P>) => unknown,
  opts: RouteOptions = {},
) {
  const mutation = opts.mutation || opts.json;
  const maxBytes = opts.maxBytes ?? 64 * 1024;
  return async function handle(req: Request, ctx?: { params?: Promise<P> | P }): Promise<Response> {
    const denied = mutation ? rejectNonLocalMutation(req) : rejectNonLocalRead(req);
    if (denied) return denied;
    try {
      let body: Record<string, unknown> = {};
      if (opts.json) body = await readJsonObject(req, maxBytes);
      const params = ((await ctx?.params) ?? {}) as P;
      const out = await handler({ req, params, body, url: new URL(req.url) });
      if (out instanceof Response) return out;
      return jsonResponse(req, opts.redact ? redactDeep(out) : out);
    } catch (err) {
      return errorResponse(err, opts.tag);
    }
  };
}

/** Payloads above this are gzipped when the client accepts it (`next start` doesn't compress route handlers). */
const GZIP_MIN_BYTES = 8 * 1024;

function jsonResponse(req: Request, value: unknown): Response {
  const text = JSON.stringify(value);
  if (text === undefined) return NextResponse.json(null, { headers: NO_STORE });
  const raw = Buffer.from(text, 'utf8');
  const headers: Record<string, string> = { ...NO_STORE, 'Content-Type': 'application/json', Vary: 'Accept-Encoding' };
  if (raw.length < GZIP_MIN_BYTES || !/\bgzip\b/.test(req.headers.get('accept-encoding') ?? '')) {
    return new NextResponse(raw, { headers: { ...headers, 'Content-Length': String(raw.length) } });
  }
  const gz = gzipSync(raw, { level: 5 });
  return new NextResponse(gz, { headers: { ...headers, 'Content-Encoding': 'gzip', 'Content-Length': String(gz.length) } });
}

async function readJsonObject(req: Request, maxBytes: number): Promise<Record<string, unknown>> {
  const text = await req.text();
  if (Buffer.byteLength(text) > maxBytes) throw new HttpError(`Request body larger than ${Math.round(maxBytes / 1024)} KB.`, 413);
  if (!text.trim()) return {};
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    throw new HttpError('Body must be valid JSON.', 400);
  }
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw new HttpError('Body must be a JSON object.', 400);
  return body as Record<string, unknown>;
}

/** Integer query param in [min, max]; `fallback` when absent, 400 when present but invalid. */
export function intParam(url: URL, name: string, { min = 0, max = Number.MAX_SAFE_INTEGER, fallback }: { min?: number; max?: number; fallback?: number } = {}): number | undefined {
  const v = url.searchParams.get(name);
  if (v == null || v === '') return fallback;
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) throw new HttpError(`invalid ${name}`, 400);
  return n;
}

function parseRange(header: string, size: number): { start: number; end: number } | 'invalid' | null {
  const m = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!m) return null; // multi-range or another unit: serve the whole file
  if (m[1] === '' && m[2] === '') return 'invalid';
  let start: number;
  let end: number;
  if (m[1] === '') {
    start = Math.max(0, size - Number(m[2]));
    end = size - 1;
  } else {
    start = Number(m[1]);
    end = m[2] === '' ? size - 1 : Math.min(Number(m[2]), size - 1);
  }
  if (!(start <= end) || start >= size) return 'invalid';
  return { start, end };
}

export interface StreamFileOptions {
  mime: string;
  /** Download name for Content-Disposition (sanitised); omitted → plain `inline`. */
  name?: string;
  /** Default 'private, no-cache' (revalidate via ETag); content-addressed files can pass an immutable max-age. */
  cache?: string;
  /** Extra response headers (e.g. the podcast feed's privacy headers). */
  headers?: Record<string, string>;
}

/**
 * Stream a file with single-range support (video/audio seeking, resume), ETag + If-None-Match revalidation and HEAD.
 * Path resolution and access checks stay in the route; a missing file is a 404 HttpError.
 */
export async function streamFile(req: Request, file: string, opts: StreamFileOptions): Promise<Response> {
  const st = await fs.promises.stat(file).catch(() => null);
  if (!st?.isFile()) throw new HttpError('File not found.', 404);
  const etag = `"${st.size}-${Math.round(st.mtimeMs)}"`;
  const base: Record<string, string> = {
    'Content-Type': opts.mime,
    'Accept-Ranges': 'bytes',
    'Cache-Control': opts.cache ?? 'private, no-cache',
    ETag: etag,
    'X-Content-Type-Options': 'nosniff',
    'Content-Disposition': opts.name ? `inline; filename="${opts.name.replace(/[^\w.-]+/g, '_')}"` : 'inline',
    ...opts.headers,
  };
  const rangeHeader = req.headers.get('range');
  if (!rangeHeader && req.headers.get('if-none-match') === etag) return new NextResponse(null, { status: 304, headers: base });
  const range = rangeHeader ? parseRange(rangeHeader, st.size) : null;
  if (range === 'invalid') return new NextResponse(null, { status: 416, headers: { ...base, 'Content-Range': `bytes */${st.size}` } });
  const [start, end] = range ? [range.start, range.end] : [0, st.size - 1];
  const status = range ? 206 : 200;
  const headers = { ...base, 'Content-Length': String(st.size === 0 ? 0 : end - start + 1), ...(range ? { 'Content-Range': `bytes ${start}-${end}/${st.size}` } : {}) };
  if (req.method === 'HEAD' || st.size === 0) return new NextResponse(null, { status, headers });
  const body = fileRangeStream(file, start, end);
  req.signal.addEventListener('abort', () => void body.cancel().catch(() => {}), { once: true });
  return new NextResponse(body, { status, headers });
}

/**
 * A byte range of a file as a web stream. Replaces Readable.toWeb(), which throws an uncaught
 * "Controller is already closed" when the client aborts mid-file (every video seek does): here every
 * enqueue/close/error is guarded, and back-pressure pauses the file read.
 */
function fileRangeStream(file: string, start: number, end: number): ReadableStream<Uint8Array> {
  const node = fs.createReadStream(file, { start, end });
  let done = false;
  const finish = () => {
    done = true;
    node.destroy();
  };
  return new ReadableStream<Uint8Array>({
    start(ctrl) {
      node.on('data', (chunk) => {
        if (done) return;
        try {
          ctrl.enqueue(chunk as Buffer);
        } catch {
          finish();
          return;
        }
        if ((ctrl.desiredSize ?? 1) <= 0) node.pause();
      });
      node.on('end', () => {
        if (done) return;
        done = true;
        try {
          ctrl.close();
        } catch {
          // the consumer already went away
        }
      });
      node.on('error', (err) => {
        if (done) return;
        done = true;
        try {
          ctrl.error(err);
        } catch {
          // the consumer already went away
        }
      });
    },
    pull() {
      if (!done) node.resume();
    },
    cancel() {
      finish();
    },
  });
}
