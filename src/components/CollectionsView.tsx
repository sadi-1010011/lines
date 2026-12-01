import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Pencil,
  Plus,
  Share2,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { ARTWORKS, MOODS } from '../data/catalog';
import type { Collection, QuoteCard, ReactionKey, SpecificMood } from '../types';
import { resolveQuoteArtwork } from '../utils/artworkResolver';
import { MOOD_ACCENTS } from '../utils/moodStyles';
import { formatQuoteProvenance } from '../utils/quoteMeta';
import { QuoteCardFrame } from './QuoteCardFrame';

interface CollectionsViewProps {
  quotes: QuoteCard[];
  collections: Collection[];
  reduceMotion: boolean;
  userReactions: Record<string, ReactionKey[]>;
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onToggleReaction: (quoteId: string, key: ReactionKey) => void;
  onCreateCollection: (name: string, description: string) => void;
  onRenameCollection: (id: string, name: string, description: string) => void;
  onDeleteCollection: (id: string) => void;
  onRemoveQuoteFromCollection: (collectionId: string, quoteId: string) => void;
  onOpenSave: (quote: QuoteCard) => void;
  onOpenShare: (quote: QuoteCard) => void;
  onOpenSource: (quote: QuoteCard) => void;
  onGoToFeed: () => void;
}

