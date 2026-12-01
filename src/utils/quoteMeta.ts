import type { CategoryFilter, QuoteCard, QuoteCategory } from '../types';

export interface QuoteCategoryMeta {
  key: QuoteCategory;
  label: string;
  shortLabel: string;
  provenanceMode: 'episodic' | 'film';
}

export const QUOTE_CATEGORIES: QuoteCategoryMeta[] = [
  {
    key: 'anime',
    label: 'Anime',
    shortLabel: 'Anime',
    provenanceMode: 'episodic',
  },
  {
    key: 'movies',
    label: 'Movies',
    shortLabel: 'Movies',
    provenanceMode: 'film',
  },
  {
    key: 'series',
    label: 'Series',
    shortLabel: 'Series',
    provenanceMode: 'episodic',
  },
  {
    key: 'animated-films',
    label: 'Animated Films',
    shortLabel: 'Animated',
    provenanceMode: 'film',
  },
  {
    key: 'web-series',
    label: 'Web Series',
    shortLabel: 'Web Series',
    provenanceMode: 'episodic',
  },
];

export const CATEGORY_FILTERS: {
  key: CategoryFilter;
  label: string;
  shortLabel: string;
}[] = [
  { key: 'all', label: 'All', shortLabel: 'All' },
  ...QUOTE_CATEGORIES.map((c) => ({
    key: c.key,
    label: c.label,
    shortLabel: c.shortLabel,
  })),
];

const CATEGORY_MAP = new Map<QuoteCategory, QuoteCategoryMeta>(
  QUOTE_CATEGORIES.map((item) => [item.key, item])
);

const VALID_CATEGORIES = new Set<string>(QUOTE_CATEGORIES.map((c) => c.key));

export function normalizeQuoteCategory(value: unknown): QuoteCategory {
  if (typeof value === 'string' && VALID_CATEGORIES.has(value)) {
    return value as QuoteCategory;
  }
  return 'anime';
}

export function getQuoteCategory(quote: Pick<QuoteCard, 'category'>): QuoteCategory {
  return normalizeQuoteCategory(quote.category);
}

export function getCategoryMeta(category: QuoteCategory): QuoteCategoryMeta {
  return CATEGORY_MAP.get(category) ?? QUOTE_CATEGORIES[0];
}

export function isFilmCategory(category: QuoteCategory): boolean {
  return getCategoryMeta(category).provenanceMode === 'film';
}

export interface FormattedProvenance {
  category: QuoteCategory;
  categoryLabel: string;
  isFilm: boolean;
  /** Short badge string, e.g. "S02 · E04" or "2018 · Film" */
  shortCode: string;
  /** Full provenance line, e.g. "S02 · E04 · 16:48" or "2018 · Film · 42:15" */
  compactLine: string;
  /** Secondary detail label, e.g. "Episode: Hidden Inventory 4" or "Scene: Leap of Faith" */
  detailLine: string;
  /** Parenthetical for plain-text share, e.g. "S02 E04, 16:48" or "2018, 42:15" */
  shareParen: string;
}

export function formatQuoteProvenance(quote: QuoteCard): FormattedProvenance {
  const category = getQuoteCategory(quote);
  const meta = getCategoryMeta(category);
  const isFilm = meta.provenanceMode === 'film';

  if (isFilm) {
    const year = quote.releaseYear?.trim() || quote.season?.trim();
    const shortParts = [year, meta.shortLabel === 'Animated' ? 'Animated Film' : 'Film'].filter(Boolean);
    const shortCode = shortParts.join(' · ');
    const compactParts = [...shortParts, quote.timestamp?.trim()].filter(Boolean);
    const sceneTitle = quote.episodeTitle?.trim();
    const detailLine = sceneTitle ? `Scene: ${sceneTitle}` : meta.label;
    const shareParts = [year || meta.label, quote.timestamp?.trim()].filter(Boolean);

    return {
      category,
      categoryLabel: meta.label,
      isFilm: true,
      shortCode,
      compactLine: compactParts.join(' · '),
      detailLine,
      shareParen: shareParts.join(', '),
    };
  }

  const season = quote.season?.trim();
  const episode = quote.episode?.trim();
  const shortCode = [season, episode].filter(Boolean).join(' · ') || meta.label;
  const compactParts = [season, episode, quote.timestamp?.trim()].filter(Boolean);
  const epTitle = quote.episodeTitle?.trim();
  const detailLine = epTitle ? `Episode: ${epTitle}` : meta.label;
  const epCompact = [season, episode].filter(Boolean).join(' ');
  const shareParts = [epCompact || meta.label, quote.timestamp?.trim()].filter(Boolean);

  return {
    category,
    categoryLabel: meta.label,
    isFilm: false,
    shortCode,
    compactLine: compactParts.join(' · '),
    detailLine,
    shareParen: shareParts.join(', '),
  };
}
