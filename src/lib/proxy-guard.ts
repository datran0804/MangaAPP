function isHostAllowed(rawHeader: string, requestHost: string): boolean {
  try {
    const headerHost = new URL(rawHeader).host.toLowerCase();
    const expectedHost = requestHost.toLowerCase();
    return headerHost === expectedHost || headerHost.startsWith('localhost:');
  } catch {
    return false;
  }
}

export function isAllowedProxyRequest(request: Request): boolean {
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
  if (origin && !isHostAllowed(origin, requestHost)) {
    return false;
  }

  const referer = request.headers.get('referer');
  if (referer && !isHostAllowed(referer, requestHost)) {
    return false;
  }

  return true;
}
