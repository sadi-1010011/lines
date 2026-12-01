import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'motion/react';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Flag,
  Music,
  Pencil,
  RotateCcw,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { AUDIO_MOODS, MOODS } from '../../data/catalog';
import type {
  CategoryFilter,
  MoodKey,
  QuoteCard,
  ReactionKey,
  SourceReport,
} from '../../types';
import { resolveQuoteArtwork } from '../../utils/artworkResolver';
import { isSeededQuoteId } from '../../utils/firebasePosts';
import { MOOD_ACCENTS } from '../../utils/moodStyles';
import {
  CATEGORY_FILTERS,
  formatQuoteProvenance,
  getQuoteCategory,
} from '../../utils/quoteMeta';
import { QuoteCardFrame } from '../QuoteCardFrame';

type OriginFilter = 'all' | 'custom' | 'curated' | 'hidden' | 'flagged';
type SortOption = 'default' | 'show' | 'reactions';

interface AdminPostListProps {
  quotes: QuoteCard[];
  remoteIdSet: Set<string>;
  reportedIssues: SourceReport[];
  reduceMotion: boolean;
  audioEnabled: boolean;
  userReactions: Record<string, ReactionKey[]>;
  onToggleAudio: () => void;
  onToggleReaction: (quoteId: string, key: ReactionKey) => void;
  onEditPost: (quote: QuoteCard) => void;
  onToggleHidePost: (quote: QuoteCard) => Promise<void>;
  onDeleteOrResetPost: (quote: QuoteCard) => Promise<void>;
  onCreateNewClick: () => void;
  onJumpToFeed: (quoteId: string) => void;
  onOpenSave: (quote: QuoteCard) => void;
  onOpenShare: (quote: QuoteCard) => void;
  onOpenSource: (quote: QuoteCard) => void;
}

