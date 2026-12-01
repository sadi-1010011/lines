import { motion } from 'motion/react';
import {
  ArrowRight,
  Bookmark,
  Calendar,
  Flame,
  Share2,
  ShieldCheck,
} from 'lucide-react';
import { resolveQuoteArtwork } from '../utils/artworkResolver';
import { formatQuoteProvenance } from '../utils/quoteMeta';
import type { QuoteCard, ReactionKey, StreakState } from '../types';
import { getIsoWeekKey, getRecentSevenDays } from '../utils/storage';
import { QuoteCardFrame } from './QuoteCardFrame';

interface DailyDropViewProps {
  quote: QuoteCard;
  streak: StreakState;
  reduceMotion: boolean;
  isSaved: boolean;
  activeReactions: ReactionKey[];
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onToggleReaction: (quoteId: string, key: ReactionKey) => void;
  onOpenSave: (quote: QuoteCard) => void;
  onOpenShare: (quote: QuoteCard) => void;
  onOpenSource: (quote: QuoteCard) => void;
  onExploreFeed: () => void;
}

export function DailyDropView({
  quote,
  streak,
  reduceMotion,
  isSaved,
  activeReactions,
  audioEnabled,
  onToggleAudio,
  onToggleReaction,
  onOpenSave,
  onOpenShare,
  onOpenSource,
  onExploreFeed,
}: DailyDropViewProps) {
  const todayLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
  }).format(new Date());

  const artwork = resolveQuoteArtwork(quote);
  const thisWeek = getIsoWeekKey();
  const freezeAvailable = streak.freezeUsedWeek !== thisWeek;
  const recentDays = getRecentSevenDays();
  const visitedSet = new Set(streak.visitHistory);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-7 px-4 py-5 pb-[calc(5.5rem+env(safe-area-inset-bottom,0px))] sm:px-6 sm:py-6 lg:grid lg:grid-cols-12 lg:items-stretch lg:gap-10 lg:px-8 lg:py-8 lg:pb-10">
      {/* Left / Center Cinematic Frame */}
      <motion.div
        initial={{ opacity: 0, y: 14, scale: 0.985 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
        className="relative flex items-center justify-center lg:col-span-6"
      >
        {/* Soft ambient aura behind the card */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-[75%] w-[70%] rounded-full opacity-20 blur-3xl transition-colors duration-700 dark:opacity-28"
          style={{ background: artwork.accentHex }}
        />

        <div className="relative aspect-[9/16] w-full max-w-[min(390px,calc(72dvh*9/16))] overflow-hidden rounded-2xl border border-[#E5E3DC] shadow-2xl lg:h-[calc(100dvh-8.5rem)] lg:max-h-[720px] lg:w-auto lg:max-w-[405px] dark:border-[#23232C]">
          <QuoteCardFrame
            quote={quote}
            isActive={true}
            isDailyDrop={true}
            reduceMotion={reduceMotion}
            isSaved={isSaved}
            activeReactions={activeReactions}
            audioEnabled={audioEnabled}
            onToggleAudio={onToggleAudio}
            onToggleReaction={onToggleReaction}
            onOpenSave={onOpenSave}
            onOpenShare={onOpenShare}
            onOpenSource={onOpenSource}
            compactControls={true}
          />
        </div>
      </motion.div>

      {/* Right Editorial Daily Drop & Forgiving Streak Panel */}
      <motion.div
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.42, delay: 0.06, ease: [0.16, 1, 0.3, 1] }}
        className="flex flex-col justify-between gap-7 lg:col-span-6 lg:py-2"
      >
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#646470] dark:text-[#9A9AA6]">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#E5E3DC] bg-white px-2.5 py-1 font-medium text-[#121216] dark:border-[#252530] dark:bg-[#13131A] dark:text-[#F5F4F0]">
              <Calendar className="h-3.5 w-3.5 text-[#E11D48]" aria-hidden="true" />
              <span>{todayLabel}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E11D48]/10 px-2.5 py-1 font-medium text-[#BE123C] dark:text-[#FB7185]">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 rounded-full bg-[#E11D48]"
              />
              <span>Transmission · {quote.character}</span>
            </span>
          </div>

          {/* Character-voice daily transmission headline */}
          <div className="mt-4 rounded-2xl border border-[#E5E3DC] bg-white/75 p-5 backdrop-blur-md dark:border-[#23232C] dark:bg-[#111116]/85">
            <div className="flex items-center justify-between text-[11px] font-medium text-[#646470] dark:text-[#9A9AA6]">
              <span>Voice note from {quote.show}</span>
              <span className="font-code">{formatQuoteProvenance(quote).shortCode}</span>
            </div>
            <h1
              className="font-editorial mt-2 text-[1.65rem] leading-[1.18] font-semibold tracking-tight text-[#121216] sm:text-3xl dark:text-[#F5F4F0]"
              style={{ textWrap: 'balance' }}
            >
              {quote.dropNote}
            </h1>
            <p className="mt-3 text-xs sm:text-sm leading-relaxed text-[#646470] dark:text-[#9A9AA6]">
              One hand-picked line drops every day at midnight local time. Open it once to keep your streak alive—and if life gets busy, your weekly freeze protects one missed day automatically.
            </p>
          </div>

          {/* Direct actions */}
          <div className="mt-5 flex flex-wrap items-center gap-2.5 sm:gap-3">
            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onOpenShare(quote)}
              className="flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-5 py-2.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(225,29,72,0.28)] transition-colors hover:bg-[#BE123C] whitespace-nowrap"
            >
              <Share2 className="h-4 w-4" />
              <span>Share today’s card</span>
            </motion.button>

            <motion.button
              type="button"
              whileTap={{ scale: 0.97 }}
              onClick={() => onOpenSave(quote)}
              className="flex min-h-[44px] flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2.5 text-sm font-medium text-[#121216] transition-colors hover:border-[#CFCBC0] whitespace-nowrap dark:border-[#252530] dark:bg-[#13131A] dark:text-[#F5F4F0] dark:hover:border-[#3A3A48]"
            >
              <Bookmark
                className="h-4 w-4 text-[#E11D48]"
                fill={isSaved ? 'currentColor' : 'none'}
              />
              <span>{isSaved ? 'Saved in collections' : 'Save line'}</span>
            </motion.button>
          </div>
        </div>

        {/* Streak & Forgiveness Ledger */}
        <section className="rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6 dark:border-[#23232C] dark:bg-[#111116]">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E3DC] pb-5 dark:border-[#202029]">
            <div className="flex items-center gap-3.5">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E11D48]/12 text-[#E11D48] ring-1 ring-[#E11D48]/25">
                <Flame className="h-6 w-6" aria-hidden="true" />
              </div>
              <div>
                <div className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]">
                  Current visit streak
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span className="font-code text-3xl sm:text-4xl font-medium text-[#121216] dark:text-[#F5F4F0]">
                    {streak.currentStreak}
                  </span>
                  <span className="text-sm text-[#646470] dark:text-[#9A9AA6]">
                    {streak.currentStreak === 1 ? 'day' : 'days'}
                  </span>
                </div>
              </div>
            </div>

            <div className="text-right">
              <div className="text-xs text-[#646470] dark:text-[#9A9AA6]">Best run</div>
              <div className="font-code mt-1 text-lg font-medium text-[#121216] dark:text-[#F5F4F0]">
                {streak.longestStreak} {streak.longestStreak === 1 ? 'day' : 'days'}
              </div>
            </div>
          </div>

          {/* 7-day cadence */}
          <div className="mt-5">
            <div className="flex items-center justify-between text-xs text-[#646470] dark:text-[#9A9AA6]">
              <span>Last 7 days</span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
                Today logged
              </span>
            </div>
            <div className="mt-3 grid grid-cols-7 gap-1.5 sm:gap-2">
              {recentDays.map((day, idx) => {
                const visited = visitedSet.has(day.dateStr);
                const freezeProtected = streak.freezeProtectedDate === day.dateStr;
                return (
                  <motion.div
                    key={day.dateStr}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.08 + idx * 0.03, duration: 0.25 }}
                    title={
                      freezeProtected
                        ? 'Protected by weekly streak freeze'
                        : day.isToday
                          ? 'Today'
                          : visited
                            ? 'Visited'
                            : 'Missed'
                    }
                    className={`flex flex-col items-center justify-center rounded-xl border py-2 sm:py-2.5 transition-colors ${
                      day.isToday
                        ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#121216] dark:text-[#F5F4F0]'
                        : freezeProtected
                          ? 'border-emerald-500/45 bg-emerald-500/10 text-[#121216] dark:text-[#F5F4F0]'
                          : visited
                            ? 'border-[#E5E3DC] bg-[#F8F7F4] text-[#121216] dark:border-[#2A2A36] dark:bg-[#191922] dark:text-[#F5F4F0]'
                            : 'border-transparent bg-black/[0.03] text-[#8E8E98] dark:bg-white/[0.03] dark:text-[#666674]'
                    }`}
                  >
                    <span className="text-[10px] sm:text-[11px] font-medium">{day.dayShort}</span>
                    <span className="font-code mt-0.5 sm:mt-1 text-xs">{day.dayNum}</span>
                    <span
                      aria-hidden="true"
                      className={`mt-1 h-1.5 w-1.5 rounded-full ${
                        day.isToday
                          ? 'bg-[#E11D48]'
                          : freezeProtected || visited
                            ? 'bg-emerald-500'
                            : 'bg-transparent'
                      }`}
                    />
                  </motion.div>
                );
              })}
            </div>
          </div>

          {/* Forgiving weekly freeze indicator */}
          <div className="mt-5 flex items-start gap-3 border-t border-[#E5E3DC] pt-4 text-xs dark:border-[#202029]">
            <ShieldCheck
              className={`mt-0.5 h-4 w-4 shrink-0 ${
                freezeAvailable
                  ? 'text-emerald-600 dark:text-emerald-400'
                  : 'text-[#646470] dark:text-[#9A9AA6]'
              }`}
              aria-hidden="true"
            />
            <div>
              <div className="font-semibold text-[#121216] dark:text-[#F5F4F0]">
                {freezeAvailable
                  ? '1 weekly streak freeze ready'
                  : 'Weekly streak freeze active'}
              </div>
              <p className="mt-0.5 text-[#646470] dark:text-[#9A9AA6]">
                {freezeAvailable
                  ? 'Miss a day this week and your streak stays intact automatically—zero penalty.'
                  : 'Your freeze already protected a missed day this week and refreshes next Monday.'}
              </p>
            </div>
          </div>
        </section>

        <button
          type="button"
          onClick={onExploreFeed}
          className="group inline-flex min-h-[44px] items-center gap-2 self-start text-sm font-medium text-[#121216] underline-offset-4 hover:text-[#BE123C] hover:underline dark:text-[#F5F4F0] dark:hover:text-[#FB7185]"
        >
          <span>Continue into your personalized feed</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
        </button>
      </motion.div>
    </div>
  );
}