export function CollectionsView({
  quotes,
  collections,
  reduceMotion,
  userReactions,
  audioEnabled,
  onToggleAudio,
  onToggleReaction,
  onCreateCollection,
  onRenameCollection,
  onDeleteCollection,
  onRemoveQuoteFromCollection,
  onOpenSave,
  onOpenShare,
  onOpenSource,
  onGoToFeed,
}: CollectionsViewProps) {
  const [selectedCollectionId, setSelectedCollectionId] = useState<string | null>(null);
  const [lightboxQuote, setLightboxQuote] = useState<QuoteCard | null>(null);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editDesc, setEditDesc] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  useEffect(() => {
    if (!lightboxQuote) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setLightboxQuote(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [lightboxQuote]);

  const quoteMap = useMemo(
    () => new Map(quotes.map((q) => [q.id, q])),
    [quotes]
  );
  const activeCollection = collections.find((c) => c.id === selectedCollectionId) || null;

  const isQuoteSaved = (quoteId: string) =>
    collections.some((c) => c.quoteIds.includes(quoteId));

  // Read-only personal taste snapshot derived from already-saved quotes
  const savedUniqueIds = useMemo(
    () => Array.from(new Set(collections.flatMap((c) => c.quoteIds))),
    [collections]
  );

  const tasteSnapshot = useMemo(() => {
    const showCounts = new Map<string, number>();
    const moodCounts = new Map<SpecificMood, number>();

    savedUniqueIds.forEach((id) => {
      const q = quoteMap.get(id);
      if (!q) return;
      showCounts.set(q.show, (showCounts.get(q.show) || 0) + 1);
      q.moods.forEach((m) => moodCounts.set(m, (moodCounts.get(m) || 0) + 1));
    });

    const topShow = Array.from(showCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
    const topMoodKey = Array.from(moodCounts.entries()).sort((a, b) => b[1] - a[1])[0]?.[0];
    const topMoodMeta = topMoodKey
      ? MOODS.find((m) => m.key === topMoodKey)
      : undefined;

    return { topShow, topMoodKey, topMoodMeta };
  }, [savedUniqueIds, quoteMap]);

  const activeCollectionArtwork = useMemo(() => {
    if (!activeCollection) return ARTWORKS.coastal_dawn;
    const first = activeCollection.quoteIds.length
      ? quoteMap.get(activeCollection.quoteIds[0])
      : undefined;
    return first ? resolveQuoteArtwork(first) : ARTWORKS.coastal_dawn;
  }, [activeCollection, quoteMap]);

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onCreateCollection(newName.trim(), newDesc.trim());
    setNewName('');
    setNewDesc('');
    setShowCreateForm(false);
  };

  const startEdit = (col: Collection) => {
    setEditingId(col.id);
    setEditName(col.name);
    setEditDesc(col.description);
    setConfirmDeleteId(null);
  };

  const handleRename = (e: FormEvent) => {
    e.preventDefault();
    if (!editingId || !editName.trim()) return;
    onRenameCollection(editingId, editName.trim(), editDesc.trim());
    setEditingId(null);
  };

  const handleConfirmDelete = (id: string) => {
    onDeleteCollection(id);
    setConfirmDeleteId(null);
    if (selectedCollectionId === id) {
      setSelectedCollectionId(null);
    }
  };

  const totalSavedUnique = savedUniqueIds.length;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-5 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-6 lg:px-8 lg:py-8 lg:pb-12">
      <AnimatePresence mode="wait">
        {activeCollection ? (
          <motion.div
            key={`detail-${activeCollection.id}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            <button
              type="button"
              onClick={() => {
                setSelectedCollectionId(null);
                setEditingId(null);
                setConfirmDeleteId(null);
              }}
              className="group inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-[#646470] transition-colors hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]"
            >
              <ArrowLeft className="h-4 w-4 transition-transform duration-150 group-hover:-translate-x-0.5" />
              <span>All collections</span>
            </button>

            {/* Atmospheric collection detail hero */}
            <div className="relative mt-3 overflow-hidden rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6 dark:border-[#23232C] dark:bg-[#111116]">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute -right-12 -top-12 h-48 w-48 rounded-full opacity-20 blur-3xl dark:opacity-28"
                style={{ background: activeCollectionArtwork.accentHex }}
              />

              <div className="relative flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                {editingId === activeCollection.id ? (
                  <form onSubmit={handleRename} className="w-full max-w-lg space-y-2.5">
                    <input
                      type="text"
                      autoFocus
                      maxLength={40}
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      className="w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3.5 py-2 text-[16px] sm:text-lg font-semibold text-[#121216] focus:border-[#E11D48] focus:outline-none dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
                    />
                    <input
                      type="text"
                      maxLength={90}
                      value={editDesc}
                      onChange={(e) => setEditDesc(e.target.value)}
                      placeholder="Collection note"
                      className="w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3.5 py-2 text-[16px] sm:text-sm text-[#121216] focus:border-[#E11D48] focus:outline-none dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
                    />
                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="submit"
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white hover:bg-[#BE123C]"
                      >
                        <Check className="h-3.5 w-3.5" />
                        <span>Save changes</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditingId(null)}
                        className="min-h-[40px] rounded-xl px-3 py-2 text-xs font-medium text-[#646470] hover:bg-black/5 dark:text-[#9A9AA6] dark:hover:bg-white/10"
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <div>
                    <h1 className="font-editorial text-2xl font-semibold tracking-tight text-[#121216] sm:text-3xl dark:text-[#F5F4F0]">
                      {activeCollection.name}
                    </h1>
                    {activeCollection.description && (
                      <p className="mt-1.5 text-sm text-[#646470] dark:text-[#9A9AA6]">
                        {activeCollection.description}
                      </p>
                    )}
                    <p className="font-code mt-2 text-xs text-[#646470] dark:text-[#9A9AA6]">
                      {activeCollection.quoteIds.length}{' '}
                      {activeCollection.quoteIds.length === 1 ? 'saved line' : 'saved lines'}
                    </p>
                  </div>
                )}

                {editingId !== activeCollection.id && (
                  <div className="flex flex-wrap items-center gap-2">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() => startEdit(activeCollection)}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3.5 py-2 text-xs font-medium text-[#121216] transition-colors hover:border-[#CFCBC0] whitespace-nowrap dark:border-[#252530] dark:bg-[#17171F] dark:text-[#F5F4F0]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Rename</span>
                    </motion.button>

                    <AnimatePresence mode="wait" initial={false}>
                      {confirmDeleteId === activeCollection.id ? (
                        <motion.div
                          key="confirm-del"
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.15 }}
                          className="flex items-center gap-1.5"
                        >
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(activeCollection.id)}
                            className="min-h-[44px] rounded-xl bg-[#E11D48] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#BE123C] whitespace-nowrap"
                          >
                            Confirm delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="min-h-[44px] rounded-xl px-3 py-2 text-xs font-medium text-[#646470] hover:bg-black/5 dark:text-[#9A9AA6] dark:hover:bg-white/10"
                          >
                            Cancel
                          </button>
                        </motion.div>
                      ) : (
                        <motion.button
                          key="init-del"
                          initial={{ opacity: 0, scale: 0.95 }}
                          animate={{ opacity: 1, scale: 1 }}
                          exit={{ opacity: 0, scale: 0.95 }}
                          transition={{ duration: 0.15 }}
                          type="button"
                          whileTap={{ scale: 0.97 }}
                          onClick={() => setConfirmDeleteId(activeCollection.id)}
                          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3.5 py-2 text-xs font-medium text-[#646470] transition-colors hover:border-[#E11D48] hover:text-[#BE123C] whitespace-nowrap dark:border-[#252530] dark:bg-[#17171F] dark:text-[#9A9AA6] dark:hover:border-[#FB7185] dark:hover:text-[#FB7185]"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                          <span>Delete</span>
                        </motion.button>
                      )}
                    </AnimatePresence>
                  </div>
                )}
              </div>
            </div>

            {activeCollection.quoteIds.length === 0 ? (
              <div className="mt-8 rounded-2xl border border-[#E5E3DC] bg-white p-8 sm:p-10 text-center dark:border-[#23232C] dark:bg-[#111116]">
                <Bookmark className="mx-auto h-7 w-7 text-[#646470] dark:text-[#9A9AA6]" />
                <h2 className="font-editorial mt-3 text-xl font-semibold">
                  This shelf is still empty
                </h2>
                <p className="mx-auto mt-1.5 max-w-sm text-sm text-[#646470] dark:text-[#9A9AA6]">
                  Tap Save on any line in the feed to place it into “{activeCollection.name}”.
                </p>
                <button
                  type="button"
                  onClick={onGoToFeed}
                  className="mt-5 min-h-[44px] rounded-xl bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C]"
                >
                  Explore feed
                </button>
              </div>
            ) : (
              <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                {activeCollection.quoteIds.map((qId, idx) => {
                  const quote = quoteMap.get(qId);
                  if (!quote) return null;
                  const artwork = resolveQuoteArtwork(quote);
                  return (
                    <motion.div
                      key={quote.id}
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{
                        duration: 0.3,
                        delay: Math.min(idx * 0.04, 0.24),
                        ease: [0.16, 1, 0.3, 1],
                      }}
                      className="group relative flex flex-col overflow-hidden rounded-2xl border border-[#E5E3DC] bg-[#0A0A0E] text-[#F5F4F0] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl dark:border-[#23232C]"
                    >
                      <button
                        type="button"
                        onClick={() => setLightboxQuote(quote)}
                        className="relative flex aspect-[4/5] w-full flex-col justify-between p-5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
                        style={{ background: artwork.fallbackGradient }}
                      >
                        <img
                          src={artwork.src}
                          alt={artwork.title}
                          referrerPolicy="no-referrer"
                          className="absolute inset-0 h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(180deg, rgba(7,7,10,0.62) 0%, rgba(7,7,10,0.34) 48%, rgba(7,7,10,0.92) 100%)',
                          }}
                        />

                        <div className="relative z-10 text-xs text-[#F5F4F0]/82">
                          {quote.show}
                        </div>

                        <div className="relative z-10">
                          <p
                            className={`${
                              quote.typographyStyle === 'editorial-serif' ||
                              quote.typographyStyle === 'italic-whisper'
                                ? 'font-editorial'
                                : 'font-ui font-semibold'
                            } ${
                              quote.typographyStyle === 'italic-whisper' ? 'italic' : ''
                            } text-lg leading-snug text-[#F5F4F0]`}
                          >
                            <span style={{ color: artwork.accentHex }}>“</span>
                            {quote.text}
                            <span style={{ color: artwork.accentHex }}>”</span>
                          </p>
                          <div className="mt-3 flex items-center gap-2 text-xs font-medium text-[#F5F4F0]/88">
                            <span
                              aria-hidden="true"
                              className="inline-block h-[2px] w-4 rounded-full"
                              style={{ backgroundColor: artwork.accentHex }}
                            />
                            <span>{quote.character}</span>
                            <span className="font-code text-[11px] opacity-75">
                              · {formatQuoteProvenance(quote).shortCode}
                            </span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center justify-between border-t border-white/10 bg-[#111116] px-4 py-2">
                        <button
                          type="button"
                          onClick={() => onOpenShare(quote)}
                          className="inline-flex min-h-[40px] items-center gap-1.5 text-xs font-medium text-[#F5F4F0]/80 transition-colors hover:text-white"
                        >
                          <Share2 className="h-3.5 w-3.5" />
                          <span>Share PNG</span>
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onRemoveQuoteFromCollection(activeCollection.id, quote.id)
                          }
                          className="min-h-[40px] px-2 text-xs text-[#9A9AA6] transition-colors hover:text-[#FB7185]"
                        >
                          Remove
                        </button>
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            )}
          </motion.div>
        ) : (
          <motion.div
            key="overview-grid"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
          >
            <div className="flex flex-col justify-between gap-4 border-b border-[#E5E3DC] pb-6 sm:flex-row sm:items-end dark:border-[#202029]">
              <div>
                <p className="font-code text-xs text-[#646470] dark:text-[#9A9AA6]">
                  {collections.length}{' '}
                  {collections.length === 1 ? 'collection' : 'collections'} ·{' '}
                  {totalSavedUnique} saved {totalSavedUnique === 1 ? 'line' : 'lines'}
                </p>
                <h1 className="font-editorial mt-1.5 text-3xl font-semibold tracking-tight text-[#121216] sm:text-4xl dark:text-[#F5F4F0]">
                  Your collections
                </h1>
                <p className="mt-1.5 text-sm text-[#646470] dark:text-[#9A9AA6]">
                  Named shelves you build by mood, energy, or character. Stored locally on this device.
                </p>
              </div>

              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={() => setShowCreateForm((v) => !v)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 self-start rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(225,29,72,0.25)] transition-colors hover:bg-[#BE123C] whitespace-nowrap sm:self-auto"
              >
                <Plus className="h-4 w-4" />
                <span>New collection</span>
              </motion.button>
            </div>

            {/* Read-only Personal Taste Snapshot strip */}
            {totalSavedUnique > 0 && (tasteSnapshot.topShow || tasteSnapshot.topMoodMeta) && (
              <div className="mt-5 flex flex-wrap items-center gap-2 rounded-2xl border border-[#E5E3DC] bg-white px-4 py-3 text-xs dark:border-[#23232C] dark:bg-[#111116]">
                <span className="inline-flex items-center gap-1.5 font-semibold text-[#121216] dark:text-[#F5F4F0]">
                  <Sparkles className="h-3.5 w-3.5 text-[#E11D48]" />
                  <span>Your taste lean:</span>
                </span>
                {tasteSnapshot.topMoodMeta && tasteSnapshot.topMoodKey && (
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-medium ${MOOD_ACCENTS[tasteSnapshot.topMoodKey].badgeClass}`}
                  >
                    <span
                      className={`h-1.5 w-1.5 rounded-full ${MOOD_ACCENTS[tasteSnapshot.topMoodKey].dotClass}`}
                    />
                    {tasteSnapshot.topMoodMeta.label}
                  </span>
                )}
                {tasteSnapshot.topShow && (
                  <span className="rounded-full border border-[#E5E3DC] bg-[#F8F7F4] px-2.5 py-1 font-medium text-[#3A3A44] dark:border-[#262632] dark:bg-[#181821] dark:text-[#D4D4DE]">
                    Most saved: {tasteSnapshot.topShow}
                  </span>
                )}
              </div>
            )}

            <AnimatePresence>
              {showCreateForm && (
                <motion.form
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.2 }}
                  onSubmit={handleCreate}
                  className="mt-5 grid grid-cols-1 gap-3 rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:grid-cols-12 dark:border-[#252530] dark:bg-[#111116]"
                >
                  <div className="sm:col-span-4">
                    <label
                      htmlFor="col-overview-name"
                      className="block text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
                    >
                      Name
                    </label>
                    <input
                      id="col-overview-name"
                      type="text"
                      autoFocus
                      maxLength={40}
                      value={newName}
                      onChange={(e) => setNewName(e.target.value)}
                      placeholder="e.g. Late-night train ride"
                      className="mt-1.5 w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3.5 py-2.5 text-[16px] sm:text-sm text-[#121216] focus:border-[#E11D48] focus:outline-none dark:border-[#2C2C38] dark:bg-[#0B0B10] dark:text-[#F5F4F0]"
                    />
                  </div>
                  <div className="sm:col-span-5">
                    <label
                      htmlFor="col-overview-desc"
                      className="block text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
                    >
                      Short description (optional)
                    </label>
                    <input
                      id="col-overview-desc"
                      type="text"
                      maxLength={90}
                      value={newDesc}
                      onChange={(e) => setNewDesc(e.target.value)}
                      placeholder="What mood this shelf captures"
                      className="mt-1.5 w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3.5 py-2.5 text-[16px] sm:text-sm text-[#121216] focus:border-[#E11D48] focus:outline-none dark:border-[#2C2C38] dark:bg-[#0B0B10] dark:text-[#F5F4F0]"
                    />
                  </div>
                  <div className="flex items-end gap-2 sm:col-span-3">
                    <button
                      type="submit"
                      disabled={!newName.trim()}
                      className="min-h-[44px] flex-1 rounded-xl bg-[#E11D48] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-45"
                    >
                      Create
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowCreateForm(false)}
                      className="min-h-[44px] rounded-xl px-3 py-2 text-xs font-medium text-[#646470] hover:bg-black/5 dark:text-[#9A9AA6] dark:hover:bg-white/10"
                    >
                      Cancel
                    </button>
                  </div>
                </motion.form>
              )}
            </AnimatePresence>

            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {collections.map((col, idx) => {
                const firstQuote = col.quoteIds.length
                  ? quoteMap.get(col.quoteIds[0])
                  : undefined;
                const coverArtwork = firstQuote
                  ? resolveQuoteArtwork(firstQuote)
                  : ARTWORKS.coastal_dawn;
                const hasStack = col.quoteIds.length > 1;

                return (
                  <motion.div
                    key={col.id}
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{
                      duration: 0.3,
                      delay: Math.min(idx * 0.045, 0.27),
                      ease: [0.16, 1, 0.3, 1],
                    }}
                    className="relative"
                  >
                    {/* Layered stacked-card shelf depth */}
                    {hasStack && (
                      <div
                        aria-hidden="true"
                        className="absolute inset-x-3 -bottom-1.5 h-4 rounded-b-2xl border border-[#E5E3DC] bg-white/80 dark:border-[#23232C] dark:bg-[#17171F]/80"
                      />
                    )}

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onClick={() => setSelectedCollectionId(col.id)}
                      className="group relative flex h-full w-full flex-col overflow-hidden rounded-2xl border border-[#E5E3DC] bg-white text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#BE123C] hover:shadow-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] dark:border-[#23232C] dark:bg-[#111116] dark:hover:border-[#FB7185]"
                    >
                      <div
                        className="relative h-44 w-full overflow-hidden"
                        style={{ background: coverArtwork.fallbackGradient }}
                      >
                        <img
                          src={coverArtwork.src}
                          alt={col.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.05]"
                        />
                        <div
                          className="absolute inset-0"
                          style={{
                            background:
                              'linear-gradient(180deg, rgba(7,7,10,0.18) 0%, rgba(7,7,10,0.84) 100%)',
                          }}
                        />
                        <div className="absolute inset-x-4 bottom-3.5 text-white">
                          {firstQuote ? (
                            <p className="font-editorial line-clamp-2 text-sm italic text-[#F5F4F0]/92">
                              “{firstQuote.text}”
                            </p>
                          ) : (
                            <p className="text-xs text-[#F5F4F0]/70">No lines saved yet</p>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <div className="flex items-baseline justify-between gap-3">
                            <h2 className="text-base font-semibold text-[#121216] dark:text-[#F5F4F0]">
                              {col.name}
                            </h2>
                            <span className="font-code shrink-0 rounded-full bg-black/[0.04] px-2 py-0.5 text-xs text-[#646470] dark:bg-white/[0.06] dark:text-[#9A9AA6]">
                              {col.quoteIds.length}
                            </span>
                          </div>
                          {col.description && (
                            <p className="mt-1.5 line-clamp-2 text-xs text-[#646470] dark:text-[#9A9AA6]">
                              {col.description}
                            </p>
                          )}
                        </div>
                      </div>
                    </motion.button>
                  </motion.div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Fullscreen Cinema Lightbox for any saved quote */}
      <AnimatePresence>
        {lightboxQuote && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
            role="dialog"
            aria-modal="true"
            aria-label="Saved quote cinema preview"
            onClick={() => setLightboxQuote(null)}
          >
            <button
              type="button"
              onClick={() => setLightboxQuote(null)}
              aria-label="Close preview"
              className="fixed right-4 top-4 z-50 flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full bg-white/10 text-white backdrop-blur-md transition-colors hover:bg-white/20"
            >
              <X className="h-5 w-5" />
            </button>

            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.94, y: 12 }}
              transition={{ type: 'spring', damping: 26, stiffness: 320 }}
              className="aspect-[9/16] w-full max-w-[min(410px,calc(84dvh*9/16))] overflow-hidden rounded-2xl border border-white/15 shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            >
              <QuoteCardFrame
                quote={lightboxQuote}
                isActive={true}
                reduceMotion={reduceMotion}
                isSaved={isQuoteSaved(lightboxQuote.id)}
                activeReactions={userReactions[lightboxQuote.id] || []}
                audioEnabled={audioEnabled}
                onToggleAudio={onToggleAudio}
                onToggleReaction={onToggleReaction}
                onOpenSave={onOpenSave}
                onOpenShare={onOpenShare}
                onOpenSource={onOpenSource}
                compactControls={true}
              />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
