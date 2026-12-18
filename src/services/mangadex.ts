import { Platform } from 'react-native';

import type {
  ChapterFeedResponse,
  ChapterItem,
  ChapterPagesResponse,
  ContinueReadingItem,
  ExploreSortKey,
  ExploreStatusKey,
  GenreTag,
  HomeFeedData,
  MangaItem,
  MangaSearchResponse,
} from '@/types/manga';

const MANGADEX_API = Platform.OS === 'web' ? '/api/mangadex' : 'https://api.mangadex.org';
const MANGADEX_COVERS =
  Platform.OS === 'web' ? '/api/cover' : 'https://uploads.mangadex.org/covers';

export function normalizeCoverUrl(url?: string | null): string {
  if (!url) return '';
  if (Platform.OS === 'web') {
    if (url.startsWith('https://uploads.mangadex.org/covers/')) {
      return url.replace('https://uploads.mangadex.org/covers/', '/api/cover/');
    }
    return url;
  }
  if (url.startsWith('/api/cover/')) {
    return url.replace('/api/cover/', 'https://uploads.mangadex.org/covers/');
  }
  return url;
}

interface MangaDexRelationship {
  id: string;
  type: string;
  attributes?: {
    fileName?: string;
    name?: string;
  };
}

interface MangaDexTag {
  id: string;
  attributes: {
    name: Record<string, string>;
    group: string;
  };
}

interface MangaDexMangaRaw {
  id: string;
  attributes: {
    title: Record<string, string>;
    altTitles?: Record<string, string>[];
    description?: Record<string, string>;
    status?: string;
    year?: number | null;
    lastChapter?: string | null;
    tags?: MangaDexTag[];
    availableTranslatedLanguages?: string[];
    updatedAt?: string;
  };
  relationships?: MangaDexRelationship[];
}

interface MangaDexChapterRaw {
  id: string;
  attributes: {
    chapter?: string | null;
    volume?: string | null;
    title?: string | null;
    pages?: number;
    translatedLanguage?: string;
    publishAt?: string;
    readableAt?: string;
    externalUrl?: string | null;
  };
  relationships?: MangaDexRelationship[];
}

interface MangaDexListResponse {
  data: MangaDexMangaRaw[];
  total?: number;
}

interface MangaDexDetailResponse {
  data: MangaDexMangaRaw;
}

interface MangaDexAtHomeResponse {
  baseUrl?: string;
  chapter?: {
    hash?: string;
    data?: string[];
    dataSaver?: string[];
  };
}

interface MangaDexChapterFeedRawResponse {
  data: MangaDexChapterRaw[];
  total?: number;
  limit?: number;
  offset?: number;
}

interface MangaDexStatsResponse {
  statistics?: Record<
    string,
    {
      rating?: {
        bayesian?: number | null;
      };
      follows?: number | null;
    }
  >;
}

export interface MangaStats {
  rating: number | null;
  follows: number | null;
}

const CONTINUE_PRESETS = [
  { currentChapter: 'Ch. 42', progress: 0.75 },
  { currentChapter: 'Ch. 18', progress: 0.5 },
  { currentChapter: 'Ch. 89', progress: 0.85 },
  { currentChapter: 'Ch. 11', progress: 0.33 },
];

function getPreferredTitle(attributes: MangaDexMangaRaw['attributes']): string {
  if (attributes.title?.en) return attributes.title.en;
  const enAlt = attributes.altTitles?.find((alt) => Boolean(alt.en))?.en;
  if (enAlt) return enAlt;
  if (attributes.title?.['ja-ro']) return attributes.title['ja-ro'];
  if (attributes.title?.['ko-ro']) return attributes.title['ko-ro'];
  const firstTitle = Object.values(attributes.title ?? {}).find((v) => Boolean(v));
  return firstTitle ?? 'Untitled Manga';
}

function getAltTitle(
  attributes: MangaDexMangaRaw['attributes'],
  mainTitle: string
): string | null {
  const alts = attributes.altTitles ?? [];
  for (const lang of ['ja', 'ko', 'zh', 'vi']) {
    const found = alts.find((alt) => Boolean(alt[lang]))?.[lang];
    if (found && found !== mainTitle) return found;
  }
  const jaRo = attributes.title?.['ja-ro'];
  if (jaRo && jaRo !== mainTitle) return jaRo;
  return null;
}

