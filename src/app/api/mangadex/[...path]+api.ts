export async function GET(
  request: Request,
  { path }: { path: string | string[] }
) {
  const joinedPath = Array.isArray(path) ? path.join('/') : path;
  const search = new URL(request.url).search;
  const targetUrl = `https://api.mangadex.org/${joinedPath}${search}`;

  const upstream = await fetch(targetUrl, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'MangaApp/1.0',
    },
  });

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'application/json',
    },
  });
}
