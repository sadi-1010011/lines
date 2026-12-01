import { CURATED_QUOTES, STARTER_COLLECTIONS } from '../data/catalog';
import type {
  QuoteCard,
  QuoteCategory,
  SpecificMood,
  StreakState,
  UserState,
} from '../types';
import { getQuoteCategory } from './quoteMeta';

export const STORAGE_KEY = 'lines_app_state_v1';

export function getLocalDateString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getIsoWeekKey(date: Date = new Date()): string {
  const target = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const dayNum = (target.getDay() + 6) % 7;
  target.setDate(target.getDate() - dayNum + 3);
  const firstThursday = target.valueOf();
  target.setMonth(0, 1);
  if (target.getDay() !== 4) {
    target.setMonth(0, 1 + ((4 - target.getDay() + 7) % 7));
  }
  const weekNumber = 1 + Math.ceil((firstThursday - target.valueOf()) / 604800000);
  return `${target.getFullYear()}-W${String(weekNumber).padStart(2, '0')}`;
}

function daysBetween(dateStrA: string, dateStrB: string): number {
  const [yA, mA, dA] = dateStrA.split('-').map(Number);
  const [yB, mB, dB] = dateStrB.split('-').map(Number);
  const utcA = Date.UTC(yA, mA - 1, dA);
  const utcB = Date.UTC(yB, mB - 1, dB);
  return Math.round((utcB - utcA) / 86400000);
}

export function getDailyDropQuote(
  quotes: QuoteCard[] = CURATED_QUOTES,
  date: Date = new Date()
): QuoteCard {
  const pool = quotes.length > 0 ? quotes : CURATED_QUOTES;
  const dateKey = getLocalDateString(date);
  let hash = 0;
  for (let i = 0; i < dateKey.length; i++) {
    hash = (hash * 31 + dateKey.charCodeAt(i)) >>> 0;
  }
  const index = hash % pool.length;
  return pool[index];
}

export function getDefaultStreak(today: string = getLocalDateString()): StreakState {
  return {
    currentStreak: 1,
    longestStreak: 1,
    lastVisitDate: today,
    dailyDropClaimedDate: null,
    freezeUsedWeek: null,
    freezeProtectedDate: null,
    visitHistory: [today],
  };
}

export function getDefaultUserState(): UserState {
  const prefersReduced =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  return {
    hasCompletedOnboarding: false,
    favoriteCategories: [],
    favoriteShows: [],
    favoriteMoods: [],
    collections: STARTER_COLLECTIONS,
    userReactions: {},
    reportedIssues: [],
    streak: getDefaultStreak(),
    theme: 'dark',
    reduceMotion: Boolean(prefersReduced),
  };
}

/**
 * Evaluates visit streak with forgiveness:
 * - Same day: preserves streak.
 * - Next day (diff === 1): increments streak.
 * - Missed 1 day (diff === 2): automatically applies weekly Streak Freeze if available for this ISO week.
 * - Missed > 1 day (or freeze already used): resets streak gracefully to 1.
 */
export function evaluateVisitStreak(
  prev: StreakState,
  now: Date = new Date()
): { streak: StreakState; freezeJustApplied: boolean } {
  const today = getLocalDateString(now);
  const thisWeek = getIsoWeekKey(now);

  if (!prev.lastVisitDate) {
    return { streak: getDefaultStreak(today), freezeJustApplied: false };
  }

  const diff = daysBetween(prev.lastVisitDate, today);
  const historySet = new Set(prev.visitHistory || []);
  historySet.add(today);
  const visitHistory = Array.from(historySet).sort().slice(-14);

  if (diff <= 0) {
    return {
      streak: { ...prev, visitHistory },
      freezeJustApplied: false,
    };
  }

  if (diff === 1) {
    const nextStreak = prev.currentStreak + 1;
    return {
      streak: {
        ...prev,
        currentStreak: nextStreak,
        longestStreak: Math.max(prev.longestStreak, nextStreak),
        lastVisitDate: today,
        visitHistory,
      },
      freezeJustApplied: false,
    };
  }

  if (diff === 2 && prev.freezeUsedWeek !== thisWeek) {
    const nextStreak = prev.currentStreak + 1;
    return {
      streak: {
        ...prev,
        currentStreak: nextStreak,
        longestStreak: Math.max(prev.longestStreak, nextStreak),
        lastVisitDate: today,
        freezeUsedWeek: thisWeek,
        freezeProtectedDate: today,
        visitHistory,
      },
      freezeJustApplied: true,
    };
  }

  return {
    streak: {
      ...prev,
      currentStreak: 1,
      longestStreak: Math.max(prev.longestStreak, 1),
      lastVisitDate: today,
      visitHistory,
    },
    freezeJustApplied: false,
  };
}

