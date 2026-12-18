import { isAllowedProxyRequest } from '@/lib/proxy-guard';

export async function GET(request: Request) {
  if (!isAllowedProxyRequest(request)) {
    return new Response('Forbidden', { status: 403 });
  }
  const rawUrl = new URL(request.url).searchParams.get('url');
  if (!rawUrl) {
    return new Response('Missing url parameter', { status: 400 });
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return new Response('Invalid url', { status: 400 });
  }

  const isAllowedHost =
    parsed.protocol === 'https:' &&
    parsed.port === '' &&
    !parsed.username &&
    !parsed.password &&
    (parsed.hostname.endsWith('.mangadex.network') || parsed.hostname === 'uploads.mangadex.org');

  if (!isAllowedHost) {
    return new Response('Disallowed host', { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(parsed.toString(), {
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: {
        'User-Agent': 'MangaApp/1.0',
      },
    });
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      return new Response('Upstream timeout', { status: 504 });
    }
    return new Response('Upstream fetch failed', { status: 502 });
  }

  const contentType = upstream.headers.get('content-type') ?? '';
  if (upstream.ok && contentType && !contentType.toLowerCase().startsWith('image/')) {
    return new Response('Unexpected content type', { status: 502 });
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': contentType || 'image/jpeg',
      'Cache-Control': 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
