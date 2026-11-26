import { useEffect, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Bookmark, Check, Plus, X } from 'lucide-react';
import { ARTWORKS } from '../data/catalog';
import type { Collection, QuoteCard } from '../types';

interface CollectionSheetProps {
  quote: QuoteCard | null;
  collections: Collection[];
  onClose: () => void;
  onToggleQuoteInCollection: (collectionId: string, quoteId: string) => void;
  onCreateCollection: (name: string, description: string, initialQuoteId?: string) => void;
}

export function CollectionSheet({
  quote,
  collections,
  onClose,
  onToggleQuoteInCollection,
  onCreateCollection,
}: CollectionSheetProps) {
  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  if (!quote) return null;

  const artwork = ARTWORKS[quote.artworkId] || ARTWORKS.rainy_tokyo;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = newName.trim();
    if (!trimmed) return;
    onCreateCollection(trimmed, newDesc.trim(), quote.id);
    setNewName('');
    setNewDesc('');
    setIsCreating(false);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="save-sheet-title"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 32, scale: 0.98 }}
        transition={{ type: 'spring', damping: 28, stiffness: 340 }}
        className="w-full max-w-md overflow-hidden rounded-t-3xl border border-[#E5E3DC] bg-[#F8F7F4] text-[#121216] shadow-2xl sm:rounded-2xl dark:border-[#23232C] dark:bg-[#111116] dark:text-[#F5F4F0]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-black/15 sm:hidden dark:bg-white/15" />

        <div className="flex items-center justify-between gap-3 border-b border-[#E5E3DC] px-5 py-4 dark:border-[#22222B]">
          <div className="flex min-w-0 items-center gap-3">
            <div
              className="h-11 w-9 shrink-0 overflow-hidden rounded-lg border border-black/10 dark:border-white/15"
              style={{ background: artwork.fallbackGradient }}
            >
              <img
                src={artwork.src}
                alt={quote.show}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover"
              />
            </div>
            <div className="min-w-0">
              <h2 id="save-sheet-title" className="text-base font-semibold">
                Save to collection
              </h2>
              <p className="mt-0.5 truncate text-xs text-[#646470] dark:text-[#9A9AA6]">
                “{quote.text}” — {quote.character}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close save sheet"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#646470] transition-colors hover:bg-black/5 hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:bg-white/10 dark:hover:text-[#F5F4F0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="max-h-[60dvh] space-y-2 overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-5">
          {collections.map((col) => {
            const included = col.quoteIds.includes(quote.id);
            return (
              <motion.button
                key={col.id}
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => onToggleQuoteInCollection(col.id, quote.id)}
                className={`flex min-h-[56px] w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-150 ${
                  included
                    ? 'border-[#E11D48] bg-[#E11D48]/10 shadow-[0_4px_14px_rgba(225,29,72,0.1)]'
                    : 'border-[#E5E3DC] bg-white hover:border-[#CFCBC0] dark:border-[#23232C] dark:bg-[#17171F] dark:hover:border-[#383846]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 ${
                      included
                        ? 'bg-[#E11D48] text-white'
                        : 'bg-black/5 text-[#646470] dark:bg-white/8 dark:text-[#9A9AA6]'
                    }`}
                  >
                    <Bookmark
                      className="h-4 w-4"
                      fill={included ? 'currentColor' : 'none'}
                    />
                  </span>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-medium">{col.name}</div>
                    <div className="font-code text-xs text-[#646470] dark:text-[#9A9AA6]">
                      {col.quoteIds.length}{' '}
                      {col.quoteIds.length === 1 ? 'line' : 'lines'}
                    </div>
                  </div>
                </div>
                <span
                  className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition-colors duration-150 ${
                    included
                      ? 'border-[#E11D48] bg-[#E11D48] text-white'
                      : 'border-[#CFCBC0] dark:border-[#343442]'
                  }`}
                >
                  <AnimatePresence initial={false}>
                    {included && (
                      <motion.span
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        exit={{ scale: 0 }}
                        transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                      >
                        <Check className="h-3.5 w-3.5" />
                      </motion.span>
                    )}
                  </AnimatePresence>
                </span>
              </motion.button>
            );
          })}

          <AnimatePresence mode="wait">
            {isCreating ? (
              <motion.form
                key="create-form"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 8 }}
                transition={{ duration: 0.18 }}
                onSubmit={handleSubmit}
                className="mt-3 space-y-3 rounded-xl border border-[#E5E3DC] bg-white p-4 dark:border-[#2A2A35] dark:bg-[#17171F]"
              >
                <div>
                  <label
                    htmlFor="new-collection-name"
                    className="block text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
                  >
                    Collection name
                  </label>
                  <input
                    id="new-collection-name"
                    type="text"
                    autoFocus
                    maxLength={40}
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    placeholder="e.g. Gym PRs or Villain arc"
                    className="mt-1.5 w-full rounded-lg border border-[#E5E3DC] bg-[#F8F7F4] px-3 py-2 text-[16px] sm:text-sm text-[#121216] placeholder:text-[#8E8E98] focus:border-[#E11D48] focus:outline-none dark:border-[#2C2C38] dark:bg-[#0D0D12] dark:text-[#F5F4F0]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-collection-desc"
                    className="block text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
                  >
                    Short note (optional)
                  </label>
                  <input
                    id="new-collection-desc"
                    type="text"
                    maxLength={90}
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    placeholder="Lines that belong together"
                    className="mt-1.5 w-full rounded-lg border border-[#E5E3DC] bg-[#F8F7F4] px-3 py-2 text-[16px] sm:text-sm text-[#121216] placeholder:text-[#8E8E98] focus:border-[#E11D48] focus:outline-none dark:border-[#2C2C38] dark:bg-[#0D0D12] dark:text-[#F5F4F0]"
                  />
                </div>
                <div className="flex items-center justify-end gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setIsCreating(false)}
                    className="min-h-[40px] rounded-lg px-3 py-2 text-xs font-medium text-[#646470] hover:bg-black/5 dark:text-[#9A9AA6] dark:hover:bg-white/10"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={!newName.trim()}
                    className="min-h-[40px] rounded-lg bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#BE123C] disabled:opacity-45"
                  >
                    Create &amp; save
                  </button>
                </div>
              </motion.form>
            ) : (
              <motion.button
                key="new-col-btn"
                type="button"
                whileTap={{ scale: 0.985 }}
                onClick={() => setIsCreating(true)}
                className="mt-2 flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-dashed border-[#CFCBC0] px-4 py-3 text-sm font-medium text-[#121216] transition-colors hover:border-[#E11D48] hover:text-[#BE123C] dark:border-[#323240] dark:text-[#F5F4F0] dark:hover:border-[#FB7185] dark:hover:text-[#FB7185]"
              >
                <Plus className="h-4 w-4" />
                <span>New collection</span>
              </motion.button>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}