export function loadUserState(): { state: UserState; freezeJustApplied: boolean } {
  const fallback = getDefaultUserState();
  if (typeof window === 'undefined') {
    return { state: fallback, freezeJustApplied: false };
  }

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      return { state: fallback, freezeJustApplied: false };
    }
    const parsed = JSON.parse(raw) as Partial<UserState>;
    const mergedStreakBase: StreakState = {
      ...fallback.streak,
      ...(parsed.streak || {}),
    };
    const { streak, freezeJustApplied } = evaluateVisitStreak(mergedStreakBase);

    const state: UserState = {
      hasCompletedOnboarding: Boolean(parsed.hasCompletedOnboarding),
      favoriteCategories: Array.isArray(parsed.favoriteCategories)
        ? parsed.favoriteCategories
        : [],
      favoriteShows: Array.isArray(parsed.favoriteShows) ? parsed.favoriteShows : [],
      favoriteMoods: Array.isArray(parsed.favoriteMoods) ? parsed.favoriteMoods : [],
      collections:
        Array.isArray(parsed.collections) && parsed.collections.length > 0
          ? parsed.collections
          : STARTER_COLLECTIONS,
      userReactions:
        parsed.userReactions && typeof parsed.userReactions === 'object'
          ? parsed.userReactions
          : {},
      reportedIssues: Array.isArray(parsed.reportedIssues) ? parsed.reportedIssues : [],
      streak,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      reduceMotion:
        typeof parsed.reduceMotion === 'boolean'
          ? parsed.reduceMotion
          : fallback.reduceMotion,
    };

    return { state, freezeJustApplied };
  } catch {
    return { state: fallback, freezeJustApplied: false };
  }
}

export function saveUserState(state: UserState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Gracefully ignore storage quota errors
  }
}

export function rankQuotesForUser(
  quotes: QuoteCard[],
  favoriteShows: string[],
  favoriteMoods: SpecificMood[],
  dailyDropId: string,
  favoriteCategories: QuoteCategory[] = []
): QuoteCard[] {
  if (
    favoriteShows.length === 0 &&
    favoriteMoods.length === 0 &&
    favoriteCategories.length === 0
  ) {
    return quotes;
  }

  const showSet = new Set(favoriteShows);
  const moodSet = new Set(favoriteMoods);
  const categorySet = new Set(favoriteCategories);

  return [...quotes].sort((a, b) => {
    const score = (q: QuoteCard) => {
      let pts = 0;
      if (showSet.has(q.show)) pts += 4;
      if (categorySet.has(getQuoteCategory(q))) pts += 1.5;
      q.moods.forEach((m) => {
        if (moodSet.has(m)) pts += 2.5;
      });
      if (q.id === dailyDropId) pts += 0.5;
      return pts;
    };

    const diff = score(b) - score(a);
    if (diff !== 0) return diff;
    return (
      b.baseReactions.fire +
      b.baseReactions.cry +
      b.baseReactions.skull -
      (a.baseReactions.fire + a.baseReactions.cry + a.baseReactions.skull)
    );
  });
}

export function getRecentSevenDays(now: Date = new Date()): {
  dateStr: string;
  dayShort: string;
  dayNum: number;
  isToday: boolean;
}[] {
  const days = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
  const result = [];
  for (let offset = 6; offset >= 0; offset--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset);
    result.push({
      dateStr: getLocalDateString(d),
      dayShort: days[d.getDay()],
      dayNum: d.getDate(),
      isToday: offset === 0,
    });
  }
  return result;
}