export function AdminPostList({
  quotes,
  remoteIdSet,
  reportedIssues,
  reduceMotion,
  audioEnabled,
  userReactions,
  onToggleAudio,
  onToggleReaction,
  onEditPost,
  onToggleHidePost,
  onDeleteOrResetPost,
  onCreateNewClick,
  onJumpToFeed,
  onOpenSave,
  onOpenShare,
  onOpenSource,
}: AdminPostListProps) {
  const [search, setSearch] = useState('');
  const [moodFilter, setMoodFilter] = useState<MoodKey>('for-you');
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('all');
  const [originFilter, setOriginFilter] = useState<OriginFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('default');
  const [previewQuote, setPreviewQuote] = useState<QuoteCard | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!previewQuote) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPreviewQuote(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [previewQuote]);

  const reportCountByQuote = useMemo(() => {
    const map = new Map<string, number>();
    reportedIssues.forEach((rep) => {
      map.set(rep.quoteId, (map.get(rep.quoteId) || 0) + 1);
    });
    return map;
  }, [reportedIssues]);

  const filteredQuotes = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = quotes.filter((item) => {
      if (categoryFilter !== 'all' && getQuoteCategory(item) !== categoryFilter) {
        return false;
      }
      if (moodFilter !== 'for-you' && !item.moods.includes(moodFilter)) {
        return false;
      }
      if (originFilter === 'custom' && !item.isCustom) return false;
      if (originFilter === 'curated' && item.isCustom) return false;
      if (originFilter === 'hidden' && !item.isHidden) return false;
      if (originFilter === 'flagged' && !reportCountByQuote.has(item.id)) {
        return false;
      }

      if (!q) return true;
      return (
        item.text.toLowerCase().includes(q) ||
        item.character.toLowerCase().includes(q) ||
        item.show.toLowerCase().includes(q) ||
        item.episodeTitle.toLowerCase().includes(q) ||
        item.id.toLowerCase().includes(q)
      );
    });

    if (sortBy === 'show') {
      return [...list].sort((a, b) => a.show.localeCompare(b.show));
    }
    if (sortBy === 'reactions') {
      return [...list].sort((a, b) => {
        const sumA =
          a.baseReactions.fire + a.baseReactions.cry + a.baseReactions.skull;
        const sumB =
          b.baseReactions.fire + b.baseReactions.cry + b.baseReactions.skull;
        return sumB - sumA;
      });
    }
    return list;
  }, [
    quotes,
    search,
    categoryFilter,
    moodFilter,
    originFilter,
    sortBy,
    reportCountByQuote,
  ]);

  const handleToggleHide = async (quote: QuoteCard) => {
    setBusyId(quote.id);
    try {
      await onToggleHidePost(quote);
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmAction = async (quote: QuoteCard) => {
    setBusyId(quote.id);
    try {
      await onDeleteOrResetPost(quote);
      setConfirmDeleteId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-5">
      {/* Search, origin & sort controls */}
      <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4 dark:border-[#23232C] dark:bg-[#111116]">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#8E8E98]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search quote, character, show, episode, or ID..."
              className="w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] py-2.5 pr-9 pl-10 text-[16px] text-[#121216] placeholder:text-[#8E8E98] focus:border-[#E11D48] focus:outline-none sm:text-sm dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label="Clear search"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-lg p-1 text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={originFilter}
              onChange={(e) => setOriginFilter(e.target.value as OriginFilter)}
              aria-label="Filter by post origin"
              className="min-h-[40px] rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3 text-xs font-medium text-[#121216] focus:border-[#E11D48] focus:outline-none dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
            >
              <option value="all">All sources</option>
              <option value="custom">Custom posts</option>
              <option value="curated">Seeded catalog</option>
              <option value="hidden">Hidden only</option>
              <option value="flagged">Flagged reports</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              aria-label="Sort posts"
              className="min-h-[40px] rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3 text-xs font-medium text-[#121216] focus:border-[#E11D48] focus:outline-none dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
            >
              <option value="default">Sort: Feed order</option>
              <option value="show">Sort: Show (A–Z)</option>
              <option value="reactions">Sort: Most reacted</option>
            </select>
          </div>
        </div>

        {/* Mood filter strip */}
        <div className="no-scrollbar mt-3 flex items-center gap-1.5 overflow-x-auto pt-1">
          {MOODS.map((m) => {
            const active = moodFilter === m.key;
            const accent = MOOD_ACCENTS[m.key];
            return (
              <button
                key={m.key}
                type="button"
                onClick={() => setMoodFilter(m.key)}
                className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#E11D48] bg-[#E11D48] text-white'
                    : 'border-[#E5E3DC] bg-[#F8F7F4] text-[#646470] hover:text-[#121216] dark:border-[#252530] dark:bg-[#17171F] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                }`}
              >
                <span
                  aria-hidden="true"
                  className={`h-1.5 w-1.5 rounded-full ${
                    active ? 'bg-white' : accent.dotClass
                  }`}
                />
                <span>{m.key === 'for-you' ? 'All moods' : m.shortLabel}</span>
              </button>
            );
          })}
        </div>

        {/* Category filter strip */}
        <div className="no-scrollbar mt-2 flex items-center gap-1.5 overflow-x-auto pt-1">
          {CATEGORY_FILTERS.map((cat) => {
            const active = categoryFilter === cat.key;
            return (
              <button
                key={cat.key}
                type="button"
                onClick={() => setCategoryFilter(cat.key)}
                className={`inline-flex min-h-[30px] shrink-0 items-center rounded-lg border px-2.5 py-1 text-[11px] font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'border-[#121216] bg-[#121216] text-[#F5F4F0] dark:border-[#F5F4F0] dark:bg-[#F5F4F0] dark:text-[#0B0B0F]'
                    : 'border-[#E5E3DC] bg-[#F8F7F4] text-[#646470] hover:text-[#121216] dark:border-[#252530] dark:bg-[#17171F] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results header */}
      <div className="flex items-center justify-between px-1 text-xs text-[#646470] dark:text-[#9A9AA6]">
        <span className="font-code">
          Showing {filteredQuotes.length} of {quotes.length} posts
        </span>
        {(search ||
          categoryFilter !== 'all' ||
          moodFilter !== 'for-you' ||
          originFilter !== 'all') && (
          <button
            type="button"
            onClick={() => {
              setSearch('');
              setCategoryFilter('all');
              setMoodFilter('for-you');
              setOriginFilter('all');
            }}
            className="font-medium text-[#BE123C] hover:underline dark:text-[#FB7185]"
          >
            Reset filters
          </button>
        )}
      </div>

      {/* Empty state */}
      {filteredQuotes.length === 0 ? (
        <div className="rounded-2xl border border-[#E5E3DC] bg-white p-10 text-center dark:border-[#23232C] dark:bg-[#111116]">
          <Sparkles className="mx-auto h-7 w-7 text-[#646470] dark:text-[#9A9AA6]" />
          <h3 className="font-editorial mt-3 text-xl font-semibold">
            No matching posts
          </h3>
          <p className="mx-auto mt-1.5 max-w-sm text-xs text-[#646470] sm:text-sm dark:text-[#9A9AA6]">
            Try adjusting your search or filters, or publish a new quote card.
          </p>
          <div className="mt-5 flex justify-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setMoodFilter('for-you');
                setOriginFilter('all');
              }}
              className="min-h-[40px] rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-4 text-xs font-medium text-[#121216] dark:border-[#252530] dark:bg-[#17171F] dark:text-[#F5F4F0]"
            >
              Reset filters
            </button>
            <button
              type="button"
              onClick={onCreateNewClick}
              className="min-h-[40px] rounded-xl bg-[#E11D48] px-4 text-xs font-semibold text-white hover:bg-[#BE123C]"
            >
              Create new post
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {filteredQuotes.map((quote) => {
            const art = resolveQuoteArtwork(quote);
            const isSeeded = isSeededQuoteId(quote.id);
            const hasRemoteOverride = isSeeded && remoteIdSet.has(quote.id);
            const reportCount = reportCountByQuote.get(quote.id) || 0;
            const audioMeta = AUDIO_MOODS.find((a) => a.id === quote.audioMood);
            const isBusy = busyId === quote.id;

            return (
              <div
                key={quote.id}
                className={`group rounded-2xl border bg-white p-4 transition-colors dark:bg-[#111116] ${
                  quote.isHidden
                    ? 'border-dashed border-[#CFCBC0] opacity-70 dark:border-[#2E2E3A]'
                    : 'border-[#E5E3DC] hover:border-[#CFCBC0] dark:border-[#23232C] dark:hover:border-[#343442]'
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
                  {/* Thumbnail */}
                  <button
                    type="button"
                    onClick={() => setPreviewQuote(quote)}
                    className="relative h-28 w-20 shrink-0 overflow-hidden rounded-xl border border-black/10 text-left dark:border-white/10"
                    style={{ background: art.fallbackGradient }}
                    title="Preview card"
                  >
                    <img
                      src={art.src}
                      alt={quote.show}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-0 bottom-0 h-1"
                      style={{ backgroundColor: art.accentHex }}
                    />
                  </button>

                  {/* Main Metadata */}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {quote.isCustom ? (
                        <span className="rounded-md bg-[#E11D48]/12 px-2 py-0.5 text-[10px] font-semibold text-[#BE123C] dark:text-[#FB7185]">
                          Custom
                        </span>
                      ) : (
                        <span className="rounded-md bg-black/[0.05] px-2 py-0.5 text-[10px] font-medium text-[#646470] dark:bg-white/[0.07] dark:text-[#9A9AA6]">
                          {hasRemoteOverride ? 'Curated · Edited' : 'Curated'}
                        </span>
                      )}

                      {quote.isHidden && (
                        <span className="rounded-md bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                          Hidden from feed
                        </span>
                      )}

                      {quote.verified && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          <CheckCircle2 className="h-3 w-3" />
                          Verified
                        </span>
                      )}

                      {reportCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-md bg-rose-500/12 px-2 py-0.5 text-[10px] font-semibold text-rose-700 dark:text-rose-300">
                          <Flag className="h-3 w-3" />
                          {reportCount} {reportCount === 1 ? 'report' : 'reports'}
                        </span>
                      )}
                    </div>

                    <p className="font-editorial mt-2 line-clamp-2 text-base font-medium text-[#121216] dark:text-[#F5F4F0]">
                      “{quote.text}”
                    </p>

                    <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#646470] dark:text-[#9A9AA6]">
                      <span className="font-semibold text-[#121216] dark:text-[#F5F4F0]">
                        {quote.character}
                      </span>
                      <span>·</span>
                      <span>{quote.show}</span>
                      <span>·</span>
                      <span className="font-code text-[11px]">
                        {formatQuoteProvenance(quote).compactLine}
                      </span>
                      <span className="rounded-md bg-black/5 px-1.5 py-0.5 text-[10px] font-medium text-[#646470] dark:bg-white/8 dark:text-[#9A9AA6]">
                        {formatQuoteProvenance(quote).categoryLabel}
                      </span>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                      {quote.moods.map((m) => (
                        <span
                          key={m}
                          className={`rounded-lg px-2 py-0.5 text-[11px] font-medium ${MOOD_ACCENTS[m].badgeClass}`}
                        >
                          {m}
                        </span>
                      ))}
                      <span className="inline-flex items-center gap-1 rounded-lg border border-[#E5E3DC] px-2 py-0.5 text-[11px] text-[#646470] dark:border-[#252530] dark:text-[#9A9AA6]">
                        <Music className="h-3 w-3" />
                        <span className="max-w-[140px] truncate">
                          {quote.customAudioTitle || audioMeta?.label || quote.audioMood}
                        </span>
                      </span>
                      <span className="font-code text-[11px] text-[#8E8E98] dark:text-[#6E6E7C]">
                        🔥 {quote.baseReactions.fire} · 😭 {quote.baseReactions.cry} · 💀{' '}
                        {quote.baseReactions.skull}
                      </span>
                    </div>
                  </div>

                  {/* Row Actions */}
                  <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => setPreviewQuote(quote)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3 text-xs font-medium text-[#121216] transition-colors hover:border-[#CFCBC0] dark:border-[#252530] dark:bg-[#17171F] dark:text-[#F5F4F0]"
                      >
                        <Eye className="h-3.5 w-3.5" />
                        <span>Preview</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onEditPost(quote)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3 text-xs font-medium text-[#121216] transition-colors hover:border-[#E11D48] hover:text-[#BE123C] dark:border-[#252530] dark:bg-[#17171F] dark:text-[#F5F4F0] dark:hover:border-[#FB7185] dark:hover:text-[#FB7185]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>Edit</span>
                      </button>
                    </div>

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleHide(quote)}
                        className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3 text-xs font-medium text-[#646470] transition-colors hover:text-[#121216] disabled:opacity-50 dark:border-[#252530] dark:bg-[#111116] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]"
                      >
                        {quote.isHidden ? (
                          <>
                            <Eye className="h-3.5 w-3.5" />
                            <span>Restore</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3.5 w-3.5" />
                            <span>Hide</span>
                          </>
                        )}
                      </button>

                      {(quote.isCustom || hasRemoteOverride) && (
                        <AnimatePresence mode="wait" initial={false}>
                          {confirmDeleteId === quote.id ? (
                            <motion.div
                              key="confirm"
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              className="flex items-center gap-1"
                            >
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => void handleConfirmAction(quote)}
                                className="min-h-[36px] rounded-xl bg-[#E11D48] px-3 text-xs font-semibold text-white hover:bg-[#BE123C]"
                              >
                                {quote.isCustom ? 'Confirm delete' : 'Confirm reset'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="min-h-[36px] rounded-xl px-2.5 text-xs text-[#646470] hover:bg-black/5 dark:text-[#9A9AA6] dark:hover:bg-white/10"
                              >
                                Cancel
                              </button>
                            </motion.div>
                          ) : (
                            <motion.button
                              key="trigger"
                              initial={{ opacity: 0, scale: 0.95 }}
                              animate={{ opacity: 1, scale: 1 }}
                              exit={{ opacity: 0, scale: 0.95 }}
                              type="button"
                              onClick={() => setConfirmDeleteId(quote.id)}
                              className="inline-flex min-h-[36px] items-center gap-1 rounded-xl border border-[#E5E3DC] bg-white px-2.5 text-xs font-medium text-[#646470] transition-colors hover:border-[#E11D48] hover:text-[#BE123C] dark:border-[#252530] dark:bg-[#111116] dark:text-[#9A9AA6] dark:hover:border-[#FB7185] dark:hover:text-[#FB7185]"
                              title={
                                quote.isCustom
                                  ? 'Delete custom post'
                                  : 'Reset seeded post to original'
                              }
                            >
                              {quote.isCustom ? (
                                <Trash2 className="h-3.5 w-3.5" />
                              ) : (
                                <RotateCcw className="h-3.5 w-3.5" />
                              )}
                            </motion.button>
                          )}
                        </AnimatePresence>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full-card Preview Lightbox (portaled to document.body so ancestor transforms/filters never trap position:fixed) */}
      {typeof document !== 'undefined' &&
        createPortal(
          <AnimatePresence>
            {previewQuote && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
                role="dialog"
                aria-modal="true"
                aria-label="Quote card preview"
                onClick={() => setPreviewQuote(null)}
              >
                <motion.div
                  initial={{ opacity: 0, scale: 0.94, y: 16 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.95, y: 12 }}
                  transition={{ type: 'spring', damping: 28, stiffness: 320 }}
                  className="relative aspect-[9/16] h-[82dvh] max-h-[720px] w-auto max-w-full overflow-hidden rounded-2xl border border-white/15 shadow-2xl"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setPreviewQuote(null)}
                    aria-label="Close preview"
                    className="absolute top-3 right-3 z-40 flex h-10 w-10 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-md ring-1 ring-white/20 hover:bg-black/80"
                  >
                    <X className="h-4 w-4" />
                  </button>

                  {!previewQuote.isHidden && (
                    <button
                      type="button"
                      onClick={() => {
                        const id = previewQuote.id;
                        setPreviewQuote(null);
                        onJumpToFeed(id);
                      }}
                      className="absolute top-3 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#E11D48] px-3.5 py-1.5 text-xs font-semibold text-white shadow-lg hover:bg-[#BE123C]"
                    >
                      Open in Feed
                    </button>
                  )}

                  <QuoteCardFrame
                    quote={previewQuote}
                    isActive={true}
                    reduceMotion={reduceMotion}
                    isSaved={false}
                    activeReactions={userReactions[previewQuote.id] || []}
                    audioEnabled={audioEnabled}
                    onToggleAudio={onToggleAudio}
                    onToggleReaction={onToggleReaction}
                    onOpenSave={onOpenSave}
                    onOpenShare={onOpenShare}
                    onOpenSource={onOpenSource}
                  />
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </div>
  );
}
