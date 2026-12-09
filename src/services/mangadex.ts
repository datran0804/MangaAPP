import { Platform } from 'react-native';

import type {
  ChapterFeedResponse,
  ChapterItem,
  ContinueReadingItem,
  HomeFeedData,
  MangaItem,
} from '@/types/manga';

const MANGADEX_API = Platform.OS === 'web' ? '/api/mangadex' : 'https://api.mangadex.org';
const MANGADEX_COVERS =
  Platform.OS === 'web' ? '/api/cover' : 'https://uploads.mangadex.org/covers';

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
}

interface MangaDexDetailResponse {
  data: MangaDexMangaRaw;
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

function getCleanDescription(attributes: MangaDexMangaRaw['attributes']): string {
  const raw =
    attributes.description?.en ??
    Object.values(attributes.description ?? {}).find((v) => Boolean(v)) ??
    '';
  return raw
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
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

async function fetchJson<T>(url: string, signal?: AbortSignal): Promise<T> {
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
  return (await res.json()) as T;
}

export async function fetchMangaStatistics(
  ids: string[],
  signal?: AbortSignal
): Promise<Record<string, MangaStats>> {
  if (ids.length === 0) return {};
  const qs = ids.map((id) => `manga[]=${encodeURIComponent(id)}`).join('&');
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

export async function fetchHomeFeed(signal?: AbortSignal): Promise<HomeFeedData> {
  const popularUrl =
    `${MANGADEX_API}/manga?limit=12&includes[]=cover_art&includes[]=author` +
    `&order[followedCount]=desc&contentRating[]=safe&contentRating[]=suggestive&hasAvailableChapters=true`;
  const latestUrl =
    `${MANGADEX_API}/manga?limit=8&includes[]=cover_art&includes[]=author` +
    `&order[latestUploadedChapter]=desc&contentRating[]=safe&contentRating[]=suggestive&hasAvailableChapters=true`;

  const [popularRes, latestRes] = await Promise.all([
    fetchJson<MangaDexListResponse>(popularUrl, signal),
    fetchJson<MangaDexListResponse>(latestUrl, signal),
  ]);

  const popularIds = popularRes.data.map((m) => m.id);
  const stats = await fetchMangaStatistics(popularIds, signal);

  const popularItems = popularRes.data
    .map((raw) => mapManga(raw, stats[raw.id]))
    .filter((item) => Boolean(item.coverUrl));

  const latestItems = latestRes.data
    .map((raw) => mapManga(raw))
    .filter((item) => Boolean(item.coverUrl));

  const spotlight =
    popularItems.find((item) => item.description.length > 0) ?? popularItems[0] ?? null;

  const continuePool = popularItems.filter((item) => item.id !== spotlight?.id).slice(0, 4);

  const continueReading: ContinueReadingItem[] = continuePool.map((item, idx) => ({
    ...item,
    currentChapter: CONTINUE_PRESETS[idx]?.currentChapter ?? 'Ch. 1',
    progress: CONTINUE_PRESETS[idx]?.progress ?? 0.5,
  }));

  const trending = popularItems.slice(0, 8);
  const recentlyUpdated = latestItems.slice(0, 6);

  return {
    spotlight,
    continueReading,
    trending,
    recentlyUpdated,
  };
}

export async function fetchMangaById(id: string, signal?: AbortSignal): Promise<MangaItem> {
  const url = `${MANGADEX_API}/manga/${encodeURIComponent(id)}?includes[]=cover_art&includes[]=author&includes[]=artist`;
  const [detailRes, stats] = await Promise.all([
    fetchJson<MangaDexDetailResponse>(url, signal),
    fetchMangaStatistics([id], signal),
  ]);
  return mapManga(detailRes.data, stats[id]);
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

  const buildUrl = (langs: string[]) => {
    const langParams = langs.map((l) => `translatedLanguage[]=${encodeURIComponent(l)}`).join('&');
    const langQuery = langParams ? `&${langParams}` : '';
    return (
      `${MANGADEX_API}/manga/${encodeURIComponent(mangaId)}/feed` +
      `?limit=${limit}&offset=${offset}&order[chapter]=${order}` +
      `&includes[]=scanlation_group&contentRating[]=safe&contentRating[]=suggestive&contentRating[]=erotica${langQuery}`
    );
  };

  let res = await fetchJson<MangaDexChapterFeedRawResponse>(buildUrl(languages), signal);
  if ((res.total ?? res.data.length) === 0 && offset === 0 && languages.length > 0) {
    res = await fetchJson<MangaDexChapterFeedRawResponse>(buildUrl([]), signal);
  }

  const chapters = res.data.map(mapChapter);
  const total = res.total ?? chapters.length;
  return {
    chapters,
    total,
    hasMore: offset + chapters.length < total,
  };
}
