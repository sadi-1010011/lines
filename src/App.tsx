import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Flag,
  Flame,
  Layers,
  Moon,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { AudioBars } from './components/AudioBars';
import { CollectionSheet } from './components/CollectionSheet';
import { CollectionsView } from './components/CollectionsView';
import { DailyDropView } from './components/DailyDropView';
import { OnboardingModal } from './components/OnboardingModal';
import { QuoteCardFrame } from './components/QuoteCardFrame';
import { ShareSheet } from './components/ShareSheet';
import { SourceReportSheet } from './components/SourceReportSheet';
import { AdminView } from './components/admin/AdminView';
import { AUDIO_MOODS, CURATED_QUOTES, FEATURED_SHOWS, MOODS } from './data/catalog';
import type {
  AppView,
  AudioMood,
  CategoryFilter,
  Collection,
  MoodKey,
  QuoteCard,
  QuoteCategory,
  ReactionKey,
  SpecificMood,
  UserState,
} from './types';
import {
  CATEGORY_FILTERS,
  formatQuoteProvenance,
  getQuoteCategory,
} from './utils/quoteMeta';
import { resolveQuoteArtwork } from './utils/artworkResolver';
import { ambientAudio } from './utils/audioEngine';
import {
  deleteQuoteDoc,
  isSeededQuoteId,
  mergeCatalogWithRemote,
  subscribeQuotes,
  upsertQuote,
} from './utils/firebasePosts';
import { MOOD_ACCENTS } from './utils/moodStyles';
import { deleteUploadedMedia } from './utils/uploadMedia';
import {
  getDailyDropQuote,
  getIsoWeekKey,
  getLocalDateString,
  loadUserState,
  rankQuotesForUser,
  saveUserState,
} from './utils/storage';

const VIEW_ORDER: AppView[] = ['feed', 'daily-drop', 'collections', 'admin'];

const PAGE_VARIANTS = {
  initial: (dir: number) => ({
    opacity: 0,
    x: dir * 22,
    filter: 'blur(6px)',
  }),
  animate: {
    opacity: 1,
    x: 0,
    filter: 'blur(0px)',
    transition: {
      duration: 0.28,
      ease: [0.16, 1, 0.3, 1] as const,
    },
  },
  exit: (dir: number) => ({
    opacity: 0,
    x: dir * -16,
    filter: 'blur(4px)',
    transition: {
      duration: 0.18,
      ease: [0.4, 0, 1, 1] as const,
    },
  }),
};

