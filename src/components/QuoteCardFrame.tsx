import { useRef, useState, type MouseEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bookmark,
  CheckCircle2,
  ChevronDown,
  Flag,
  Share2,
  VolumeX,
} from 'lucide-react';
import { REACTIONS } from '../data/catalog';
import { resolveQuoteArtwork } from '../utils/artworkResolver';
import {
  formatQuoteProvenance,
  getCategoryMeta,
  getQuoteCategory,
} from '../utils/quoteMeta';
import type { QuoteCard, ReactionKey } from '../types';
import { AudioBars } from './AudioBars';

interface QuoteCardFrameProps {
  quote: QuoteCard;
  isActive: boolean;
  reduceMotion: boolean;
  isDailyDrop?: boolean;
  showScrollHint?: boolean;
  feedPosition?: { current: number; total: number };
  isSaved: boolean;
  activeReactions: ReactionKey[];
  audioEnabled: boolean;
  onToggleAudio: () => void;
  onToggleReaction: (quoteId: string, key: ReactionKey) => void;
  onOpenSave: (quote: QuoteCard) => void;
  onOpenShare: (quote: QuoteCard) => void;
  onOpenSource: (quote: QuoteCard) => void;
  compactControls?: boolean;
}

interface BurstPoint {
  id: number;
  x: number;
  y: number;
}

function formatCompactCount(n: number): string {
  if (n >= 1000) {
    return `${(n / 1000).toFixed(1).replace(/\.0$/, '')}k`;
  }
  return String(n);
}

