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
import { ARTWORKS, AUDIO_MOODS, CURATED_QUOTES, MOODS } from './data/catalog';
import type {
  AppView,
  AudioMood,
  Collection,
  MoodKey,
  QuoteCard,
  ReactionKey,
  SpecificMood,
  UserState,
} from './types';
import { ambientAudio } from './utils/audioEngine';
import { MOOD_ACCENTS } from './utils/moodStyles';
import {
  getDailyDropQuote,
  getIsoWeekKey,
  getLocalDateString,
  loadUserState,
  rankQuotesForUser,
  saveUserState,
} from './utils/storage';

export default function App() {
  const initialLoad = useMemo(() => loadUserState(), []);
  const [userState, setUserState] = useState<UserState>(initialLoad.state);
  const [activeView, setActiveView] = useState<AppView>(() => {
    if (typeof window === 'undefined') return 'feed';
    const param = new URLSearchParams(window.location.search).get('view');
    if (param === 'daily-drop' || param === 'collections') return param;
    return 'feed';
  });
  const [activeMood, setActiveMood] = useState<MoodKey>('for-you');
  const [activeIndex, setActiveIndex] = useState(0);
  const [hasScrolledFeed, setHasScrolledFeed] = useState(false);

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
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);

  const dailyDropQuote = useMemo(() => getDailyDropQuote(), []);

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

  // Build ordered feed based on active mood + taste onboarding picks
  const feedQuotes = useMemo(() => {
    const ranked = rankQuotesForUser(
      CURATED_QUOTES,
      userState.favoriteShows,
      userState.favoriteMoods,
      dailyDropQuote.id
    );
    if (activeMood === 'for-you') return ranked;
    return ranked.filter((q) => q.moods.includes(activeMood));
  }, [activeMood, userState.favoriteShows, userState.favoriteMoods, dailyDropQuote.id]);

  const safeActiveIndex = Math.min(activeIndex, Math.max(0, feedQuotes.length - 1));
  const currentQuote = feedQuotes[safeActiveIndex] || feedQuotes[0] || CURATED_QUOTES[0];
  const currentArtwork = ARTWORKS[currentQuote.artworkId] || ARTWORKS.rainy_tokyo;

  // Update ambient audio loop mood smoothly as the active card changes
  const effectiveAudioMood: AudioMood =
    manualAudioMood ||
    (activeView === 'daily-drop' ? dailyDropQuote.audioMood : currentQuote.audioMood);

  useEffect(() => {
    if (audioEnabled) {
      ambientAudio.setMood(effectiveAudioMood);
    }
  }, [audioEnabled, effectiveAudioMood]);

  // Track active card via IntersectionObserver on vertical snap deck
  useEffect(() => {
    if (activeView !== 'feed') return;
    const container = feedContainerRef.current;
    if (!container) return;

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
      { root: container, threshold: [0.55, 0.75] }
    );

    cardRefs.current.forEach((el) => {
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, [activeView, feedQuotes]);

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
      const started = await ambientAudio.play(effectiveAudioMood);
      if (started) {
        setAudioEnabled(true);
        const moodMeta = AUDIO_MOODS.find((m) => m.id === effectiveAudioMood);
        notify(`Playing ${moodMeta?.label || 'ambient loop'}.`);
      }
    }
  }, [audioEnabled, effectiveAudioMood, notify]);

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
    setActiveView('feed');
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
    setActiveView('daily-drop');
  };

  const handleCompleteOnboarding = (shows: string[], moods: SpecificMood[]) => {
    setUserState((prev) => ({
      ...prev,
      hasCompletedOnboarding: true,
      favoriteShows: shows,
      favoriteMoods: moods,
    }));
    setShowOnboarding(false);
    setActiveMood('for-you');
    setActiveView('feed');
    setActiveIndex(0);
    window.requestAnimationFrame(() => {
      if (feedContainerRef.current) {
        feedContainerRef.current.scrollTo({ top: 0, behavior: 'auto' });
      }
    });
    notify(
      shows.length + moods.length > 0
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

  const moodCounts = useMemo(() => {
    const counts: Record<MoodKey, number> = {
      'for-you': CURATED_QUOTES.length,
      motivated: 0,
      heartbroken: 0,
      petty: 0,
      cozy: 0,
      villain: 0,
    };
    CURATED_QUOTES.forEach((q) => {
      q.moods.forEach((m) => {
        counts[m] += 1;
      });
    });
    return counts;
  }, []);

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
        {/* Desktop Top Bar — Strict 3-Zone Contract */}
        <header className="sticky top-0 z-30 hidden h-16 items-center justify-between gap-8 border-b border-[#E5E3DC] bg-[#F8F7F4]/88 px-8 backdrop-blur-xl lg:flex dark:border-[#1A1A22] dark:bg-[#070709]/88">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveView('feed')}
            className="font-editorial text-2xl font-semibold tracking-tight text-[#121216] whitespace-nowrap shrink-0 transition-opacity hover:opacity-80 dark:text-[#F5F4F0]"
          >
            Lines
          </button>

          {/* Zone 2: Concise single-line text navigation links */}
          <nav className="flex items-center gap-8 text-sm font-medium" aria-label="Primary">
            <button
              type="button"
              onClick={() => setActiveView('feed')}
              className={`relative py-2 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'feed'
                  ? 'text-[#121216] dark:text-[#F5F4F0]'
                  : 'text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
              }`}
            >
              Feed
              {activeView === 'feed' && (
                <motion.span
                  layoutId="desktop-nav-underline"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#E11D48]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={handleOpenDailyDrop}
              className={`relative flex items-center gap-1.5 py-2 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'daily-drop'
                  ? 'text-[#121216] dark:text-[#F5F4F0]'
                  : 'text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
              }`}
            >
              <span>Daily Drop</span>
              {!hasClaimedDailyDrop && (
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#E11D48]"
                />
              )}
              {activeView === 'daily-drop' && (
                <motion.span
                  layoutId="desktop-nav-underline"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#E11D48]"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveView('collections')}
              className={`relative py-2 transition-colors whitespace-nowrap shrink-0 ${
                activeView === 'collections'
                  ? 'text-[#121216] dark:text-[#F5F4F0]'
                  : 'text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
              }`}
            >
              Collections
              {activeView === 'collections' && (
                <motion.span
                  layoutId="desktop-nav-underline"
                  transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                  className="absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-[#E11D48]"
                />
              )}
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

        {/* Mobile & Tablet Compact Top Strip (keeps aggregate sticky <= 15% viewport height) */}
        {activeView === 'feed' && (
          <div className="pt-safe shrink-0 z-30 flex min-h-[3rem] items-center gap-2 border-b border-[#E5E3DC] bg-[#F8F7F4]/90 px-3 backdrop-blur-xl lg:hidden dark:border-[#1A1A22] dark:bg-[#070709]/90">
            <span className="font-editorial pr-1.5 text-lg font-semibold tracking-tight whitespace-nowrap shrink-0">
              Lines
            </span>
            <div className="no-scrollbar flex flex-1 items-center gap-1 overflow-x-auto py-1.5">
              {MOODS.map((mood) => {
                const active = activeMood === mood.key;
                const accent = MOOD_ACCENTS[mood.key];
                return (
                  <button
                    key={mood.key}
                    type="button"
                    onClick={() => handleSelectMood(mood.key)}
                    className={`relative flex min-h-[34px] items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-white'
                        : 'text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="mobile-mood-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 rounded-lg bg-[#E11D48] shadow-sm"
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
        )}

        {/* Main Content Stage */}
        {activeView === 'feed' && (
          <main className="mx-auto grid min-h-0 flex-1 w-full max-w-[1440px] grid-cols-1 lg:h-[calc(100dvh-4rem)] lg:flex-none lg:grid-cols-[272px_minmax(0,1fr)_316px]">
            {/* Left Studio Rail (Desktop) */}
            <aside className="hidden flex-col justify-between overflow-y-auto border-r border-[#E5E3DC] px-6 py-6 lg:flex dark:border-[#1A1A22]">
              <div className="space-y-7">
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

              {/* Vertical snap-scroll container */}
              <div
                ref={feedContainerRef}
                className="no-scrollbar relative h-full w-full snap-y snap-mandatory overflow-y-auto md:aspect-[9/16] md:h-full md:max-h-[780px] md:w-auto md:max-w-[430px] md:rounded-2xl md:border md:border-[#E5E3DC] md:shadow-2xl dark:md:border-[#23232C]"
              >
                {feedQuotes.map((quote, idx) => (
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
                ))}
              </div>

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
                      {currentQuote.season} · {currentQuote.episode} ·{' '}
                      {currentQuote.timestamp}
                    </div>
                    <div className="text-xs text-[#646470] dark:text-[#9A9AA6]">
                      Episode: {currentQuote.episodeTitle}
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
                        const art = ARTWORKS[quote.artworkId] || ARTWORKS.rainy_tokyo;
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
          </main>
        )}

        {activeView === 'daily-drop' && (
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
            onExploreFeed={() => setActiveView('feed')}
          />
        )}

        {activeView === 'collections' && (
          <CollectionsView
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
            onGoToFeed={() => setActiveView('feed')}
          />
        )}

        {/* Mobile Fixed Bottom Tab Bar (<1024px) */}
        <nav
          aria-label="Mobile navigation"
          className="pb-safe fixed inset-x-0 bottom-0 z-40 border-t border-[#E5E3DC] bg-[#F8F7F4]/92 backdrop-blur-xl lg:hidden dark:border-[#1A1A22] dark:bg-[#070709]/92"
        >
          <div className="grid h-14 grid-cols-4 items-center">
            <button
              type="button"
              onClick={() => setActiveView('feed')}
              className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                activeView === 'feed'
                  ? 'text-[#BE123C] dark:text-[#FB7185]'
                  : 'text-[#646470] dark:text-[#9A9AA6]'
              }`}
            >
              {activeView === 'feed' && (
                <motion.span
                  layoutId="mobile-tab-indicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-[#E11D48]"
                />
              )}
              <Sparkles className="h-5 w-5" />
              <span>Feed</span>
            </button>

            <button
              type="button"
              onClick={handleOpenDailyDrop}
              className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                activeView === 'daily-drop'
                  ? 'text-[#BE123C] dark:text-[#FB7185]'
                  : 'text-[#646470] dark:text-[#9A9AA6]'
              }`}
            >
              {activeView === 'daily-drop' && (
                <motion.span
                  layoutId="mobile-tab-indicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-[#E11D48]"
                />
              )}
              <span className="relative">
                <Flame className="h-5 w-5" />
                {!hasClaimedDailyDrop && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-[#E11D48] ring-2 ring-[#F8F7F4] dark:ring-[#070709]"
                  />
                )}
              </span>
              <span>Daily Drop</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveView('collections')}
              className={`relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium transition-colors ${
                activeView === 'collections'
                  ? 'text-[#BE123C] dark:text-[#FB7185]'
                  : 'text-[#646470] dark:text-[#9A9AA6]'
              }`}
            >
              {activeView === 'collections' && (
                <motion.span
                  layoutId="mobile-tab-indicator"
                  transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                  className="absolute top-0 h-0.5 w-8 rounded-full bg-[#E11D48]"
                />
              )}
              <Layers className="h-5 w-5" />
              <span>Collections</span>
            </button>

            <button
              type="button"
              onClick={() => setMobilePrefsOpen(true)}
              className="relative flex h-full flex-col items-center justify-center gap-0.5 text-[10px] font-medium text-[#646470] transition-colors hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]"
            >
              <SlidersHorizontal className="h-5 w-5" />
              <span>Prefs</span>
            </button>
          </div>
        </nav>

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
              initialShows={userState.favoriteShows}
              initialMoods={userState.favoriteMoods}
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
