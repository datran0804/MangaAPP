import { isAllowedProxyRequest } from '@/lib/proxy-guard';

const ALLOWED_MANGADEX_PATHS = [
  /^manga$/,
  /^manga\/[0-9a-f-]{36}$/i,
  /^manga\/[0-9a-f-]{36}\/feed$/i,
  /^manga\/tag$/,
  /^statistics\/manga$/,
  /^at-home\/server\/[0-9a-f-]{36}$/i,
];

export async function GET(
  request: Request,
  { path }: { path: string | string[] }
) {
  if (!isAllowedProxyRequest(request)) {
    return new Response('Forbidden', { status: 403 });
  }
  const joinedPath = (Array.isArray(path) ? path.join('/') : path).replace(/^\/+/, '');
  if (
    !joinedPath ||
    joinedPath.includes('..') ||
    joinedPath.includes('\\') ||
    joinedPath.includes('@') ||
    /%2e/i.test(joinedPath) ||
    !ALLOWED_MANGADEX_PATHS.some((pattern) => pattern.test(joinedPath))
  ) {
    return new Response('Disallowed path', { status: 400 });
  }

  const search = new URL(request.url).search;
  const targetUrl = `https://api.mangadex.org/${joinedPath}${search}`;

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
      redirect: 'error',
      signal: AbortSignal.timeout(15000),
      headers: {
        Accept: 'application/json',
        'User-Agent': 'MangaApp/1.0',
      },
    });
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      return new Response('Upstream timeout', { status: 504 });
    }
    return new Response('Upstream fetch failed', { status: 502 });
  }

  const headers: Record<string, string> = {
    'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
    'X-Content-Type-Options': 'nosniff',
  };
  if (upstream.ok) {
    if (/^manga\/tag$/.test(joinedPath)) {
      headers['Cache-Control'] = 'public, s-maxage=86400, stale-while-revalidate=604800';
    } else if (/^at-home\/server\//i.test(joinedPath)) {
      headers['Cache-Control'] = 'no-store';
    } else {
      headers['Cache-Control'] = 'public, s-maxage=60, stale-while-revalidate=300';
    }
  }

  return new Response(upstream.body, {
    status: upstream.status,
    headers,
  });
}
