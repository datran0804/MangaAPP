function isHostAllowed(
  rawHeader: string,
  requestHost: string,
  allowLocalhost: boolean
): boolean {
  try {
    const headerHost = new URL(rawHeader).host.toLowerCase();
    const expectedHost = requestHost.toLowerCase();
    if (headerHost === expectedHost) return true;
    return allowLocalhost && headerHost.startsWith('localhost:');
  } catch {
    return false;
  }
}

export function isAllowedProxyRequest(
  request: Request,
  options?: { allowLocalhost?: boolean }
): boolean {
  const allowLocalhost = options?.allowLocalhost ?? process.env.NODE_ENV !== 'production';
  const secFetchSite = request.headers.get('sec-fetch-site')?.toLowerCase();
  if (secFetchSite === 'cross-site') {
    return false;
  }

  let requestHost = '';
  try {
    requestHost = new URL(request.url).host;
  } catch {
    return false;
  }

  const origin = request.headers.get('origin');
  if (origin && !isHostAllowed(origin, requestHost, allowLocalhost)) {
    return false;
  }

  const referer = request.headers.get('referer');
  if (referer && !isHostAllowed(referer, requestHost, allowLocalhost)) {
    return false;
  }

  return true;
}
