// Serves the files in the media bucket (wrangler.jsonc): GET and HEAD, whole or in parts, cached for an hour. Only
// videos and pictures: whatever else lands in the bucket by mistake (a page, a file uploaded without its type) is not
// served, so it can't run as a page on this address.
import { bytesOf, contentRange, isSingleRange } from './range';

interface Env {
  MEDIA: R2Bucket;
}

// a new teaser replaces the file under the same name, so a browser checks again within the hour
const CACHE_CONTROL = 'public, max-age=3600';
// the stored types the Worker serves, by their start
const SERVED_TYPES = ['video/', 'image/'];

const notFound = () => new Response('Not found', { status: 404 });

/** The bucket key a request's path names, or null for none or for a malformed escape in it. */
function keyOf(request: Request): string | null {
  try {
    return decodeURIComponent(new URL(request.url).pathname.slice(1)) || null;
  } catch {
    return null;
  }
}

const served = (object: R2Object) => SERVED_TYPES.some(t => object.httpMetadata?.contentType?.startsWith(t));

/** The headers every answer about `object` carries. */
function headersFor(object: R2Object): Headers {
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set('ETag', object.httpEtag);
  headers.set('Last-Modified', object.uploaded.toUTCString());
  headers.set('Accept-Ranges', 'bytes');
  headers.set('Cache-Control', CACHE_CONTROL);
  // the browser takes the stored type as it is, and nothing here may run as a page
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Content-Security-Policy', "default-src 'none'; sandbox");
  return headers;
}

/** Whether an If-Match or If-Unmodified-Since in `request` fails for `object`: it changed since the version required. */
function changedSinceRequired(request: Request, object: R2Object): boolean {
  const ifMatch = request.headers.get('If-Match');
  if (ifMatch !== null && !ifMatch.split(',').some(t => t.trim() === '*' || t.trim() === object.httpEtag)) return true;
  const ifUnmodifiedSince = request.headers.get('If-Unmodified-Since');
  return ifUnmodifiedSince !== null && object.uploaded.getTime() > Date.parse(ifUnmodifiedSince) + 999; // to the second
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    if (request.method !== 'GET' && request.method !== 'HEAD')
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
    const key = keyOf(request);
    if (!key) return notFound();
    if (request.method === 'HEAD') {
      const head = await env.MEDIA.head(key);
      if (!head || !served(head)) return notFound();
      const headers = headersFor(head);
      headers.set('Content-Length', String(head.size));
      return new Response(null, { headers });
    }
    let inPart = isSingleRange(request.headers.get('Range'));
    // a browser resuming a part it has asks for the rest only of the version it has (If-Range): once the file is
    // replaced under the same name, it gets the whole new file, not new bytes spliced onto old ones
    const ifRange = request.headers.get('If-Range');
    if (inPart && ifRange !== null) {
      const head = await env.MEDIA.head(key);
      if (!head || !served(head)) return notFound();
      inPart = ifRange.trim() === head.httpEtag;
    }
    let object: R2Object | R2ObjectBody | null;
    try {
      object = await env.MEDIA.get(
        key,
        inPart ? { range: request.headers, onlyIf: request.headers } : { onlyIf: request.headers },
      );
    } catch (err) {
      // R2 refuses a range past the end of the file
      if (!inPart) throw err;
      const head = await env.MEDIA.head(key);
      if (!head || !served(head)) return notFound();
      return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${head.size}` } });
    }
    if (!object || !served(object)) return notFound();
    const headers = headersFor(object);
    // a condition in the request's If- headers stopped the body: changed since a version it required (412), or
    // unchanged since the browser's copy (304)
    if (!('body' in object)) {
      const unchangedAsked = request.headers.has('If-None-Match') || request.headers.has('If-Modified-Since');
      const status = changedSinceRequired(request, object) || !unchangedAsked ? 412 : 304;
      return new Response(null, { status, headers });
    }
    if (inPart && object.range) {
      const bytes = bytesOf(object.range, object.size);
      headers.set('Content-Range', contentRange(bytes, object.size));
      headers.set('Content-Length', String(bytes.last - bytes.first + 1));
      return new Response(object.body, { status: 206, headers });
    }
    headers.set('Content-Length', String(object.size));
    return new Response(object.body, { headers });
  },
};