export function QuoteCardFrame({
  quote,
  isActive,
  reduceMotion,
  isDailyDrop = false,
  showScrollHint = false,
  feedPosition,
  isSaved,
  activeReactions,
  audioEnabled,
  onToggleAudio,
  onToggleReaction,
  onOpenSave,
  onOpenShare,
  onOpenSource,
  compactControls = false,
}: QuoteCardFrameProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const [bouncedKey, setBouncedKey] = useState<ReactionKey | null>(null);
  const [pulseKey, setPulseKey] = useState<ReactionKey | null>(null);
  const [bursts, setBursts] = useState<BurstPoint[]>([]);
  const lastTapRef = useRef<{ time: number; x: number; y: number } | null>(null);

  const artwork = resolveQuoteArtwork(quote);
  const provenance = formatQuoteProvenance(quote);
  const words = quote.text.split(' ');
  const isLongQuote = quote.text.length > 92;
  const isVillainStyle = quote.typographyStyle === 'sharp-villain';

  const scrimBackground =
    quote.textPosition === 'upper'
      ? artwork.scrimTop
      : quote.textPosition === 'lower'
        ? artwork.scrimBottom
        : artwork.scrimCenter;

  const typographyClass = (() => {
    switch (quote.typographyStyle) {
      case 'editorial-serif':
        return isLongQuote
          ? 'font-editorial font-normal tracking-[-0.012em] leading-[1.22] text-[clamp(1.38rem,4.6vw,1.88rem)]'
          : 'font-editorial font-normal tracking-[-0.012em] leading-[1.18] text-[clamp(1.58rem,5.4vw,2.15rem)]';
      case 'italic-whisper':
        return isLongQuote
          ? 'font-editorial italic font-normal tracking-[-0.005em] leading-[1.25] text-[clamp(1.38rem,4.6vw,1.88rem)]'
          : 'font-editorial italic font-normal tracking-[-0.005em] leading-[1.22] text-[clamp(1.58rem,5.4vw,2.15rem)]';
      case 'sharp-villain':
        return isLongQuote
          ? 'font-ui font-bold tracking-[-0.024em] leading-[1.18] text-[clamp(1.34rem,4.5vw,1.82rem)]'
          : 'font-ui font-bold tracking-[-0.025em] leading-[1.14] text-[clamp(1.54rem,5.2vw,2.08rem)]';
      case 'bold-sans':
      default:
        return isLongQuote
          ? 'font-ui font-semibold tracking-[-0.02em] leading-[1.2] text-[clamp(1.34rem,4.5vw,1.82rem)]'
          : 'font-ui font-semibold tracking-[-0.02em] leading-[1.17] text-[clamp(1.52rem,5.1vw,2.02rem)]';
    }
  })();

  const positionClass =
    quote.textPosition === 'upper'
      ? 'justify-start pt-16 sm:pt-20'
      : quote.textPosition === 'lower'
        ? 'justify-end pb-28 sm:pb-32'
        : 'justify-center pb-10 sm:pb-6';

  const handleReactionClick = (key: ReactionKey) => {
    const willActivate = !activeReactions.includes(key);
    setBouncedKey(key);
    if (willActivate) {
      setPulseKey(key);
      window.setTimeout(() => {
        setPulseKey((prev) => (prev === key ? null : prev));
      }, 450);
    }
    onToggleReaction(quote.id, key);
    window.setTimeout(() => {
      setBouncedKey((prev) => (prev === key ? null : prev));
    }, 280);
  };

  const handleSurfaceClick = (e: MouseEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button')) return;

    const now = Date.now();
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const prev = lastTapRef.current;
    if (
      prev &&
      now - prev.time < 300 &&
      Math.hypot(x - prev.x, y - prev.y) < 48
    ) {
      lastTapRef.current = null;
      const id = now;
      setBursts((curr) => [...curr.slice(-3), { id, x, y }]);
      window.setTimeout(() => {
        setBursts((curr) => curr.filter((b) => b.id !== id));
      }, 750);

      if (!activeReactions.includes('fire')) {
        handleReactionClick('fire');
      } else {
        setBouncedKey('fire');
        setPulseKey('fire');
        window.setTimeout(() => {
          setBouncedKey((curr) => (curr === 'fire' ? null : curr));
          setPulseKey((curr) => (curr === 'fire' ? null : curr));
        }, 360);
      }
      return;
    }

    lastTapRef.current = { time: now, x, y };
  };

  const progressFraction =
    feedPosition && feedPosition.total > 0
      ? Math.max(0.06, (feedPosition.current + 1) / feedPosition.total)
      : 0;

  return (
    <article
      onClick={handleSurfaceClick}
      className="relative h-full w-full overflow-hidden bg-[#0A0A0E] text-[#F5F4F0] select-none"
      aria-label={`Quote by ${quote.character} from ${quote.show}`}
    >
      {/* Background artwork layer with fallback gradient & subtle Ken Burns motion */}
      <div
        className="absolute inset-0 overflow-hidden"
        style={{ background: artwork.fallbackGradient }}
      >
        {!imgFailed && (
          <img
            src={artwork.src}
            alt={`${artwork.title} — atmospheric background for ${quote.show}`}
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className={`h-full w-full object-cover object-center transition-opacity duration-500 ${
              isActive && !reduceMotion ? 'animate-ken-burns' : ''
            }`}
          />
        )}
      </div>

      {/* Measured directional scrim for >= 4.5:1 contrast without heavy boxes */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{ background: scrimBackground }}
      />

      {/* Sampled color-graded ambient sheen matching artwork accentHex */}
      <div
        className="pointer-events-none absolute inset-0"
        style={{
          background: `radial-gradient(circle at 82% 16%, ${artwork.accentHex}24 0%, transparent 56%)`,
        }}
      />

      {/* Subtle cinema vignette & glass bezel */}
      <div
        className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/10"
        style={{
          background:
            'radial-gradient(circle at 50% 50%, transparent 54%, rgba(4,4,8,0.46) 100%)',
        }}
      />

      {/* Subtle cinema film grain */}
      <div className="film-grain pointer-events-none absolute inset-0 opacity-35" />

      {/* Vertical deck progress indicator (only in feed mode) */}
      {feedPosition && feedPosition.total > 1 && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-2 top-1/2 z-20 hidden -translate-y-1/2 sm:flex md:hidden"
        >
          <div className="h-14 w-[2.5px] overflow-hidden rounded-full bg-white/15 backdrop-blur-sm">
            <motion.div
              className="w-full rounded-full"
              initial={false}
              animate={{ height: `${progressFraction * 100}%` }}
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              style={{ backgroundColor: artwork.accentHex }}
            />
          </div>
        </div>
      )}

      {/* Double-tap floating reaction bursts + kinetic ring */}
      <AnimatePresence>
        {bursts.map((burst) => (
          <motion.div
            key={burst.id}
            initial={{ opacity: 0, scale: 0.4, y: 0 }}
            animate={{ opacity: [0, 1, 1, 0], scale: [0.4, 1.35, 1.15, 1.5], y: -56 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
            style={{ left: burst.x - 24, top: burst.y - 24 }}
            className="pointer-events-none absolute z-30 flex h-12 w-12 items-center justify-center text-4xl drop-shadow-[0_6px_18px_rgba(225,29,72,0.55)]"
            aria-hidden="true"
          >
            🔥
          </motion.div>
        ))}
      </AnimatePresence>

      {/* Top unobtrusive quiet metadata pill + audio toggle */}
      <motion.div
        animate={{ opacity: isActive ? 1 : 0.6, y: isActive ? 0 : -4 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="absolute inset-x-0 top-0 z-20 flex items-center justify-between gap-2 px-4 pt-3.5 sm:px-6 sm:pt-5"
      >
        <div className="flex min-w-0 items-center gap-2 rounded-full bg-black/32 px-3 py-1.5 text-xs text-[#F5F4F0]/90 backdrop-blur-xl ring-1 ring-white/12">
          {isDailyDrop && (
            <>
              <span className="inline-flex shrink-0 items-center gap-1.5 font-semibold text-[#FB7185]">
                <span
                  aria-hidden="true"
                  className="h-1.5 w-1.5 rounded-full bg-[#FB7185]"
                />
                Daily Drop
              </span>
              <span aria-hidden="true" className="text-[#F5F4F0]/35">
                ·
              </span>
            </>
          )}
          <span className="truncate max-w-[140px] sm:max-w-[195px] font-medium">
            {quote.show}
          </span>
          <span
            aria-hidden="true"
            className="text-[#F5F4F0]/35"
          >
            ·
          </span>
          <span className="shrink-0 text-[10px] font-medium text-[#F5F4F0]/65">
            {getCategoryMeta(getQuoteCategory(quote)).shortLabel}
          </span>
          {feedPosition && feedPosition.total > 1 && (
            <span className="font-code shrink-0 text-[10px] text-[#F5F4F0]/55 md:hidden">
              {String(feedPosition.current + 1).padStart(2, '0')}/
              {String(feedPosition.total).padStart(2, '0')}
            </span>
          )}
        </div>

        <motion.button
          type="button"
          whileHover={{ scale: 1.06 }}
          whileTap={{ scale: 0.9 }}
          onClick={onToggleAudio}
          aria-label={audioEnabled ? 'Mute ambient audio' : 'Play ambient audio'}
          title={audioEnabled ? 'Mute ambient loop' : 'Play ambient loop'}
          className={`flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full backdrop-blur-xl ring-1 transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48] ${
            audioEnabled
              ? 'bg-[#E11D48]/25 text-[#FB7185] ring-[#FB7185]/45 shadow-[0_0_16px_rgba(225,29,72,0.3)] hover:bg-[#E11D48]/35'
              : 'bg-black/38 text-[#F5F4F0]/90 ring-white/12 hover:bg-black/58'
          }`}
        >
          {audioEnabled ? (
            <AudioBars active={!reduceMotion} />
          ) : (
            <VolumeX className="h-[18px] w-[18px]" />
          )}
        </motion.button>
      </motion.div>

      {/* Center / Positioned Quote Typography with cinema focus depth */}
      <motion.div
        animate={{
          opacity: isActive ? 1 : 0.55,
          scale: isActive ? 1 : 0.97,
        }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className={`relative z-10 flex h-full flex-col px-5 pr-[4.75rem] sm:px-8 sm:pr-22 ${positionClass}`}
      >
        <div className="max-w-[30ch]">
          <blockquote
            className={`${typographyClass} text-[#F5F4F0] drop-shadow-[0_4px_24px_rgba(0,0,0,0.55)]`}
            style={{ textWrap: 'balance' }}
          >
            <span
              aria-hidden="true"
              className="mr-0.5 opacity-90"
              style={{ color: artwork.accentHex }}
            >
              “
            </span>
            {words.map((word, index) => (
              <span
                key={`${quote.id}-${isActive ? 'active' : 'idle'}-${index}`}
                className={
                  isActive && !reduceMotion
                    ? 'animate-word-reveal inline-block mr-[0.26em]'
                    : 'inline-block mr-[0.26em]'
                }
                style={
                  isActive && !reduceMotion
                    ? { animationDelay: `${Math.min(index * 30, 580)}ms` }
                    : undefined
                }
              >
                {word}
              </span>
            ))}
            <span
              aria-hidden="true"
              className="-ml-1 opacity-90"
              style={{ color: artwork.accentHex }}
            >
              ”
            </span>
          </blockquote>

          <div
            className={`mt-4 sm:mt-5 flex items-center gap-2.5 ${
              isVillainStyle
                ? 'text-[11px] sm:text-xs font-semibold uppercase tracking-[0.08em] text-[#F5F4F0]/95'
                : 'text-xs sm:text-sm font-medium tracking-[0.01em] text-[#F5F4F0]/92'
            } ${isActive && !reduceMotion ? 'animate-word-reveal' : ''}`}
            style={
              isActive && !reduceMotion
                ? { animationDelay: `${Math.min(words.length * 30 + 110, 700)}ms` }
                : undefined
            }
          >
            <span
              aria-hidden="true"
              className={`inline-block h-[2px] w-6 rounded-full ${
                isActive && !reduceMotion ? 'animate-rule-reveal' : ''
              }`}
              style={{
                backgroundColor: artwork.accentHex,
                ...(isActive && !reduceMotion
                  ? { animationDelay: `${Math.min(words.length * 30 + 60, 650)}ms` }
                  : {}),
              }}
            />
            <span>{quote.character}</span>
          </div>
        </div>
      </motion.div>

      {/* Right-edge thumb-ergonomic vertical action rail */}
      <motion.div
        animate={{ opacity: isActive ? 1 : 0.65, x: isActive ? 0 : 4 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className={`absolute right-2 z-20 flex flex-col items-center gap-1 sm:right-3.5 sm:gap-1.5 ${
          compactControls ? 'bottom-16' : 'bottom-[4.5rem] sm:bottom-16'
        }`}
      >
        {REACTIONS.map((reaction) => {
          const isReacted = activeReactions.includes(reaction.key);
          const count = quote.baseReactions[reaction.key] + (isReacted ? 1 : 0);
          return (
            <motion.button
              key={reaction.key}
              type="button"
              whileHover={{ scale: 1.08 }}
              whileTap={{ scale: 0.85 }}
              onClick={() => handleReactionClick(reaction.key)}
              aria-pressed={isReacted}
              aria-label={`${reaction.label} (${count})`}
              className="group relative flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded-xl px-1 py-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
            >
              {/* Kinetic expanding pulse ring on reaction activation */}
              <AnimatePresence>
                {pulseKey === reaction.key && !reduceMotion && (
                  <motion.span
                    initial={{ scale: 0.7, opacity: 0.85 }}
                    animate={{ scale: 1.85, opacity: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.44, ease: [0.16, 1, 0.3, 1] }}
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1 h-9 w-9 rounded-full border border-[#FB7185]"
                  />
                )}
              </AnimatePresence>

              <motion.span
                animate={
                  bouncedKey === reaction.key && !reduceMotion
                    ? { scale: [1, 1.32, 0.94, 1], rotate: [0, -8, 6, 0] }
                    : { scale: 1, rotate: 0 }
                }
                transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
                className={`relative flex h-9 w-9 items-center justify-center rounded-full text-[17px] backdrop-blur-xl transition-colors duration-150 ${
                  isReacted
                    ? 'bg-[#E11D48]/35 ring-1 ring-[#FB7185]/80 shadow-[0_0_16px_rgba(225,29,72,0.38)]'
                    : 'bg-black/42 ring-1 ring-white/12 group-hover:bg-black/62'
                }`}
              >
                {reaction.emoji}
              </motion.span>
              <span className="font-code mt-0.5 text-[10px] sm:text-[11px] font-medium text-[#F5F4F0]/90 drop-shadow">
                {formatCompactCount(count)}
              </span>
            </motion.button>
          );
        })}

        <div className="my-0.5 h-px w-6 bg-white/15" aria-hidden="true" />

        <motion.button
          type="button"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.86 }}
          onClick={() => onOpenSave(quote)}
          aria-label={isSaved ? 'Manage saved collections' : 'Save to collection'}
          className="group flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded-xl px-1 py-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
        >
          <motion.span
            animate={
              isSaved && !reduceMotion ? { scale: [1, 1.2, 1] } : { scale: 1 }
            }
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
            className={`flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full backdrop-blur-xl ring-1 transition-colors duration-150 ${
              isSaved
                ? 'bg-[#E11D48] text-white ring-[#FB7185]/70 shadow-[0_0_18px_rgba(225,29,72,0.45)]'
                : 'bg-black/42 text-[#F5F4F0] ring-white/12 group-hover:bg-black/62'
            }`}
          >
            <Bookmark
              className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]"
              fill={isSaved ? 'currentColor' : 'none'}
            />
          </motion.span>
          <span className="mt-0.5 text-[10px] sm:text-[11px] font-medium text-[#F5F4F0]/90 drop-shadow">
            {isSaved ? 'Saved' : 'Save'}
          </span>
        </motion.button>

        <motion.button
          type="button"
          whileHover={{ scale: 1.08 }}
          whileTap={{ scale: 0.86 }}
          onClick={() => onOpenShare(quote)}
          aria-label="Share or export quote card"
          className="group flex min-h-[44px] min-w-[44px] flex-col items-center justify-center rounded-xl px-1 py-0.5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
        >
          <span className="flex h-9 w-9 sm:h-10 sm:w-10 items-center justify-center rounded-full bg-black/42 text-[#F5F4F0] backdrop-blur-xl ring-1 ring-white/12 transition-colors duration-150 group-hover:bg-black/62">
            <Share2 className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" />
          </span>
          <span className="mt-0.5 text-[10px] sm:text-[11px] font-medium text-[#F5F4F0]/90 drop-shadow">
            Share
          </span>
        </motion.button>
      </motion.div>

      {/* Gentle scroll affordance on very first frame */}
      <AnimatePresence>
        {showScrollHint && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            transition={{ duration: 0.35 }}
            className="pointer-events-none absolute bottom-[4.75rem] left-1/2 z-20 -translate-x-1/2"
            aria-hidden="true"
          >
            <div className="animate-gentle-float flex items-center gap-1 rounded-full bg-black/40 px-2.5 py-1 text-[10px] font-medium tracking-wide text-[#F5F4F0]/85 backdrop-blur-xl ring-1 ring-white/12">
              <span>Next line</span>
              <ChevronDown className="h-3 w-3" />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Bottom verified source bar — clean unboxed typography with separators */}
      <motion.div
        animate={{ opacity: isActive ? 1 : 0.6 }}
        transition={{ duration: 0.3 }}
        className="absolute inset-x-0 bottom-0 z-20 px-4 pb-3 pt-6 sm:px-6 sm:pb-5"
      >
        <div className="flex items-end justify-between gap-3 border-t border-white/15 pt-2.5 sm:pt-3">
          <button
            type="button"
            onClick={() => onOpenSource(quote)}
            className="group flex min-h-[44px] min-w-0 flex-1 flex-col items-start justify-center text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#E11D48]"
          >
            <span className="flex max-w-full flex-nowrap items-center gap-x-1.5 text-xs font-medium text-[#F5F4F0]/92 group-hover:text-white">
              <span className="truncate max-w-[130px] sm:max-w-[220px]">
                {quote.show}
              </span>
              {provenance.shortCode && (
                <>
                  <span aria-hidden="true" className="shrink-0 text-white/40">
                    ·
                  </span>
                  <span className="font-code shrink-0 text-[11px] text-[#F5F4F0]/78">
                    {provenance.shortCode}
                  </span>
                </>
              )}
              {quote.timestamp && (
                <>
                  <span aria-hidden="true" className="shrink-0 text-white/40">
                    ·
                  </span>
                  <span className="font-code shrink-0 text-[11px] text-[#F5F4F0]/78">
                    {quote.timestamp}
                  </span>
                </>
              )}
            </span>
            <span className="mt-1 flex items-center gap-1.5 text-[11px] text-[#F5F4F0]/68 transition-colors group-hover:text-[#F5F4F0]/92">
              {quote.verified && (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
              )}
              <span>Verified source</span>
              <span aria-hidden="true" className="text-white/35">
                ·
              </span>
              <span className="inline-flex items-center gap-1 underline-offset-2 group-hover:underline">
                <Flag className="h-3 w-3 opacity-75" aria-hidden="true" />
                Report error
              </span>
            </span>
          </button>

          <span className="font-editorial shrink-0 text-sm font-semibold tracking-tight text-[#F5F4F0]/72">
            Lines
          </span>
        </div>
      </motion.div>
    </article>
  );
}