export default function App() {
  const initialLoad = useMemo(() => loadUserState(), []);
  const [userState, setUserState] = useState<UserState>(initialLoad.state);
  const [activeView, setActiveView] = useState<AppView>(() => {
    if (typeof window === 'undefined') return 'feed';
    const param = new URLSearchParams(window.location.search).get('view');
    if (param === 'daily-drop' || param === 'collections' || param === 'admin') {
      return param;
    }
    return 'feed';
  });
  const [remoteQuotes, setRemoteQuotes] = useState<QuoteCard[]>([]);
  const [viewDirection, setViewDirection] = useState(1);
  const [activeMood, setActiveMood] = useState<MoodKey>('for-you');
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasScrolledFeed, setHasScrolledFeed] = useState(false);

  const navigateToView = useCallback(
    (nextView: AppView) => {
      if (nextView === activeView) return;
      const prevIdx = VIEW_ORDER.indexOf(activeView);
      const nextIdx = VIEW_ORDER.indexOf(nextView);
      setViewDirection(nextIdx >= prevIdx ? 1 : -1);
      setActiveView(nextView);
    },
    [activeView]
  );

  // Audio state (strictly muted by default)
  const [audioEnabled, setAudioEnabled] = useState(false);
  const [manualAudioMood, setManualAudioMood] = useState<AudioMood | null>(null);

  // Overlays / Sheets
  const [showOnboarding, setShowOnboarding] = useState(
    !initialLoad.state.hasCompletedOnboarding
  );
  const [saveTarget, setSaveTarget] = useState<QuoteCard | null>(null);
  const [shareTarget, setShareTarget] = useState<QuoteCard | null>(null);
  const [sourceTarget, setSourceTarget] = useState<QuoteCard | null>(null);
  const [mobilePrefsOpen, setMobilePrefsOpen] = useState(false);

  // Subtle toast notification
  const [toast, setToast] = useState<string | null>(
    initialLoad.freezeJustApplied
      ? 'Your weekly streak freeze protected your run while you were away.'
      : null
  );
  const toastTimerRef = useRef<number | null>(null);
  const feedContainerRef = useRef<HTMLDivElement | null>(null);
  const [feedContainerEl, setFeedContainerEl] = useState<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const handleFeedContainerRef = useCallback((node: HTMLDivElement | null) => {
    feedContainerRef.current = node;
    setFeedContainerEl(node);
  }, []);

  // Subscribe to Firestore quotes collection (merges with CURATED_QUOTES)
  useEffect(() => {
    const unsub = subscribeQuotes(
      (items) => setRemoteQuotes(items),
      (err) => console.warn('Firestore quotes sync:', err.message)
    );
    return () => unsub();
  }, []);

  const remoteIdSet = useMemo(
    () => new Set(remoteQuotes.map((q) => q.id)),
    [remoteQuotes]
  );

  const allQuotes = useMemo(
    () => mergeCatalogWithRemote(remoteQuotes),
    [remoteQuotes]
  );

  const activeQuotes = useMemo(() => {
    const visible = allQuotes.filter((q) => !q.isHidden);
    return visible.length > 0 ? visible : CURATED_QUOTES;
  }, [allQuotes]);

  const availableShows = useMemo(() => {
    const set = new Set(FEATURED_SHOWS);
    activeQuotes.forEach((q) => {
      if (q.show) set.add(q.show);
    });
    return Array.from(set);
  }, [activeQuotes]);

  const dailyDropQuote = useMemo(
    () => getDailyDropQuote(activeQuotes),
    [activeQuotes]
  );

  const notify = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  // Persist user state to localStorage
  useEffect(() => {
    saveUserState(userState);
  }, [userState]);

  // Sync Tailwind v4 class-based dark mode, theme-color meta, and reduce-motion class on root
  useEffect(() => {
    const root = document.documentElement;
    const themeMeta = document.getElementById('dynamic-theme-color');
    if (userState.theme === 'dark') {
      root.classList.add('dark');
      if (themeMeta) themeMeta.setAttribute('content', '#070709');
    } else {
      root.classList.remove('dark');
      if (themeMeta) themeMeta.setAttribute('content', '#F8F7F4');
    }
    if (userState.reduceMotion) {
      root.classList.add('reduce-motion');
    } else {
      root.classList.remove('reduce-motion');
    }
  }, [userState.theme, userState.reduceMotion]);

  // Auto-dismiss initial streak-freeze notice
  useEffect(() => {
    if (initialLoad.freezeJustApplied) {
      toastTimerRef.current = window.setTimeout(() => setToast(null), 4500);
    }
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      ambientAudio.stop();
    };
  }, [initialLoad.freezeJustApplied]);

  // Close mobile preferences sheet on Escape
  useEffect(() => {
    if (!mobilePrefsOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobilePrefsOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobilePrefsOpen]);

  // Build ordered feed based on active category + mood + taste onboarding picks
  const categoryScopedQuotes = useMemo(() => {
    if (activeCategory === 'all') return activeQuotes;
    return activeQuotes.filter((q) => getQuoteCategory(q) === activeCategory);
  }, [activeQuotes, activeCategory]);

  const feedQuotes = useMemo(() => {
    const ranked = rankQuotesForUser(
      categoryScopedQuotes,
      userState.favoriteShows,
      userState.favoriteMoods,
      dailyDropQuote.id,
      userState.favoriteCategories
    );
    if (activeMood === 'for-you') return ranked;
    return ranked.filter((q) => q.moods.includes(activeMood));
  }, [
    categoryScopedQuotes,
    activeMood,
    userState.favoriteShows,
    userState.favoriteMoods,
    userState.favoriteCategories,
    dailyDropQuote.id,
  ]);

  const safeActiveIndex = Math.min(activeIndex, Math.max(0, feedQuotes.length - 1));
  const currentQuote = feedQuotes[safeActiveIndex] || feedQuotes[0] || activeQuotes[0];
  const currentArtwork = resolveQuoteArtwork(currentQuote);

  // Update ambient audio loop mood smoothly as the active card changes
  const activeAudioQuote =
    activeView === 'daily-drop' ? dailyDropQuote : currentQuote;
  const effectiveAudioMood: AudioMood =
    manualAudioMood || activeAudioQuote.audioMood;

  useEffect(() => {
    if (audioEnabled) {
      ambientAudio.setQuoteAudio(activeAudioQuote, manualAudioMood);
    }
  }, [audioEnabled, activeAudioQuote, manualAudioMood]);

  // Track active card via IntersectionObserver on vertical snap deck
  useEffect(() => {
    if (activeView !== 'feed' || !feedContainerEl) return;

    const observer = new IntersectionObserver(
      (entries) => {
        let bestEntry: IntersectionObserverEntry | null = null;
        for (const entry of entries) {
          if (
            entry.isIntersecting &&
            (!bestEntry || entry.intersectionRatio > bestEntry.intersectionRatio)
          ) {
            bestEntry = entry;
          }
        }
        if (bestEntry) {
          const idx = Number((bestEntry.target as HTMLElement).dataset.index);
          if (!Number.isNaN(idx)) {
            setActiveIndex(idx);
            if (idx > 0) {
              setHasScrolledFeed(true);
            }
          }
        }
      },
      { root: feedContainerEl, threshold: [0.55, 0.75] }
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [activeView, activeMood, feedContainerEl, feedQuotes]);

  const scrollToCard = useCallback(
    (index: number) => {
      const clamped = Math.max(0, Math.min(index, feedQuotes.length - 1));
      const el = cardRefs.current[clamped];
      if (el) {
        el.scrollIntoView({
          behavior: userState.reduceMotion ? 'auto' : 'smooth',
          block: 'start',
        });
        setActiveIndex(clamped);
        if (clamped > 0) setHasScrolledFeed(true);
      }
    },
    [feedQuotes.length, userState.reduceMotion]
  );

  // Keyboard navigation (ArrowUp / ArrowDown / j / k) in feed view
  useEffect(() => {
    if (
      activeView !== 'feed' ||
      showOnboarding ||
      saveTarget ||
      shareTarget ||
      sourceTarget ||
      mobilePrefsOpen
    ) {
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (e.key === 'ArrowDown' || e.key === 'j') {
        e.preventDefault();
        scrollToCard(safeActiveIndex + 1);
      } else if (e.key === 'ArrowUp' || e.key === 'k') {
        e.preventDefault();
        scrollToCard(safeActiveIndex - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    activeView,
    showOnboarding,
    saveTarget,
    shareTarget,
    sourceTarget,
    mobilePrefsOpen,
    safeActiveIndex,
    scrollToCard,
  ]);

  const handleToggleAudio = useCallback(async () => {
    if (audioEnabled) {
      ambientAudio.stop();
      setAudioEnabled(false);
      notify('Ambient audio muted.');
    } else {
      const started = await ambientAudio.play(
        effectiveAudioMood,
        manualAudioMood
          ? undefined
          : {
              customUrl: activeAudioQuote.customAudioUrl,
              customization: activeAudioQuote.audioCustomization,
            }
      );
      if (started) {
        setAudioEnabled(true);
        const moodMeta = AUDIO_MOODS.find((m) => m.id === effectiveAudioMood);
        notify(
          !manualAudioMood && activeAudioQuote.customAudioTitle
            ? `Playing ${activeAudioQuote.customAudioTitle}.`
            : `Playing ${moodMeta?.label || 'ambient loop'}.`
        );
      }
    }
  }, [audioEnabled, effectiveAudioMood, manualAudioMood, activeAudioQuote, notify]);

  const handleSelectAudioMood = useCallback(
    async (mood: AudioMood) => {
      setManualAudioMood(mood);
      const started = await ambientAudio.play(mood);
      if (started) {
        setAudioEnabled(true);
        const moodMeta = AUDIO_MOODS.find((m) => m.id === mood);
        notify(`Switched audio to ${moodMeta?.label || mood}.`);
      }
    },
    [notify]
  );

  const handleSelectMood = (mood: MoodKey) => {
    setActiveMood(mood);
    setActiveIndex(0);
    navigateToView('feed');
    window.requestAnimationFrame(() => {
      if (feedContainerRef.current) {
        feedContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
      }
    });
  };

  const handleOpenDailyDrop = () => {
    const today = getLocalDateString();
    setUserState((prev) => ({
      ...prev,
      streak: {
        ...prev.streak,
        dailyDropClaimedDate: today,
      },
    }));
    navigateToView('daily-drop');
  };

  const handleCompleteOnboarding = (
    shows: string[],
    moods: SpecificMood[],
    categories: QuoteCategory[] = []
  ) => {
    setUserState((prev) => ({
      ...prev,
      hasCompletedOnboarding: true,
      favoriteCategories: categories,
      favoriteShows: shows,
      favoriteMoods: moods,
    }));
    setShowOnboarding(false);
    setActiveMood('for-you');
    setActiveCategory('all');
    navigateToView('feed');
    setActiveIndex(0);
    window.requestAnimationFrame(() => {
      if (feedContainerRef.current) {
        feedContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
      }
    });
    notify(
      shows.length + moods.length + categories.length > 0
        ? 'Your For You feed is tuned.'
        : 'Welcome to Lines.'
    );
  };

  const handleDismissOnboarding = () => {
    if (!userState.hasCompletedOnboarding) {
      setUserState((prev) => ({ ...prev, hasCompletedOnboarding: true }));
    }
    setShowOnboarding(false);
  };

  const handleToggleReaction = (quoteId: string, key: ReactionKey) => {
    setUserState((prev) => {
      const current = prev.userReactions[quoteId] || [];
      const next = current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key];
      return {
        ...prev,
        userReactions: {
          ...prev.userReactions,
          [quoteId]: next,
        },
      };
    });
  };

  const handleToggleQuoteInCollection = (collectionId: string, quoteId: string) => {
    let targetName = '';
    let added = false;
    setUserState((prev) => {
      const nextCols = prev.collections.map((col) => {
        if (col.id !== collectionId) return col;
        targetName = col.name;
        const exists = col.quoteIds.includes(quoteId);
        added = !exists;
        return {
          ...col,
          quoteIds: exists
            ? col.quoteIds.filter((id) => id !== quoteId)
            : [quoteId, ...col.quoteIds],
        };
      });
      return { ...prev, collections: nextCols };
    });
    if (targetName) {
      notify(added ? `Saved to “${targetName}”.` : `Removed from “${targetName}”.`);
    }
  };

  const handleCreateCollection = (
    name: string,
    description: string,
    initialQuoteId?: string
  ) => {
    const newCol: Collection = {
      id: `col-${Date.now()}`,
      name,
      description,
      quoteIds: initialQuoteId ? [initialQuoteId] : [],
      createdAt: new Date().toISOString(),
    };
    setUserState((prev) => ({
      ...prev,
      collections: [newCol, ...prev.collections],
    }));
    notify(
      initialQuoteId
        ? `Created “${name}” and saved line.`
        : `Created collection “${name}”.`
    );
  };

  const handleRenameCollection = (id: string, name: string, description: string) => {
    setUserState((prev) => ({
      ...prev,
      collections: prev.collections.map((col) =>
        col.id === id ? { ...col, name, description } : col
      ),
    }));
    notify(`Updated collection “${name}”.`);
  };

  const handleDeleteCollection = (id: string) => {
    setUserState((prev) => ({
      ...prev,
      collections: prev.collections.filter((col) => col.id !== id),
    }));
    notify('Collection deleted.');
  };

  const handleSubmitSourceReport = (quoteId: string, reason: string, note: string) => {
    setUserState((prev) => ({
      ...prev,
      reportedIssues: [
        {
          id: `rep-${Date.now()}`,
          quoteId,
          reason,
          note,
          createdAt: new Date().toISOString(),
        },
        ...prev.reportedIssues,
      ],
    }));
    notify('Source correction logged. Thank you.');
  };

  const isQuoteSaved = useCallback(
    (quoteId: string) =>
      userState.collections.some((col) => col.quoteIds.includes(quoteId)),
    [userState.collections]
  );

  const handleAdminSavePost = async (quote: QuoteCard) => {
    const isUpdate = remoteIdSet.has(quote.id) || isSeededQuoteId(quote.id);
    await upsertQuote(quote);
    notify(isUpdate ? 'Post updated in Firestore.' : 'New post published to feed.');
  };

  const handleAdminToggleHide = async (quote: QuoteCard) => {
    await upsertQuote({ ...quote, isHidden: !quote.isHidden });
    notify(quote.isHidden ? 'Post restored to feed.' : 'Post hidden from feed.');
  };

  const handleAdminDeleteOrReset = async (quote: QuoteCard) => {
    await Promise.allSettled([
      quote.customArtworkUrl
        ? deleteUploadedMedia(quote.customArtworkUrl)
        : Promise.resolve(),
      quote.customAudioUrl
        ? deleteUploadedMedia(quote.customAudioUrl)
        : Promise.resolve(),
    ]);
    await deleteQuoteDoc(quote.id);
    notify(
      quote.isCustom
        ? 'Custom post and uploaded media deleted.'
        : 'Seeded post restored to original.'
    );
  };

  const handleExitAdminToFeed = (targetQuoteId?: string) => {
    if (typeof window !== 'undefined') {
      const url = new URL(window.location.href);
      if (url.searchParams.has('view')) {
        url.searchParams.delete('view');
        window.history.replaceState({}, '', url.toString());
      }
    }
    setActiveMood('for-you');
    navigateToView('feed');
    if (targetQuoteId) {
      window.setTimeout(() => {
        const idx = feedQuotes.findIndex((q) => q.id === targetQuoteId);
        if (idx >= 0) scrollToCard(idx);
      }, 280);
    }
  };

  const handleSelectCategory = (category: CategoryFilter) => {
    setActiveCategory(category);
    setActiveIndex(0);
    if (feedContainerRef.current) {
      feedContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
    }
  };

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: activeQuotes.length,
      anime: 0,
      movies: 0,
      series: 0,
      'animated-films': 0,
      'web-series': 0,
    };
    activeQuotes.forEach((q) => {
      counts[getQuoteCategory(q)] += 1;
    });
    return counts;
  }, [activeQuotes]);

  const moodCounts = useMemo(() => {
    const counts: Record<MoodKey, number> = {
      'for-you': categoryScopedQuotes.length,
      motivated: 0,
      heartbroken: 0,
      petty: 0,
      cozy: 0,
      villain: 0,
    };
    categoryScopedQuotes.forEach((q) => {
      q.moods.forEach((m) => {
        counts[m] += 1;
      });
    });
    return counts;
  }, [categoryScopedQuotes]);

  const upNextQuotes = useMemo(() => {
    if (feedQuotes.length <= 1) return [];
    const items: { quote: QuoteCard; index: number }[] = [];
    for (let offset = 1; offset <= 3; offset++) {
      const idx = safeActiveIndex + offset;
      if (idx < feedQuotes.length) {
        items.push({ quote: feedQuotes[idx], index: idx });
      }
    }
    return items;
  }, [feedQuotes, safeActiveIndex]);

  const freezeReadyThisWeek = userState.streak.freezeUsedWeek !== getIsoWeekKey();
  const hasClaimedDailyDrop =
    userState.streak.dailyDropClaimedDate === getLocalDateString();

  return (
    <MotionConfig reducedMotion={userState.reduceMotion ? 'always' : 'user'}>
      <div
        className={`bg-[#F8F7F4] text-[#121216] transition-colors duration-200 dark:bg-[#070709] dark:text-[#F5F4F0] ${
          activeView === 'feed'
            ? 'flex h-dvh flex-col overflow-hidden pb-[calc(3.5rem+env(safe-area-inset-bottom,0px))] lg:block lg:h-auto lg:min-h-dvh lg:overflow-visible lg:pb-0'
            : 'min-h-dvh'
        }`}
      >
        {/* Desktop Top Bar — Strict 3-Zone Contract (hidden in Admin studio) */}
        {activeView !== 'admin' && (
        <header className="sticky top-0 z-30 hidden h-16 items-center justify-between gap-8 border-b border-[#E5E3DC] bg-[#F8F7F4]/88 px-8 backdrop-blur-xl lg:flex dark:border-[#1A1A22] dark:bg-[#070709]/88">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigateToView('feed')}
            className="font-editorial text-2xl font-semibold tracking-tight text-[#121216] whitespace-nowrap shrink-0 transition-opacity hover:opacity-80 dark:text-[#F5F4F0]"
          >
            Lines
          </button>

          {/* Zone 2: Futuristic Luminous Pill + Optical Beam Navigation */}
          <nav
            className="flex items-center gap-1.5 rounded-2xl border border-[#E5E3DC]/80 bg-black/[0.03] p-1 text-sm font-medium dark:border-white/[0.07] dark:bg-white/[0.03]"
            aria-label="Primary"
          >
            <button
              type="button"
              onClick={() => navigateToView('feed')}
              className={`relative flex items-center gap-1.5 rounded-xl px-4 py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'feed'
                  ? 'text-[#121216] dark:text-[#F5F4F0]'
                  : 'text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
              }`}
            >
              {activeView === 'feed' && (
                <>
                  <motion.span
                    layoutId="desktop-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-white shadow-[0_2px_10px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.06] dark:bg-[#16161F] dark:shadow-[0_4px_18px_rgba(0,0,0,0.45)] dark:ring-white/[0.1]"
                  />
                  <motion.span
                    layoutId="desktop-nav-beam"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-x-4 -bottom-1 h-[2px] rounded-full bg-gradient-to-r from-[#E11D48] via-[#FB7185] to-[#E11D48] shadow-[0_0_12px_rgba(225,29,72,0.85)]"
                  />
                </>
              )}
              <Sparkles className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">Feed</span>
            </button>

            <button
              type="button"
              onClick={handleOpenDailyDrop}
              className={`relative flex items-center gap-1.5 rounded-xl px-4 py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'daily-drop'
                  ? 'text-[#121216] dark:text-[#F5F4F0]'
                  : 'text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
              }`}
            >
              {activeView === 'daily-drop' && (
                <>
                  <motion.span
                    layoutId="desktop-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-white shadow-[0_2px_10px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.06] dark:bg-[#16161F] dark:shadow-[0_4px_18px_rgba(0,0,0,0.45)] dark:ring-white/[0.1]"
                  />
                  <motion.span
                    layoutId="desktop-nav-beam"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-x-4 -bottom-1 h-[2px] rounded-full bg-gradient-to-r from-[#E11D48] via-[#FB7185] to-[#E11D48] shadow-[0_0_12px_rgba(225,29,72,0.85)]"
                  />
                </>
              )}
              <Flame className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">Daily Drop</span>
              {!hasClaimedDailyDrop && (
                <span
                  aria-hidden="true"
                  className="relative z-10 h-1.5 w-1.5 rounded-full bg-[#E11D48] shadow-[0_0_8px_rgba(225,29,72,0.9)]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => navigateToView('collections')}
              className={`relative flex items-center gap-1.5 rounded-xl px-4 py-1.5 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'collections'
                  ? 'text-[#121216] dark:text-[#F5F4F0]'
                  : 'text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
              }`}
            >
              {activeView === 'collections' && (
                <>
                  <motion.span
                    layoutId="desktop-nav-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl bg-white shadow-[0_2px_10px_rgba(0,0,0,0.06)] ring-1 ring-black/[0.06] dark:bg-[#16161F] dark:shadow-[0_4px_18px_rgba(0,0,0,0.45)] dark:ring-white/[0.1]"
                  />
                  <motion.span
                    layoutId="desktop-nav-beam"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-x-4 -bottom-1 h-[2px] rounded-full bg-gradient-to-r from-[#E11D48] via-[#FB7185] to-[#E11D48] shadow-[0_0_12px_rgba(225,29,72,0.85)]"
                  />
                </>
              )}
              <Layers className="relative z-10 h-3.5 w-3.5" />
              <span className="relative z-10">Collections</span>
            </button>
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="shrink-0">
            <motion.button
              type="button"
              whileTap={{ scale: 0.96 }}
              onClick={() => setShowOnboarding(true)}
              className="min-h-[40px] rounded-xl bg-[#121216] px-4 py-2 text-xs font-semibold text-[#F5F4F0] transition-colors hover:bg-[#2A2A34] whitespace-nowrap shrink-0 dark:bg-[#F5F4F0] dark:text-[#0B0B0F] dark:hover:bg-white"
            >
              Tune Feed
            </motion.button>
          </div>
        </header>
        )}

        {/* Mobile & Tablet Compact Top Strip (keeps aggregate sticky <= 15% viewport height) */}
        <AnimatePresence initial={false}>
          {activeView === 'feed' && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="pt-safe shrink-0 z-30 flex flex-col border-b border-[#E5E3DC] bg-[#F8F7F4]/90 backdrop-blur-xl lg:hidden dark:border-[#1A1A22] dark:bg-[#070709]/90"
            >
              <div className="flex min-h-[2.75rem] items-center gap-2 px-3">
                <span className="font-editorial pr-1.5 text-lg font-semibold tracking-tight whitespace-nowrap shrink-0">
                  Lines
                </span>
                <div className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto py-1">
                  {MOODS.map((mood) => {
                    const active = activeMood === mood.key;
                    const accent = MOOD_ACCENTS[mood.key];
                    return (
                      <button
                        key={mood.key}
                        type="button"
                        onClick={() => handleSelectMood(mood.key)}
                        className={`relative flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                          active
                            ? 'text-white'
                            : 'text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="mobile-mood-pill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-lg bg-[#E11D48] shadow-[0_4px_14px_rgba(225,29,72,0.35)]"
                          />
                        )}
                        <span
                          aria-hidden="true"
                          className={`relative z-10 h-1.5 w-1.5 rounded-full ${
                            active ? 'bg-white' : accent.dotClass
                          }`}
                        />
                        <span className="relative z-10">{mood.shortLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="no-scrollbar flex items-center gap-1 overflow-x-auto border-t border-[#E5E3DC]/60 px-3 py-1 dark:border-[#1A1A22]/80">
                {CATEGORY_FILTERS.map((cat) => {
                  const active = activeCategory === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => handleSelectCategory(cat.key)}
                      className={`relative flex min-h-[28px] items-center gap-1 rounded-lg px-2.5 py-0.5 text-[11px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'text-[#F5F4F0] dark:text-[#0B0B0F]'
                          : 'text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="mobile-category-pill"
                          transition={{ type: 'spring', stiffness: 440, damping: 34 }}
                          className="absolute inset-0 rounded-lg bg-[#121216] shadow-sm dark:bg-[#F5F4F0]"
                        />
                      )}
                      <span className="relative z-10">{cat.shortLabel}</span>
                      {active && (
                        <span className="relative z-10 font-code text-[10px] opacity-75">
                          {categoryCounts[cat.key]}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main Content Stage with Directional Page Transitions */}
        <AnimatePresence mode="wait" custom={viewDirection}>
          {activeView === 'feed' && (
            <motion.main
              key="view-feed"
              custom={viewDirection}
              variants={PAGE_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
              className="mx-auto grid min-h-0 flex-1 w-full max-w-[1440px] grid-cols-1 lg:h-[calc(100dvh-4rem)] lg:flex-none lg:grid-cols-[272px_minmax(0,1fr)_316px]"
            >
            {/* Left Studio Rail (Desktop) */}
            <aside className="hidden flex-col justify-between overflow-y-auto border-r border-[#E5E3DC] px-6 py-6 lg:flex dark:border-[#1A1A22]">
              <div className="space-y-6">
                {/* Format / Category Filter */}
                <section>
                  <h2 className="text-xs font-semibold text-[#646470] dark:text-[#9A9AA6]">
                    Formats
                  </h2>
                  <div className="mt-2.5 flex flex-wrap gap-1.5">
                    {CATEGORY_FILTERS.map((cat) => {
                      const active = activeCategory === cat.key;
                      const count = categoryCounts[cat.key];
                      return (
                        <button
                          key={cat.key}
                          type="button"
                          onClick={() => handleSelectCategory(cat.key)}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors ${
                            active
                              ? 'border-[#121216] bg-[#121216] text-[#F5F4F0] dark:border-[#F5F4F0] dark:bg-[#F5F4F0] dark:text-[#0B0B0F]'
                              : 'border-[#E5E3DC] bg-white text-[#646470] hover:border-[#CFCBC0] hover:text-[#121216] dark:border-[#23232C] dark:bg-[#111116] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                          }`}
                        >
                          <span>{cat.shortLabel}</span>
                          <span
                            className={`font-code text-[10px] ${
                              active
                                ? 'opacity-75'
                                : 'text-[#8E8E98] dark:text-[#6E6E7C]'
                            }`}
                          >
                            {count}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Mood Feeds */}
                <section>
                  <h2 className="text-xs font-semibold text-[#646470] dark:text-[#9A9AA6]">
                    Mood feeds
                  </h2>
                  <div className="mt-2.5 space-y-1">
                    {MOODS.map((mood) => {
                      const active = activeMood === mood.key;
                      const accent = MOOD_ACCENTS[mood.key];
                      return (
                        <button
                          key={mood.key}
                          type="button"
                          onClick={() => handleSelectMood(mood.key)}
                          className={`relative flex min-h-[42px] w-full items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors duration-150 ${
                            active
                              ? 'font-semibold text-white'
                              : 'text-[#3A3A44] hover:bg-black/[0.04] hover:text-[#121216] dark:text-[#C8C8D2] dark:hover:bg-white/[0.05] dark:hover:text-[#F5F4F0]'
                          }`}
                        >
                          {active && (
                            <motion.span
                              layoutId="desktop-mood-pill"
                              transition={{ type: 'spring', stiffness: 400, damping: 32 }}
                              className="absolute inset-0 rounded-xl bg-[#E11D48] shadow-[0_6px_18px_rgba(225,29,72,0.28)]"
                            />
                          )}
                          <span className="relative z-10 flex min-w-0 items-center gap-2.5">
                            <span
                              aria-hidden="true"
                              className={`h-1.5 w-1.5 shrink-0 rounded-full ${
                                active ? 'bg-white' : accent.dotClass
                              }`}
                            />
                            <span className="truncate whitespace-nowrap">
                              {mood.label}
                            </span>
                          </span>
                          <span
                            className={`relative z-10 font-code text-xs ${
                              active
                                ? 'text-white/85'
                                : 'text-[#8E8E98] dark:text-[#6E6E7C]'
                            }`}
                          >
                            {moodCounts[mood.key]}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </section>

                {/* Daily Drop & Forgiving Streak */}
                <section className="border-t border-[#E5E3DC] pt-6 dark:border-[#1A1A22]">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.985 }}
                    onClick={handleOpenDailyDrop}
                    className="group w-full rounded-2xl border border-[#E5E3DC] bg-white p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:border-[#E11D48] hover:shadow-md dark:border-[#23232C] dark:bg-[#111116] dark:hover:border-[#FB7185]"
                  >
                    <div className="flex items-center justify-between">
                      <span className="flex items-center gap-1.5 text-xs font-semibold text-[#BE123C] dark:text-[#FB7185]">
                        <Flame className="h-3.5 w-3.5" />
                        <span>Daily Drop</span>
                      </span>
                      <span className="font-code text-xs text-[#646470] dark:text-[#9A9AA6]">
                        {userState.streak.currentStreak}d streak
                      </span>
                    </div>
                    <p className="font-editorial mt-2 line-clamp-2 text-sm text-[#121216] dark:text-[#F5F4F0]">
                      “{dailyDropQuote.text}”
                    </p>
                    <div className="mt-2 text-[11px] text-[#646470] dark:text-[#9A9AA6]">
                      — {dailyDropQuote.character}
                    </div>
                    <div className="mt-3 flex items-center justify-between border-t border-[#E5E3DC] pt-2.5 text-[11px] text-[#646470] dark:border-[#1E1E26] dark:text-[#9A9AA6]">
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="h-3.5 w-3.5 text-emerald-500" />
                        {freezeReadyThisWeek ? '1 freeze ready' : 'Freeze active'}
                      </span>
                      <span className="font-medium text-[#121216] group-hover:text-[#E11D48] dark:text-[#F5F4F0] dark:group-hover:text-[#FB7185]">
                        {hasClaimedDailyDrop ? 'Revisit' : 'Open'}
                      </span>
                    </div>
                  </motion.button>
                </section>
              </div>

              {/* Studio Atmosphere & Theme Controls */}
              <div className="mt-6 space-y-4 border-t border-[#E5E3DC] pt-5 dark:border-[#1A1A22]">
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#646470] dark:text-[#9A9AA6]">
                      Ambient loop
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleToggleAudio()}
                      className="inline-flex items-center gap-1.5 text-xs font-medium text-[#121216] transition-colors hover:text-[#E11D48] dark:text-[#F5F4F0] dark:hover:text-[#FB7185]"
                    >
                      {audioEnabled ? (
                        <>
                          <Volume2 className="h-3.5 w-3.5 text-[#E11D48]" />
                          <span>On</span>
                        </>
                      ) : (
                        <>
                          <VolumeX className="h-3.5 w-3.5" />
                          <span>Muted</span>
                        </>
                      )}
                    </button>
                  </div>

                  <div className="mt-2 grid grid-cols-1 gap-1">
                    {AUDIO_MOODS.map((loop) => {
                      const isPlayingLoop =
                        audioEnabled && effectiveAudioMood === loop.id;
                      return (
                        <button
                          key={loop.id}
                          type="button"
                          onClick={() => void handleSelectAudioMood(loop.id)}
                          className={`flex min-h-[34px] items-center justify-between rounded-lg px-2.5 py-1 text-left text-xs transition-colors ${
                            isPlayingLoop
                              ? 'bg-[#E11D48]/12 font-medium text-[#BE123C] dark:text-[#FB7185]'
                              : 'text-[#646470] hover:bg-black/[0.04] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:bg-white/[0.05] dark:hover:text-[#F5F4F0]'
                          }`}
                        >
                          <span className="truncate">{loop.label}</span>
                          {isPlayingLoop ? (
                            <AudioBars active={!userState.reduceMotion} />
                          ) : (
                            <span className="text-[10px] opacity-70">Play</span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-1">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() =>
                      setUserState((prev) => ({
                        ...prev,
                        theme: prev.theme === 'dark' ? 'light' : 'dark',
                      }))
                    }
                    className="flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3 text-xs font-medium text-[#121216] transition-colors hover:border-[#CFCBC0] whitespace-nowrap dark:border-[#23232C] dark:bg-[#111116] dark:text-[#F5F4F0] dark:hover:border-[#3A3A48]"
                  >
                    {userState.theme === 'dark' ? (
                      <>
                        <Sun className="h-3.5 w-3.5" />
                        <span>Light</span>
                      </>
                    ) : (
                      <>
                        <Moon className="h-3.5 w-3.5" />
                        <span>Dark</span>
                      </>
                    )}
                  </motion.button>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.96 }}
                    onClick={() =>
                      setUserState((prev) => ({
                        ...prev,
                        reduceMotion: !prev.reduceMotion,
                      }))
                    }
                    aria-pressed={userState.reduceMotion}
                    className={`flex min-h-[40px] flex-1 items-center justify-center rounded-xl border px-3 text-xs font-medium transition-colors whitespace-nowrap ${
                      userState.reduceMotion
                        ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#BE123C] dark:text-[#FB7185]'
                        : 'border-[#E5E3DC] bg-white text-[#646470] hover:text-[#121216] dark:border-[#23232C] dark:bg-[#111116] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                    }`}
                  >
                    {userState.reduceMotion ? 'Motion off' : 'Motion on'}
                  </motion.button>
                </div>
              </div>
            </aside>

            {/* Center Vertical Cinema Feed Stage */}
            <section
              aria-label="Vertical quote feed"
              className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden md:px-6 md:py-4 lg:h-[calc(100dvh-4rem)]"
            >
              {/* Ambient dynamic cinema halo on tablet & desktop */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute hidden h-[72%] w-[360px] rounded-full opacity-15 blur-3xl transition-colors duration-700 md:block dark:opacity-25"
                style={{ background: currentArtwork.accentHex }}
              />

              {/* Vertical snap-scroll container with mood/category-switch transition */}
              <AnimatePresence mode="wait">
                <motion.div
                  key={`${activeCategory}-${activeMood}`}
                  ref={handleFeedContainerRef}
                  initial={{ opacity: 0, scale: 0.985, filter: 'blur(4px)' }}
                  animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
                  exit={{ opacity: 0, scale: 0.985, filter: 'blur(4px)' }}
                  transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                  className="no-scrollbar relative h-full w-full snap-y snap-mandatory overflow-y-auto md:aspect-[9/16] md:h-full md:max-h-[780px] md:w-auto md:max-w-[430px] md:rounded-2xl md:border md:border-[#E5E3DC] md:shadow-2xl dark:md:border-[#23232C]"
                >
                  {feedQuotes.length === 0 ? (
                    <div className="flex h-full w-full flex-col items-center justify-center px-6 text-center">
                      <p className="font-editorial text-lg font-medium text-[#121216] dark:text-[#F5F4F0]">
                        No lines match this combination yet.
                      </p>
                      <p className="mt-1.5 text-xs text-[#646470] dark:text-[#9A9AA6]">
                        Try switching moods or viewing all formats.
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveMood('for-you');
                          setActiveCategory('all');
                        }}
                        className="mt-4 min-h-[40px] rounded-xl bg-[#E11D48] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#BE123C]"
                      >
                        Reset filters
                      </button>
                    </div>
                  ) : (
                    feedQuotes.map((quote, idx) => (
                    <div
                      key={quote.id}
                      data-index={idx}
                      ref={(el) => {
                        cardRefs.current[idx] = el;
                      }}
                      className="h-full w-full shrink-0 snap-start snap-always"
                    >
                      <QuoteCardFrame
                        quote={quote}
                        isActive={idx === safeActiveIndex}
                        isDailyDrop={quote.id === dailyDropQuote.id}
                        showScrollHint={
                          idx === 0 &&
                          safeActiveIndex === 0 &&
                          !hasScrolledFeed &&
                          feedQuotes.length > 1
                        }
                        feedPosition={{ current: idx, total: feedQuotes.length }}
                        reduceMotion={userState.reduceMotion}
                        isSaved={isQuoteSaved(quote.id)}
                        activeReactions={userState.userReactions[quote.id] || []}
                        audioEnabled={audioEnabled}
                        onToggleAudio={() => void handleToggleAudio()}
                        onToggleReaction={handleToggleReaction}
                        onOpenSave={(q) => setSaveTarget(q)}
                        onOpenShare={(q) => setShareTarget(q)}
                        onOpenSource={(q) => setSourceTarget(q)}
                      />
                    </div>
                    ))
                  )}
                </motion.div>
              </AnimatePresence>

              {/* Tablet & Desktop subtle vertical navigation stepper */}
              <div className="pointer-events-none absolute right-4 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-2 md:flex lg:right-3 xl:right-5">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  disabled={safeActiveIndex === 0}
                  onClick={() => scrollToCard(safeActiveIndex - 1)}
                  aria-label="Previous quote"
                  className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E3DC] bg-white/95 text-[#121216] shadow-sm backdrop-blur-md transition-colors hover:border-[#BE123C] disabled:opacity-30 dark:border-[#252530] dark:bg-[#111116]/95 dark:text-[#F5F4F0] dark:hover:border-[#FB7185]"
                >
                  <ChevronUp className="h-5 w-5" />
                </motion.button>

                <span className="font-code py-1 text-xs text-[#646470] dark:text-[#9A9AA6]">
                  {String(safeActiveIndex + 1).padStart(2, '0')} /{' '}
                  {String(feedQuotes.length).padStart(2, '0')}
                </span>

                <motion.button
                  type="button"
                  whileTap={{ scale: 0.9 }}
                  disabled={safeActiveIndex >= feedQuotes.length - 1}
                  onClick={() => scrollToCard(safeActiveIndex + 1)}
                  aria-label="Next quote"
                  className="pointer-events-auto flex h-11 w-11 items-center justify-center rounded-full border border-[#E5E3DC] bg-white/95 text-[#121216] shadow-sm backdrop-blur-md transition-colors hover:border-[#BE123C] disabled:opacity-30 dark:border-[#252530] dark:bg-[#111116]/95 dark:text-[#F5F4F0] dark:hover:border-[#FB7185]"
                >
                  <ChevronDown className="h-5 w-5" />
                </motion.button>
              </div>
            </section>

            {/* Right Context Panel (Desktop) */}
            <aside className="hidden flex-col justify-between overflow-y-auto border-l border-[#E5E3DC] px-6 py-6 lg:flex dark:border-[#1A1A22]">
              <div className="space-y-7">
                {/* Active Source Provenance */}
                <section>
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold text-[#646470] dark:text-[#9A9AA6]">
                      Source provenance
                    </h2>
                    <span className="inline-flex items-center gap-1 text-xs text-emerald-700 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Verified</span>
                    </span>
                  </div>

                  <motion.div
                    key={currentQuote.id}
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.22 }}
                    className="mt-3 space-y-2.5 rounded-2xl border border-[#E5E3DC] bg-white p-4 text-sm dark:border-[#23232C] dark:bg-[#111116]"
                  >
                    <div>
                      <div className="font-semibold text-[#121216] dark:text-[#F5F4F0]">
                        {currentQuote.show}
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#646470] dark:text-[#9A9AA6]">
                        <span
                          aria-hidden="true"
                          className="inline-block h-1.5 w-1.5 rounded-full"
                          style={{ backgroundColor: currentArtwork.accentHex }}
                        />
                        <span>{currentQuote.character}</span>
                      </div>
                    </div>

                    <div className="font-code text-xs text-[#646470] dark:text-[#9A9AA6]">
                      {formatQuoteProvenance(currentQuote).compactLine}
                    </div>
                    <div className="text-xs text-[#646470] dark:text-[#9A9AA6]">
                      {formatQuoteProvenance(currentQuote).detailLine}
                    </div>

                    <div className="flex items-center gap-2 pt-2">
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setShareTarget(currentQuote)}
                        className="min-h-[40px] flex-1 rounded-xl bg-[#E11D48] px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#BE123C] whitespace-nowrap"
                      >
                        Export PNG
                      </motion.button>
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => setSourceTarget(currentQuote)}
                        className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3 py-2 text-xs font-medium text-[#646470] transition-colors hover:text-[#121216] whitespace-nowrap dark:border-[#252530] dark:bg-[#17171F] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]"
                      >
                        <Flag className="h-3.5 w-3.5" />
                        <span>Report</span>
                      </motion.button>
                    </div>
                  </motion.div>
                </section>

                {/* Quick Collections Toggle */}
                <section className="border-t border-[#E5E3DC] pt-6 dark:border-[#1A1A22]">
                  <div className="flex items-center justify-between">
                    <h2 className="text-xs font-semibold text-[#646470] dark:text-[#9A9AA6]">
                      Save to shelf
                    </h2>
                    <button
                      type="button"
                      onClick={() => setSaveTarget(currentQuote)}
                      className="text-xs font-medium text-[#BE123C] hover:underline dark:text-[#FB7185]"
                    >
                      Manage
                    </button>
                  </div>

                  <div className="mt-2.5 space-y-1.5">
                    {userState.collections.slice(0, 4).map((col) => {
                      const included = col.quoteIds.includes(currentQuote.id);
                      return (
                        <motion.button
                          key={col.id}
                          type="button"
                          whileTap={{ scale: 0.985 }}
                          onClick={() =>
                            handleToggleQuoteInCollection(col.id, currentQuote.id)
                          }
                          className={`flex min-h-[40px] w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs transition-colors ${
                            included
                              ? 'border-[#E11D48] bg-[#E11D48]/10 font-medium text-[#121216] dark:text-[#F5F4F0]'
                              : 'border-[#E5E3DC] bg-white text-[#646470] hover:border-[#CFCBC0] hover:text-[#121216] dark:border-[#23232C] dark:bg-[#111116] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                          }`}
                        >
                          <span className="truncate pr-2">{col.name}</span>
                          {included ? (
                            <Check className="h-3.5 w-3.5 shrink-0 text-[#E11D48]" />
                          ) : (
                            <Bookmark className="h-3.5 w-3.5 shrink-0 opacity-50" />
                          )}
                        </motion.button>
                      );
                    })}
                  </div>
                </section>

                {/* Up Next Filmstrip */}
                {upNextQuotes.length > 0 && (
                  <section className="border-t border-[#E5E3DC] pt-6 dark:border-[#1A1A22]">
                    <h2 className="text-xs font-semibold text-[#646470] dark:text-[#9A9AA6]">
                      Up next
                    </h2>
                    <div className="mt-3 space-y-2.5">
                      {upNextQuotes.map(({ quote, index }) => {
                        const art = resolveQuoteArtwork(quote);
                        return (
                          <button
                            key={quote.id}
                            type="button"
                            onClick={() => scrollToCard(index)}
                            className="group flex w-full items-center gap-3 rounded-xl p-1.5 text-left transition-colors hover:bg-black/[0.04] dark:hover:bg-white/[0.04]"
                          >
                            <div
                              className="h-12 w-9 shrink-0 overflow-hidden rounded-lg ring-1 ring-black/10 dark:ring-white/10"
                              style={{ background: art.fallbackGradient }}
                            >
                              <img
                                src={art.src}
                                alt={quote.show}
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                              />
                            </div>
                            <div className="min-w-0 flex-1">
                              <p className="line-clamp-1 text-xs font-medium text-[#121216] transition-colors group-hover:text-[#BE123C] dark:text-[#F5F4F0] dark:group-hover:text-[#FB7185]">
                                “{quote.text}”
                              </p>
                              <p className="mt-0.5 truncate text-[11px] text-[#646470] dark:text-[#9A9AA6]">
                                {quote.character} · {quote.show}
                              </p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>
                )}
              </div>

              <div className="mt-6 border-t border-[#E5E3DC] pt-4 text-[11px] text-[#8E8E98] dark:border-[#1A1A22] dark:text-[#666674]">
                Use ↑ / ↓ arrow keys to step through frames.
              </div>
            </aside>
            </motion.main>
          )}

          {activeView === 'daily-drop' && (
            <motion.div
              key="view-daily-drop"
              custom={viewDirection}
              variants={PAGE_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <DailyDropView
                quote={dailyDropQuote}
                streak={userState.streak}
                reduceMotion={userState.reduceMotion}
                isSaved={isQuoteSaved(dailyDropQuote.id)}
                activeReactions={userState.userReactions[dailyDropQuote.id] || []}
                audioEnabled={audioEnabled}
                onToggleAudio={() => void handleToggleAudio()}
                onToggleReaction={handleToggleReaction}
                onOpenSave={(q) => setSaveTarget(q)}
                onOpenShare={(q) => setShareTarget(q)}
                onOpenSource={(q) => setSourceTarget(q)}
                onExploreFeed={() => navigateToView('feed')}
              />
            </motion.div>
          )}

          {activeView === 'collections' && (
            <motion.div
              key="view-collections"
              custom={viewDirection}
              variants={PAGE_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <CollectionsView
                quotes={allQuotes}
                collections={userState.collections}
                reduceMotion={userState.reduceMotion}
                userReactions={userState.userReactions}
                audioEnabled={audioEnabled}
                onToggleAudio={() => void handleToggleAudio()}
                onToggleReaction={handleToggleReaction}
                onCreateCollection={(name, desc) => handleCreateCollection(name, desc)}
                onRenameCollection={handleRenameCollection}
                onDeleteCollection={handleDeleteCollection}
                onRemoveQuoteFromCollection={handleToggleQuoteInCollection}
                onOpenSave={(q) => setSaveTarget(q)}
                onOpenShare={(q) => setShareTarget(q)}
                onOpenSource={(q) => setSourceTarget(q)}
                onGoToFeed={() => navigateToView('feed')}
              />
            </motion.div>
          )}
          {activeView === 'admin' && (
            <motion.div
              key="view-admin"
              custom={viewDirection}
              variants={PAGE_VARIANTS}
              initial="initial"
              animate="animate"
              exit="exit"
            >
              <AdminView
                allQuotes={allQuotes}
                remoteIdSet={remoteIdSet}
                reportedIssues={userState.reportedIssues}
                availableShows={availableShows}
                reduceMotion={userState.reduceMotion}
                audioEnabled={audioEnabled}
                userReactions={userState.userReactions}
                onToggleAudio={() => void handleToggleAudio()}
                onToggleReaction={handleToggleReaction}
                onSavePost={handleAdminSavePost}
                onToggleHidePost={handleAdminToggleHide}
                onDeleteOrResetPost={handleAdminDeleteOrReset}
                onExitToFeed={handleExitAdminToFeed}
                onOpenSave={(q) => setSaveTarget(q)}
                onOpenShare={(q) => setShareTarget(q)}
                onOpenSource={(q) => setSourceTarget(q)}
                onNotify={notify}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile Fixed Bottom Dock (<1024px) with Futuristic Luminous Tab Capsule */}
        {activeView !== 'admin' && (
        <nav
          aria-label="Mobile navigation"
          className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E3DC]/90 bg-[#F8F7F4]/90 shadow-[0_-8px_28px_rgba(0,0,0,0.06)] backdrop-blur-2xl lg:hidden dark:border-white/[0.08] dark:bg-[#070709]/90 dark:shadow-[0_-10px_32px_rgba(0,0,0,0.5)]"
        >
          <div className="grid h-14 grid-cols-4 items-center px-1">
            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => navigateToView('feed')}
              className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                activeView === 'feed'
                  ? 'text-[#BE123C] dark:text-[#FB7185]'
                  : 'text-[#646470] dark:text-[#9A9AA6]'
              }`}
            >
              {activeView === 'feed' && (
                <>
                  <motion.span
                    layoutId="mobile-tab-indicator"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                    className="absolute top-0 h-[2.5px] w-9 rounded-full bg-gradient-to-r from-[#E11D48] via-[#FB7185] to-[#E11D48] shadow-[0_2px_12px_rgba(225,29,72,0.8)]"
                  />
                  <motion.span
                    layoutId="mobile-tab-capsule"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-x-2 inset-y-1.5 rounded-xl bg-[#E11D48]/10 ring-1 ring-[#E11D48]/25 dark:bg-[#E11D48]/14 dark:ring-[#FB7185]/25"
                  />
                </>
              )}
              <motion.span
                animate={{
                  scale: activeView === 'feed' ? 1.1 : 1,
                  y: activeView === 'feed' ? -1 : 0,
                }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="relative z-10"
              >
                <Sparkles className="h-[19px] w-[19px]" />
              </motion.span>
              <span className="relative z-10">Feed</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={handleOpenDailyDrop}
              className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                activeView === 'daily-drop'
                  ? 'text-[#BE123C] dark:text-[#FB7185]'
                  : 'text-[#646470] dark:text-[#9A9AA6]'
              }`}
            >
              {activeView === 'daily-drop' && (
                <>
                  <motion.span
                    layoutId="mobile-tab-indicator"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                    className="absolute top-0 h-[2.5px] w-9 rounded-full bg-gradient-to-r from-[#E11D48] via-[#FB7185] to-[#E11D48] shadow-[0_2px_12px_rgba(225,29,72,0.8)]"
                  />
                  <motion.span
                    layoutId="mobile-tab-capsule"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-x-2 inset-y-1.5 rounded-xl bg-[#E11D48]/10 ring-1 ring-[#E11D48]/25 dark:bg-[#E11D48]/14 dark:ring-[#FB7185]/25"
                  />
                </>
              )}
              <motion.span
                animate={{
                  scale: activeView === 'daily-drop' ? 1.1 : 1,
                  y: activeView === 'daily-drop' ? -1 : 0,
                }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="relative z-10"
              >
                <Flame className="h-[19px] w-[19px]" />
                {!hasClaimedDailyDrop && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#E11D48] ring-2 ring-[#F8F7F4] shadow-[0_0_8px_rgba(225,29,72,0.9)] dark:ring-[#070709]"
                  />
                )}
              </motion.span>
              <span className="relative z-10">Daily Drop</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => navigateToView('collections')}
              className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                activeView === 'collections'
                  ? 'text-[#BE123C] dark:text-[#FB7185]'
                  : 'text-[#646470] dark:text-[#9A9AA6]'
              }`}
            >
              {activeView === 'collections' && (
                <>
                  <motion.span
                    layoutId="mobile-tab-indicator"
                    transition={{ type: 'spring', stiffness: 440, damping: 32 }}
                    className="absolute top-0 h-[2.5px] w-9 rounded-full bg-gradient-to-r from-[#E11D48] via-[#FB7185] to-[#E11D48] shadow-[0_2px_12px_rgba(225,29,72,0.8)]"
                  />
                  <motion.span
                    layoutId="mobile-tab-capsule"
                    transition={{ type: 'spring', stiffness: 420, damping: 30 }}
                    className="absolute inset-x-2 inset-y-1.5 rounded-xl bg-[#E11D48]/10 ring-1 ring-[#E11D48]/25 dark:bg-[#E11D48]/14 dark:ring-[#FB7185]/25"
                  />
                </>
              )}
              <motion.span
                animate={{
                  scale: activeView === 'collections' ? 1.1 : 1,
                  y: activeView === 'collections' ? -1 : 0,
                }}
                transition={{ type: 'spring', stiffness: 420, damping: 24 }}
                className="relative z-10"
              >
                <Layers className="h-[19px] w-[19px]" />
              </motion.span>
              <span className="relative z-10">Collections</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.92 }}
              onClick={() => setMobilePrefsOpen(true)}
              className="relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#646470] transition-colors hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]"
            >
              <SlidersHorizontal className="h-[19px] w-[19px]" />
              <span>Prefs</span>
            </motion.button>
          </div>
        </nav>
        )}

        {/* Mobile Preferences Bottom Sheet */}
        <AnimatePresence>
          {mobilePrefsOpen && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 z-50 flex items-end justify-center bg-black/65 backdrop-blur-sm lg:hidden"
              role="dialog"
              aria-modal="true"
              aria-label="App preferences"
              onClick={() => setMobilePrefsOpen(false)}
            >
              <motion.div
                initial={{ opacity: 0, y: 48 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 40 }}
                transition={{ type: 'spring', damping: 28, stiffness: 340 }}
                className="w-full max-w-lg rounded-t-3xl border-t border-[#E5E3DC] bg-[#F8F7F4] p-5 pb-[calc(1.75rem+env(safe-area-inset-bottom,0px))] text-[#121216] shadow-2xl dark:border-[#23232C] dark:bg-[#111116] dark:text-[#F5F4F0]"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/15 dark:bg-white/15" />
                <div className="flex items-center justify-between pb-3">
                  <h2 className="text-base font-semibold">Preferences</h2>
                  <button
                    type="button"
                    onClick={() => setMobilePrefsOpen(false)}
                    aria-label="Close preferences"
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#646470] transition-colors hover:bg-black/5 dark:text-[#9A9AA6] dark:hover:bg-white/10"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </div>

                <div className="space-y-4">
                  <div>
                    <p className="mb-2 text-xs font-medium text-[#646470] dark:text-[#9A9AA6]">
                      Format filter
                    </p>
                    <div className="flex flex-wrap gap-1.5">
                      {CATEGORY_FILTERS.map((cat) => {
                        const active = activeCategory === cat.key;
                        return (
                          <motion.button
                            key={cat.key}
                            type="button"
                            whileTap={{ scale: 0.96 }}
                            onClick={() => {
                              handleSelectCategory(cat.key);
                              navigateToView('feed');
                            }}
                            className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#BE123C] dark:text-[#FB7185]'
                                : 'border-[#E5E3DC] bg-white text-[#646470] dark:border-[#23232C] dark:bg-[#17171F] dark:text-[#9A9AA6]'
                            }`}
                          >
                            <span>{cat.label}</span>
                            <span className="font-code text-[10px] opacity-70">
                              {categoryCounts[cat.key]}
                            </span>
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5">
                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() =>
                        setUserState((prev) => ({
                          ...prev,
                          theme: prev.theme === 'dark' ? 'light' : 'dark',
                        }))
                      }
                      className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-3 text-xs font-medium dark:border-[#23232C] dark:bg-[#17171F]"
                    >
                      {userState.theme === 'dark' ? (
                        <>
                          <Sun className="h-4 w-4" />
                          <span>Switch to Light</span>
                        </>
                      ) : (
                        <>
                          <Moon className="h-4 w-4" />
                          <span>Switch to Dark</span>
                        </>
                      )}
                    </motion.button>

                    <motion.button
                      type="button"
                      whileTap={{ scale: 0.97 }}
                      onClick={() =>
                        setUserState((prev) => ({
                          ...prev,
                          reduceMotion: !prev.reduceMotion,
                        }))
                      }
                      className={`flex min-h-[48px] items-center justify-center rounded-xl border px-3 text-xs font-medium ${
                        userState.reduceMotion
                          ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#BE123C] dark:text-[#FB7185]'
                          : 'border-[#E5E3DC] bg-white dark:border-[#23232C] dark:bg-[#17171F]'
                      }`}
                    >
                      {userState.reduceMotion ? 'Reduce motion: On' : 'Reduce motion: Off'}
                    </motion.button>
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs font-medium text-[#646470] dark:text-[#9A9AA6]">
                      <span>Ambient audio loop</span>
                      <button
                        type="button"
                        onClick={() => void handleToggleAudio()}
                        className="font-semibold text-[#BE123C] dark:text-[#FB7185]"
                      >
                        {audioEnabled ? 'Mute' : 'Unmute'}
                      </button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {AUDIO_MOODS.map((loop) => {
                        const active = audioEnabled && effectiveAudioMood === loop.id;
                        return (
                          <motion.button
                            key={loop.id}
                            type="button"
                            whileTap={{ scale: 0.97 }}
                            onClick={() => void handleSelectAudioMood(loop.id)}
                            className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-medium transition-colors ${
                              active
                                ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#BE123C] dark:text-[#FB7185]'
                                : 'border-[#E5E3DC] bg-white text-[#646470] dark:border-[#23232C] dark:bg-[#17171F] dark:text-[#9A9AA6]'
                            }`}
                          >
                            <span className="truncate">{loop.label}</span>
                            {active && <AudioBars active={!userState.reduceMotion} />}
                          </motion.button>
                        );
                      })}
                    </div>
                  </div>

                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    onClick={() => {
                      setMobilePrefsOpen(false);
                      setShowOnboarding(true);
                    }}
                    className="min-h-[48px] w-full rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C]"
                  >
                    Tune favorite shows &amp; moods
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Interactive Modals & Sheets */}
        <AnimatePresence>
          {showOnboarding && (
            <OnboardingModal
              key="onboarding-modal"
              isOpen={true}
              isFirstVisit={!userState.hasCompletedOnboarding}
              initialCategories={userState.favoriteCategories}
              initialShows={userState.favoriteShows}
              initialMoods={userState.favoriteMoods}
              availableShows={availableShows}
              onComplete={handleCompleteOnboarding}
              onDismiss={handleDismissOnboarding}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {saveTarget && (
            <CollectionSheet
              key={saveTarget.id}
              quote={saveTarget}
              collections={userState.collections}
              onClose={() => setSaveTarget(null)}
              onToggleQuoteInCollection={handleToggleQuoteInCollection}
              onCreateCollection={handleCreateCollection}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {shareTarget && (
            <ShareSheet
              key={shareTarget.id}
              quote={shareTarget}
              onClose={() => setShareTarget(null)}
              onNotify={notify}
            />
          )}
        </AnimatePresence>

        <AnimatePresence>
          {sourceTarget && (
            <SourceReportSheet
              key={sourceTarget.id}
              quote={sourceTarget}
              existingReports={userState.reportedIssues}
              onClose={() => setSourceTarget(null)}
              onSubmitReport={handleSubmitSourceReport}
            />
          )}
        </AnimatePresence>

        {/* Quiet Toast Feedback */}
        <AnimatePresence>
          {toast && (
            <motion.div
              key={toast}
              initial={{ opacity: 0, y: 12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.96 }}
              transition={{ type: 'spring', stiffness: 420, damping: 28 }}
              role="status"
              aria-live="polite"
              className="fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))] left-1/2 z-50 flex max-w-[calc(100vw-2rem)] -translate-x-1/2 items-center gap-2 rounded-xl border border-white/15 bg-[#121218]/95 px-4 py-2.5 text-center text-xs font-medium text-[#F5F4F0] shadow-xl backdrop-blur-md lg:bottom-6"
            >
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#E11D48]"
              />
              <span>{toast}</span>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </MotionConfig>
  );
}
