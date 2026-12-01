import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Check, Sparkles, X } from 'lucide-react';
import { FEATURED_SHOWS, MOODS } from '../data/catalog';
import type { QuoteCategory, SpecificMood } from '../types';
import { MOOD_ACCENTS } from '../utils/moodStyles';
import { QUOTE_CATEGORIES } from '../utils/quoteMeta';

interface OnboardingModalProps {
  isOpen: boolean;
  isFirstVisit: boolean;
  initialCategories?: QuoteCategory[];
  initialShows: string[];
  initialMoods: SpecificMood[];
  availableShows?: string[];
  onComplete: (
    shows: string[],
    moods: SpecificMood[],
    categories: QuoteCategory[]
  ) => void;
  onDismiss: () => void;
}

const SELECTABLE_MOODS = MOODS.filter(
  (m): m is { key: SpecificMood; label: string; shortLabel: string; tagline: string } =>
    m.key !== 'for-you'
);

export function OnboardingModal({
  isOpen,
  isFirstVisit,
  initialCategories = [],
  initialShows,
  initialMoods,
  availableShows = FEATURED_SHOWS,
  onComplete,
  onDismiss,
}: OnboardingModalProps) {
  const [selectedCategories, setSelectedCategories] =
    useState<QuoteCategory[]>(initialCategories);
  const [selectedShows, setSelectedShows] = useState<string[]>(initialShows);
  const [selectedMoods, setSelectedMoods] = useState<SpecificMood[]>(initialMoods);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onDismiss();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, onDismiss]);

  if (!isOpen) return null;

  const totalPicked =
    selectedShows.length + selectedMoods.length + selectedCategories.length;
  const progressPct = Math.min(totalPicked / 3, 1) * 100;

  const pickedLabels = [
    ...selectedCategories.map(
      (key) => QUOTE_CATEGORIES.find((c) => c.key === key)?.shortLabel || key
    ),
    ...selectedMoods.map(
      (key) => SELECTABLE_MOODS.find((m) => m.key === key)?.shortLabel || key
    ),
    ...selectedShows,
  ];

  const toggleCategory = (category: QuoteCategory) => {
    setSelectedCategories((prev) =>
      prev.includes(category)
        ? prev.filter((item) => item !== category)
        : [...prev, category]
    );
  };

  const toggleShow = (show: string) => {
    setSelectedShows((prev) =>
      prev.includes(show) ? prev.filter((item) => item !== show) : [...prev, show]
    );
  };

  const toggleMood = (mood: SpecificMood) => {
    setSelectedMoods((prev) =>
      prev.includes(mood) ? prev.filter((item) => item !== mood) : [...prev, mood]
    );
  };

  const handleConfirm = () => {
    onComplete(selectedShows, selectedMoods, selectedCategories);
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-md sm:items-center sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      onClick={onDismiss}
    >
      <motion.div
        initial={{ opacity: 0, y: 44, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 36, scale: 0.98 }}
        transition={{ type: 'spring', damping: 28, stiffness: 330 }}
        className="flex max-h-[92dvh] w-full max-w-2xl flex-col overflow-hidden rounded-t-3xl border border-[#E5E3DC] bg-[#F8F7F4] text-[#121216] shadow-2xl sm:rounded-3xl dark:border-[#23232C] dark:bg-[#0D0D12] dark:text-[#F5F4F0]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-black/15 sm:hidden dark:bg-white/15" />

        {/* Header with subtle atmospheric sheen */}
        <div className="relative overflow-hidden border-b border-[#E5E3DC] px-5 py-4 sm:px-8 sm:py-6 dark:border-[#1E1E26]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -right-12 -top-12 h-44 w-44 rounded-full bg-[#E11D48]/14 blur-3xl dark:bg-[#E11D48]/22"
          />

          <div className="relative flex items-start justify-between gap-4">
            <div>
              <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#BE123C] dark:text-[#FB7185]">
                <Sparkles className="h-3.5 w-3.5" />
                <span>{isFirstVisit ? 'First 30 seconds' : 'Tune your feed'}</span>
              </p>
              <h2
                id="onboarding-title"
                className="font-editorial mt-1.5 text-xl font-semibold tracking-tight sm:text-3xl"
                style={{ textWrap: 'balance' }}
              >
                Pick three shows or moods you live in.
              </h2>
              <p className="mt-1.5 text-xs sm:text-sm text-[#646470] dark:text-[#9A9AA6]">
                Your opening frame and For You feed will build around your picks right away.
              </p>
            </div>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Close taste selector"
              className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#646470] transition-colors hover:bg-black/5 hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:bg-white/10 dark:hover:text-[#F5F4F0]"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Live 3-slot taste dock */}
          <div className="relative mt-4 flex flex-wrap items-center gap-1.5">
            {[0, 1, 2].map((slotIdx) => {
              const label = pickedLabels[slotIdx];
              return (
                <span
                  key={slotIdx}
                  className={`inline-flex max-w-[140px] items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all duration-200 ${
                    label
                      ? 'border-[#E11D48]/45 bg-[#E11D48]/10 text-[#BE123C] dark:bg-[#E11D48]/18 dark:text-[#FB7185]'
                      : 'border-dashed border-[#CFCBC0] text-[#8E8E98] dark:border-[#2C2C38] dark:text-[#666674]'
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                      label ? 'bg-[#E11D48]' : 'bg-current opacity-40'
                    }`}
                  />
                  <span className="truncate">{label || `Pick ${slotIdx + 1}`}</span>
                </span>
              );
            })}
            {pickedLabels.length > 3 && (
              <span className="font-code px-1.5 text-[11px] text-[#646470] dark:text-[#9A9AA6]">
                +{pickedLabels.length - 3} more
              </span>
            )}
          </div>
        </div>

        {/* Scrollable body */}
        <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5 sm:space-y-7 sm:px-8 sm:py-6">
          {/* Formats section */}
          <section className="mb-5">
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-semibold">Formats</h3>
              <span className="text-xs text-[#646470] dark:text-[#9A9AA6]">
                Anime, films &amp; series
              </span>
            </div>
            <div className="mt-2.5 flex flex-wrap gap-2">
              {QUOTE_CATEGORIES.map((cat) => {
                const active = selectedCategories.includes(cat.key);
                return (
                  <motion.button
                    key={cat.key}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => toggleCategory(cat.key)}
                    aria-pressed={active}
                    className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-all duration-150 ${
                      active
                        ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#121216] shadow-[0_4px_14px_rgba(225,29,72,0.1)] dark:bg-[#E11D48]/15 dark:text-[#F5F4F0]'
                        : 'border-[#E5E3DC] bg-white text-[#121216] hover:border-[#C8C5BC] dark:border-[#23232C] dark:bg-[#13131A] dark:text-[#F5F4F0] dark:hover:border-[#3A3A48]'
                    }`}
                  >
                    <span>{cat.label}</span>
                    {active && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#E11D48] dark:text-[#FB7185]" />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* Moods section */}
          <section>
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-semibold">Moods</h3>
              <span className="text-xs text-[#646470] dark:text-[#9A9AA6]">
                What hits right now
              </span>
            </div>
            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {SELECTABLE_MOODS.map((mood) => {
                const active = selectedMoods.includes(mood.key);
                const accent = MOOD_ACCENTS[mood.key];
                return (
                  <motion.button
                    key={mood.key}
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => toggleMood(mood.key)}
                    aria-pressed={active}
                    className={`flex min-h-[54px] items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-all duration-150 ${
                      active
                        ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#121216] shadow-[0_4px_16px_rgba(225,29,72,0.12)] dark:bg-[#E11D48]/15 dark:text-[#F5F4F0]'
                        : 'border-[#E5E3DC] bg-white text-[#121216] hover:border-[#C8C5BC] dark:border-[#23232C] dark:bg-[#13131A] dark:text-[#F5F4F0] dark:hover:border-[#3A3A48]'
                    }`}
                  >
                    <div className="flex min-w-0 items-start gap-2.5">
                      <span
                        aria-hidden="true"
                        className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${accent.dotClass}`}
                      />
                      <div className="min-w-0">
                        <div className="text-sm font-medium">{mood.label}</div>
                        <div className="truncate text-xs text-[#646470] dark:text-[#9A9AA6]">
                          {mood.tagline}
                        </div>
                      </div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                        active
                          ? 'border-[#E11D48] bg-[#E11D48] text-white'
                          : 'border-[#CFCBC0] dark:border-[#343442]'
                      }`}
                    >
                      <AnimatePresence initial={false}>
                        {active && (
                          <motion.span
                            initial={{ scale: 0 }}
                            animate={{ scale: 1 }}
                            exit={{ scale: 0 }}
                            transition={{ type: 'spring', stiffness: 500, damping: 28 }}
                          >
                            <Check className="h-3 w-3" />
                          </motion.span>
                        )}
                      </AnimatePresence>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </section>

          {/* Shows & Films section */}
          <section>
            <div className="flex items-baseline justify-between">
              <h3 className="text-sm font-semibold">Favorite shows &amp; films</h3>
              <span className="text-xs text-[#646470] dark:text-[#9A9AA6]">
                Curated library
              </span>
            </div>
            <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
              {availableShows.map((show) => {
                const active = selectedShows.includes(show);
                return (
                  <motion.button
                    key={show}
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    onClick={() => toggleShow(show)}
                    aria-pressed={active}
                    className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left text-xs font-medium transition-all duration-150 ${
                      active
                        ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#121216] shadow-[0_4px_14px_rgba(225,29,72,0.1)] dark:bg-[#E11D48]/15 dark:text-[#F5F4F0]'
                        : 'border-[#E5E3DC] bg-white text-[#121216] hover:border-[#C8C5BC] dark:border-[#23232C] dark:bg-[#13131A] dark:text-[#F5F4F0] dark:hover:border-[#3A3A48]'
                    }`}
                  >
                    <span className="truncate">{show}</span>
                    {active && (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#E11D48] dark:text-[#FB7185]" />
                    )}
                  </motion.button>
                );
              })}
            </div>
          </section>
        </div>

        {/* Sticky footer */}
        <div className="border-t border-[#E5E3DC] bg-[#F8F7F4] px-5 py-4 pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:px-8 sm:pb-4 dark:border-[#1E1E26] dark:bg-[#0D0D12]">
          <div className="mb-3 h-1 w-full overflow-hidden rounded-full bg-black/[0.06] dark:bg-white/[0.08]">
            <motion.div
              className="h-full rounded-full bg-[#E11D48]"
              initial={false}
              animate={{ width: `${progressPct}%` }}
              transition={{ type: 'spring', stiffness: 280, damping: 28 }}
            />
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3 text-xs text-[#646470] dark:text-[#9A9AA6]">
              <span className="font-code text-sm font-medium text-[#121216] dark:text-[#F5F4F0]">
                {totalPicked} / 3
              </span>
              <span>
                {totalPicked >= 3
                  ? 'Ready to build your feed'
                  : `Pick ${3 - totalPicked} more (or start now)`}
              </span>
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onDismiss}
                className="min-h-[44px] rounded-xl px-4 py-2 text-xs font-medium text-[#646470] transition-colors hover:bg-black/5 hover:text-[#121216] whitespace-nowrap dark:text-[#9A9AA6] dark:hover:bg-white/10 dark:hover:text-[#F5F4F0]"
              >
                Skip for now
              </button>
              <motion.button
                type="button"
                whileTap={{ scale: 0.97 }}
                onClick={handleConfirm}
                className="min-h-[44px] flex-1 sm:flex-initial rounded-xl bg-[#E11D48] px-5 py-2 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(225,29,72,0.28)] transition-colors hover:bg-[#BE123C] whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
              >
                {totalPicked > 0 ? 'Build my feed' : 'Start watching'}
              </motion.button>
            </div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