function cleanDescriptionText(raw: string): string {
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

function getCleanDescription(attributes: MangaDexMangaRaw['attributes']): string {
  const raw =
    attributes.description?.en ??
    Object.values(attributes.description ?? {}).find((v) => Boolean(v)) ??
    '';
  return cleanDescriptionText(raw);
}

function getLocalizedTitles(attributes: MangaDexMangaRaw['attributes']): Record<string, string> {
  const result: Record<string, string> = {};
  for (const alt of attributes.altTitles ?? []) {
    for (const [lang, val] of Object.entries(alt)) {
      const key = lang.toLowerCase();
      if (val && !result[key]) {
        result[key] = val.trim();
      }
    }
  }
  for (const [lang, val] of Object.entries(attributes.title ?? {})) {
    const key = lang.toLowerCase();
    if (val) {
      result[key] = val.trim();
    }
  }
  return result;
}

function getLocalizedDescriptions(
  attributes: MangaDexMangaRaw['attributes']
): Record<string, string> {
  const result: Record<string, string> = {};
  for (const [lang, val] of Object.entries(attributes.description ?? {})) {
    if (!val) continue;
    const cleaned = cleanDescriptionText(val);
    if (cleaned) {
      result[lang.toLowerCase()] = cleaned;
    }
  }
  return result;
}

export function getLocalizedMangaContent(
  manga: MangaItem,
  lang: string
): {
  title: string;
  altTitle: string | null;
  description: string;
  hasLocalizedDescription: boolean;
} {
  if (!lang || lang === 'all') {
    return {
      title: manga.title,
      altTitle: manga.altTitle,
      description: manga.description,
      hasLocalizedDescription: true,
    };
  }

  const normalized = lang.toLowerCase();
  const base = normalized.split('-')[0];

  const localizedTitle =
    manga.titlesByLang?.[normalized] ?? manga.titlesByLang?.[base] ?? undefined;
  const localizedDesc =
    manga.descriptionsByLang?.[normalized] ?? manga.descriptionsByLang?.[base] ?? undefined;

  const title = localizedTitle || manga.title;
  const altTitle = title !== manga.title ? manga.title : manga.altTitle;

  return {
    title,
    altTitle,
    description: localizedDesc || manga.description,
    hasLocalizedDescription: Boolean(localizedDesc),
  };
}

function getCoverUrls(mangaId: string, relationships: MangaDexRelationship[] = []) {
  const coverRel = relationships.find((r) => r.type === 'cover_art');
  const fileName = coverRel?.attributes?.fileName;
  if (!fileName) {
    return { coverUrl: '', thumbUrl: '' };
  }
  return {
    coverUrl: `${MANGADEX_COVERS}/${mangaId}/${fileName}.512.jpg`,
    thumbUrl: `${MANGADEX_COVERS}/${mangaId}/${fileName}.256.jpg`,
  };
}

function getGenres(attributes: MangaDexMangaRaw['attributes']): string[] {
  const tags = attributes.tags ?? [];
  const genreTags = tags
    .filter((t) => t.attributes?.group === 'genre')
    .map((t) => t.attributes?.name?.en)
    .filter((name): name is string => Boolean(name));

  if (genreTags.length > 0) return genreTags;

  const fallback = tags
    .map((t) => t.attributes?.name?.en)
    .filter((name): name is string => Boolean(name));
  return fallback.length > 0 ? fallback : ['Manga'];
}

function getAuthorName(relationships: MangaDexRelationship[] = []): string {
  const author = relationships.find((r) => r.type === 'author');
  return author?.attributes?.name ?? 'Unknown';
}

function getAvailableLanguages(attributes: MangaDexMangaRaw['attributes']): string[] {
  const raw = attributes.availableTranslatedLanguages ?? [];
  const unique = Array.from(new Set(raw.filter(Boolean)));
  const priority = ['vi', 'en'];
  return unique.sort((a, b) => {
    const ia = priority.indexOf(a);
    const ib = priority.indexOf(b);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.localeCompare(b);
  });
}

function mapManga(raw: MangaDexMangaRaw, stats?: MangaStats): MangaItem {
  const { coverUrl, thumbUrl } = getCoverUrls(raw.id, raw.relationships);
  const genres = getGenres(raw.attributes);
  const title = getPreferredTitle(raw.attributes);
  return {
    id: raw.id,
    title,
    altTitle: getAltTitle(raw.attributes, title),
    description: getCleanDescription(raw.attributes),
    coverUrl,
    thumbUrl,
    primaryGenre: genres[0] ?? 'Manga',
    genres,
    status: raw.attributes.status ?? 'ongoing',
    year: raw.attributes.year ?? null,
    lastChapter: raw.attributes.lastChapter ?? null,
    author: getAuthorName(raw.relationships),
    rating: stats?.rating ?? null,
    follows: stats?.follows ?? null,
    availableLanguages: getAvailableLanguages(raw.attributes),
    titlesByLang: getLocalizedTitles(raw.attributes),
    descriptionsByLang: getLocalizedDescriptions(raw.attributes),
    updatedAt: raw.attributes.updatedAt ?? new Date().toISOString(),
  };
}

function mapChapter(raw: MangaDexChapterRaw): ChapterItem {
  const groupRel = raw.relationships?.find((r) => r.type === 'scanlation_group');
  return {
    id: raw.id,
    chapter: raw.attributes.chapter ?? null,
    volume: raw.attributes.volume ?? null,
    title: raw.attributes.title?.trim() || null,
    pages: raw.attributes.pages ?? 0,
    translatedLanguage: raw.attributes.translatedLanguage ?? 'en',
    publishAt: raw.attributes.readableAt ?? raw.attributes.publishAt ?? new Date().toISOString(),
    scanlationGroup: groupRel?.attributes?.name ?? null,
    externalUrl: raw.attributes.externalUrl ?? null,
  };
}

function buildQuery(pairs: [string, string | number][]): string {
  return pairs
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`)
    .join('&');
}

const CACHE_MAX_ENTRIES = 100;
const DEFAULT_CACHE_TTL_MS = 60_000;
const TAG_CACHE_TTL_MS = 3_600_000;

interface CacheEntry {
  expiresAt: number;
  data: unknown;
}

const responseCache = new Map<string, CacheEntry>();
const inflightRequests = new Map<string, Promise<unknown>>();

function getCacheTtlMs(url: string): number {
  if (url.includes('/at-home/server/')) return 0;
  if (url.includes('/manga/tag')) return TAG_CACHE_TTL_MS;
  return DEFAULT_CACHE_TTL_MS;
}

async function fetchJson<T>(
  url: string,
  signal?: AbortSignal,
  options?: { bypassCache?: boolean }
): Promise<T> {
  const ttlMs = options?.bypassCache ? 0 : getCacheTtlMs(url);
  const canUseCache = ttlMs > 0 && !signal;

  if (canUseCache) {
    const cached = responseCache.get(url);
    if (cached && cached.expiresAt > Date.now()) {
      return cached.data as T;
    }
    const inflight = inflightRequests.get(url);
    if (inflight) {
      return (await inflight) as T;
    }
  }

  const requestPromise = (async () => {
    const res = await fetch(url, {
      signal,
      headers: {
        Accept: 'application/json',
        ...(Platform.OS !== 'web' ? { 'User-Agent': 'MangaApp/1.0' } : {}),
      },
    });
    if (!res.ok) {
      throw new Error(`MangaDex API error (${res.status})`);
    }
    const data = (await res.json()) as T;
    if (ttlMs > 0) {
      if (responseCache.size >= CACHE_MAX_ENTRIES) {
        const oldestKey = responseCache.keys().next().value;
        if (oldestKey !== undefined) responseCache.delete(oldestKey);
      }
      responseCache.set(url, { expiresAt: Date.now() + ttlMs, data });
    }
    return data;
  })();

  if (canUseCache) {
    inflightRequests.set(url, requestPromise);
  }

  try {
    return await requestPromise;
  } finally {
    if (canUseCache) {
      inflightRequests.delete(url);
    }
  }
}

export async function fetchMangaStatistics(
  ids: string[],
  signal?: AbortSignal
): Promise<Record<string, MangaStats>> {
  if (ids.length === 0) return {};
  const qs = buildQuery(ids.map((id) => ['manga[]', id]));
  try {
    const json = await fetchJson<MangaDexStatsResponse>(
      `${MANGADEX_API}/statistics/manga?${qs}`,
      signal
    );
    const result: Record<string, MangaStats> = {};
    for (const id of ids) {
      const stat = json.statistics?.[id];
      const bayesian = stat?.rating?.bayesian ?? null;
      const follows = stat?.follows ?? null;
      result[id] = {
        rating: typeof bayesian === 'number' ? Number(bayesian.toFixed(1)) : null,
        follows: typeof follows === 'number' ? follows : null,
      };
    }
    return result;
  } catch {
    return {};
  }
}

function shuffleItems<T>(list: T[]): T[] {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export async function fetchHomeFeed(
  signal?: AbortSignal,
  bypassCache = false
): Promise<HomeFeedData> {
  const popularUrl = `${MANGADEX_API}/manga?${buildQuery([
    ['limit', 36],
    ['includes[]', 'cover_art'],
    ['includes[]', 'author'],
    ['order[followedCount]', 'desc'],
    ['contentRating[]', 'safe'],
    ['contentRating[]', 'suggestive'],
    ['hasAvailableChapters', 'true'],
  ])}`;
  const latestUrl = `${MANGADEX_API}/manga?${buildQuery([
    ['limit', 8],
    ['includes[]', 'cover_art'],
    ['includes[]', 'author'],
    ['order[latestUploadedChapter]', 'desc'],
    ['contentRating[]', 'safe'],
    ['contentRating[]', 'suggestive'],
    ['hasAvailableChapters', 'true'],
  ])}`;

  const [popularRes, latestRes] = await Promise.all([
    fetchJson<MangaDexListResponse>(popularUrl, signal, { bypassCache }),
    fetchJson<MangaDexListResponse>(latestUrl, signal, { bypassCache }),
  ]);

  const allPopular = popularRes.data
    .map((raw) => mapManga(raw))
    .filter((item) => Boolean(item.coverUrl));

  const withDescriptions = allPopular.filter((item) => item.description.length > 0);
  const spotlightPool = withDescriptions.length >= 5 ? withDescriptions : allPopular;
  const pickedSpotlights = shuffleItems(spotlightPool).slice(0, 5);
  const pickedTrending = allPopular.slice(0, 8);

  const statIds = Array.from(
    new Set([...pickedTrending.map((m) => m.id), ...pickedSpotlights.map((m) => m.id)])
  );
  const stats = await fetchMangaStatistics(statIds, signal);

  const attachStats = (item: MangaItem): MangaItem => ({
    ...item,
    rating: stats[item.id]?.rating ?? item.rating,
    follows: stats[item.id]?.follows ?? item.follows,
  });

  const spotlights = pickedSpotlights.map(attachStats);
  const spotlight = spotlights[0] ?? null;

  const latestItems = latestRes.data
    .map((raw) => mapManga(raw))
    .filter((item) => Boolean(item.coverUrl));

  const continuePool = allPopular.filter((item) => item.id !== spotlight?.id).slice(0, 4);

  const continueReading: ContinueReadingItem[] = continuePool.map((item, idx) => ({
    ...attachStats(item),
    currentChapter: CONTINUE_PRESETS[idx]?.currentChapter ?? 'Ch. 1',
    progress: CONTINUE_PRESETS[idx]?.progress ?? 0.5,
  }));

  const trending = pickedTrending.map(attachStats);
  const recentlyUpdated = latestItems.slice(0, 6);

  return {
    spotlight,
    spotlights,
    continueReading,
    trending,
    recentlyUpdated,
  };
}

export async function fetchMangaById(id: string, signal?: AbortSignal): Promise<MangaItem> {
  const url = `${MANGADEX_API}/manga/${encodeURIComponent(id)}?${buildQuery([
    ['includes[]', 'cover_art'],
    ['includes[]', 'author'],
    ['includes[]', 'artist'],
  ])}`;
  const [detailRes, stats] = await Promise.all([
    fetchJson<MangaDexDetailResponse>(url, signal),
    fetchMangaStatistics([id], signal),
  ]);
  return mapManga(detailRes.data, stats[id]);
}

function sortChaptersNumerically(chapters: ChapterItem[], order: 'asc' | 'desc'): ChapterItem[] {
  return [...chapters].sort((a, b) => {
    const na = a.chapter ? Number.parseFloat(a.chapter) : Number.NaN;
    const nb = b.chapter ? Number.parseFloat(b.chapter) : Number.NaN;
    const aValid = Number.isFinite(na);
    const bValid = Number.isFinite(nb);
    if (aValid && bValid && na !== nb) {
      return order === 'asc' ? na - nb : nb - na;
    }
    if (aValid !== bValid) {
      return aValid ? -1 : 1;
    }
    return 0;
  });
}

export async function fetchMangaChapters(
  mangaId: string,
  options: {
    order?: 'asc' | 'desc';
    limit?: number;
    offset?: number;
    languages?: string[];
  } = {},
  signal?: AbortSignal
): Promise<ChapterFeedResponse> {
  const { order = 'desc', limit = 30, offset = 0, languages = ['en', 'vi'] } = options;
  const safeLimit = Math.min(500, Math.max(1, limit));

  const buildUrl = (langs: string[]) => {
    const pairs: [string, string | number][] = [
      ['limit', safeLimit],
      ['offset', offset],
      ['order[chapter]', order],
      ['includes[]', 'scanlation_group'],
      ['contentRating[]', 'safe'],
      ['contentRating[]', 'suggestive'],
      ['contentRating[]', 'erotica'],
      ...langs.map((l): [string, string] => ['translatedLanguage[]', l]),
    ];
    return `${MANGADEX_API}/manga/${encodeURIComponent(mangaId)}/feed?${buildQuery(pairs)}`;
  };

  let res = await fetchJson<MangaDexChapterFeedRawResponse>(buildUrl(languages), signal);
  if (
    (res.total ?? res.data.length) === 0 &&
    offset === 0 &&
    languages.length > 0 &&
    options.languages === undefined
  ) {
    res = await fetchJson<MangaDexChapterFeedRawResponse>(buildUrl([]), signal);
  }

  const mapped = res.data.map(mapChapter);
  const chapters = languages.length === 1 ? sortChaptersNumerically(mapped, order) : mapped;
  const total = res.total ?? chapters.length;
  return {
    chapters,
    total,
    hasMore: offset + chapters.length < total,
  };
}

export async function fetchChapterPages(
  chapterId: string,
  quality: 'dataSaver' | 'data' = 'dataSaver',
  signal?: AbortSignal
): Promise<ChapterPagesResponse> {
  const res = await fetchJson<MangaDexAtHomeResponse>(
    `${MANGADEX_API}/at-home/server/${encodeURIComponent(chapterId)}`,
    signal
  );

  const baseUrl = res.baseUrl ?? '';
  const hash = res.chapter?.hash ?? '';
  const useSaver = quality === 'dataSaver' && (res.chapter?.dataSaver?.length ?? 0) > 0;
  const files = useSaver ? (res.chapter?.dataSaver ?? []) : (res.chapter?.data ?? []);
  const mode = useSaver ? 'data-saver' : 'data';

  const pages = files.map((fileName) => {
    const directUrl = `${baseUrl}/${mode}/${hash}/${fileName}`;
    return Platform.OS === 'web'
      ? `/api/page?url=${encodeURIComponent(directUrl)}`
      : directUrl;
  });

  return {
    chapterId,
    pages,
    totalPages: pages.length,
  };
}

const PRIORITY_GENRES = [
  'Action',
  'Fantasy',
  'Romance',
  'Sci-Fi',
  'Mystery',
  'Slice of Life',
  'Adventure',
  'Comedy',
  'Drama',
];

export async function fetchGenreTags(signal?: AbortSignal): Promise<GenreTag[]> {
  const res = await fetchJson<{ data: MangaDexTag[] }>(`${MANGADEX_API}/manga/tag`, signal);
  const genres = res.data
    .filter((t) => t.attributes?.group === 'genre' && t.attributes?.name?.en)
    .map((t) => ({ id: t.id, name: t.attributes.name.en }));

  return genres.sort((a, b) => {
    const ia = PRIORITY_GENRES.indexOf(a.name);
    const ib = PRIORITY_GENRES.indexOf(b.name);
    if (ia !== -1 && ib !== -1) return ia - ib;
    if (ia !== -1) return -1;
    if (ib !== -1) return 1;
    return a.name.localeCompare(b.name);
  });
}

export async function searchManga(
  options: {
    query?: string;
    tagId?: string | null;
    status?: ExploreStatusKey;
    sort?: ExploreSortKey;
    limit?: number;
    offset?: number;
  } = {},
  signal?: AbortSignal
): Promise<MangaSearchResponse> {
  const { query = '', tagId = null, status = 'all', sort = 'popular', limit = 20, offset = 0 } =
    options;

  const trimmed = query.trim().normalize('NFC');
  const pairs: [string, string | number][] = [
    ['limit', limit],
    ['offset', offset],
    ['includes[]', 'cover_art'],
    ['includes[]', 'author'],
    ['contentRating[]', 'safe'],
    ['contentRating[]', 'suggestive'],
  ];

  if (trimmed) {
    pairs.push(['title', trimmed]);
  } else {
    pairs.push(['hasAvailableChapters', 'true']);
  }
  if (tagId) {
    pairs.push(['includedTags[]', tagId]);
  }
  if (status === 'ongoing' || status === 'completed') {
    pairs.push(['status[]', status]);
  }

  if (sort === 'latest') {
    pairs.push(['order[latestUploadedChapter]', 'desc']);
  } else if (sort === 'rating') {
    pairs.push(['order[rating]', 'desc']);
  } else if (trimmed.length > 0) {
    pairs.push(['order[relevance]', 'desc']);
  } else {
    pairs.push(['order[followedCount]', 'desc']);
  }

  const res = await fetchJson<MangaDexListResponse>(
    `${MANGADEX_API}/manga?${buildQuery(pairs)}`,
    signal
  );

  const items = res.data
    .map((raw) => mapManga(raw))
    .filter((item) => Boolean(item.coverUrl));

  const total = res.total ?? items.length;
  return {
    items,
    total,
    hasMore: offset + res.data.length < total,
  };
}
