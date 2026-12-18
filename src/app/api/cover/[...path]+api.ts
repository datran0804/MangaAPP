import { isAllowedProxyRequest } from '@/lib/proxy-guard';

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
    !/^[a-zA-Z0-9._/-]+$/.test(joinedPath)
  ) {
    return new Response('Disallowed cover path', { status: 400 });
  }

  const targetUrl = `https://uploads.mangadex.org/covers/${joinedPath}`;

  let upstream: Response;
  try {
    upstream = await fetch(targetUrl, {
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
      'Cache-Control': 'public, max-age=86400',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
