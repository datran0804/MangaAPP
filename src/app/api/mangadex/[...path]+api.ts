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

  const upstream = await fetch(targetUrl, {
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
    headers: {
      Accept: 'application/json',
      'User-Agent': 'MangaApp/1.0',
    },
  });

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
