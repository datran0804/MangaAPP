export interface MangaItem {
  id: string;
  title: string;
  altTitle: string | null;
  description: string;
  coverUrl: string;
  thumbUrl: string;
  primaryGenre: string;
  genres: string[];
  status: string;
  year: number | null;
  lastChapter: string | null;
  author: string;
  rating: number | null;
  follows: number | null;
  availableLanguages: string[];
  titlesByLang?: Record<string, string>;
  descriptionsByLang?: Record<string, string>;
  updatedAt: string;
}

export interface ContinueReadingItem extends MangaItem {
  currentChapter: string;
  progress: number;
}

export interface HomeFeedData {
  spotlight: MangaItem | null;
  spotlights: MangaItem[];
  continueReading: ContinueReadingItem[];
  trending: MangaItem[];
  recentlyUpdated: MangaItem[];
}

export interface ChapterItem {
  id: string;
  chapter: string | null;
  volume: string | null;
  title: string | null;
  pages: number;
  translatedLanguage: string;
  publishAt: string;
  scanlationGroup: string | null;
  externalUrl: string | null;
}

export interface ChapterFeedResponse {
  chapters: ChapterItem[];
  total: number;
  hasMore: boolean;
}

export interface ChapterPagesResponse {
  chapterId: string;
  pages: string[];
  totalPages: number;
}

export interface GenreTag {
  id: string;
  name: string;
}

export type ExploreSortKey = 'popular' | 'latest' | 'rating';
export type ExploreStatusKey = 'all' | 'ongoing' | 'completed';

export interface MangaSearchResponse {
  items: MangaItem[];
  total: number;
  hasMore: boolean;
}
