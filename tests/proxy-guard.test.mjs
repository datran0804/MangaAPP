import assert from 'node:assert/strict';
import test from 'node:test';

import { isAllowedProxyRequest } from '../src/lib/proxy-guard.ts';

function makeRequest(url, headers = {}) {
  return new Request(url, { headers });
}

test('allows same-origin requests', () => {
  const req = makeRequest('https://manga.example.com/api/mangadex/manga', {
    origin: 'https://manga.example.com',
    referer: 'https://manga.example.com/explore',
    'sec-fetch-site': 'same-origin',
  });
  assert.equal(isAllowedProxyRequest(req, { allowLocalhost: false }), true);
});

test('blocks cross-site sec-fetch-site', () => {
  const req = makeRequest('https://manga.example.com/api/mangadex/manga', {
    'sec-fetch-site': 'cross-site',
  });
  assert.equal(isAllowedProxyRequest(req, { allowLocalhost: false }), false);
});

test('blocks mismatched origin', () => {
  const req = makeRequest('https://manga.example.com/api/mangadex/manga', {
    origin: 'https://evil.example.com',
  });
  assert.equal(isAllowedProxyRequest(req, { allowLocalhost: false }), false);
});

test('blocks mismatched referer', () => {
  const req = makeRequest('https://manga.example.com/api/mangadex/manga', {
    referer: 'https://evil.example.com/page',
  });
  assert.equal(isAllowedProxyRequest(req, { allowLocalhost: false }), false);
});

test('allows localhost only when allowLocalhost is true', () => {
  const req = makeRequest('https://manga.example.com/api/mangadex/manga', {
    origin: 'http://localhost:8081',
  });
  assert.equal(isAllowedProxyRequest(req, { allowLocalhost: true }), true);
  assert.equal(isAllowedProxyRequest(req, { allowLocalhost: false }), false);
});

test('blocks malformed origin or referer headers', () => {
  const req = makeRequest('https://manga.example.com/api/mangadex/manga', {
    origin: 'not-a-valid-url',
  });
  assert.equal(isAllowedProxyRequest(req, { allowLocalhost: true }), false);
});
