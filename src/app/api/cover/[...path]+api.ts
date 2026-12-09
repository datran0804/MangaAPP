export async function GET(
  _request: Request,
  { path }: { path: string | string[] }
) {
  const joinedPath = Array.isArray(path) ? path.join('/') : path;
  const targetUrl = `https://uploads.mangadex.org/covers/${joinedPath}`;

  const upstream = await fetch(targetUrl, {
    headers: {
      'User-Agent': 'MangaApp/1.0',
    },
  });

  return new Response(upstream.body, {
    status: upstream.status,
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'image/jpeg',
      'Cache-Control': 'public, max-age=86400',
    },
  });
}
