import { useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Check, Copy, Download, Share2, X } from 'lucide-react';
import { EXPORT_FORMATS } from '../data/catalog';
import { resolveQuoteArtwork } from '../utils/artworkResolver';
import type { ExportFormatId, QuoteCard } from '../types';
import {
  formatQuoteClipboardText,
  renderQuoteCardToBlob,
} from '../utils/cardExporter';

interface ShareSheetProps {
  quote: QuoteCard | null;
  onClose: () => void;
  onNotify: (message: string) => void;
}

export function ShareSheet({ quote, onClose, onNotify }: ShareSheetProps) {
  const [selectedFormatId, setSelectedFormatId] = useState<ExportFormatId>('ig-story');
  const [isExporting, setIsExporting] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  if (!quote) return null;

  const format =
    EXPORT_FORMATS.find((f) => f.id === selectedFormatId) || EXPORT_FORMATS[0];
  const artwork = resolveQuoteArtwork(quote);
  const isSquare = format.id === 'square';
  const isSharp = quote.typographyStyle === 'sharp-villain';
  const isSerif =
    quote.typographyStyle === 'editorial-serif' ||
    quote.typographyStyle === 'italic-whisper';

  const previewPositionClass = isSquare
    ? 'justify-center pt-3 pb-4'
    : quote.textPosition === 'upper'
      ? 'justify-start pt-7 sm:pt-8'
      : quote.textPosition === 'lower'
        ? 'justify-end pb-7 sm:pb-8'
        : 'justify-center';

  const handleExportPng = async (preferNativeShare: boolean) => {
    setIsExporting(true);
    try {
      const blob = await renderQuoteCardToBlob(quote, format);
      if (!blob) {
        onNotify('Could not render image in this browser.');
        return;
      }

      const filename = `lines-${quote.id}-${format.id}.png`;
      const file = new File([blob], filename, { type: 'image/png' });

      if (
        preferNativeShare &&
        typeof navigator !== 'undefined' &&
        navigator.canShare &&
        navigator.canShare({ files: [file] })
      ) {
        await navigator.share({
          files: [file],
          title: `${quote.character} — ${quote.show}`,
          text: formatQuoteClipboardText(quote),
        });
        onNotify(`Shared ${format.label} card.`);
        return;
      }

      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = filename;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      onNotify(`Saved ${format.label} (${format.width}×${format.height}) PNG.`);
    } catch {
      onNotify('Export cancelled.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyText = async () => {
    const text = formatQuoteClipboardText(quote);
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      onNotify('Copied quote and verified source.');
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify('Clipboard access unavailable.');
    }
  };

  const canNativeShare =
    typeof navigator !== 'undefined' && typeof navigator.share === 'function';

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.2 }}
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/70 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="share-sheet-title"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 32, scale: 0.98 }}
        transition={{ type: 'spring', damping: 28, stiffness: 340 }}
        className="flex max-h-[92dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-3xl border border-[#E5E3DC] bg-[#F8F7F4] text-[#121216] shadow-2xl sm:rounded-2xl dark:border-[#23232C] dark:bg-[#111116] dark:text-[#F5F4F0]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-black/15 sm:hidden dark:bg-white/15" />

        <div className="flex items-center justify-between gap-4 border-b border-[#E5E3DC] px-5 py-4 dark:border-[#22222B]">
          <div className="min-w-0">
            <h2 id="share-sheet-title" className="text-base font-semibold">
              Share quote card
            </h2>
            <p className="mt-0.5 text-xs text-[#646470] dark:text-[#9A9AA6]">
              Pre-sized PNG with verified source and subtle corner Lines mark.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close share sheet"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#646470] transition-colors hover:bg-black/5 hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:bg-white/10 dark:hover:text-[#F5F4F0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:p-6">
          {/* Format selector tabs with futuristic sliding highlight */}
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {EXPORT_FORMATS.map((item) => {
              const active = item.id === selectedFormatId;
              return (
                <motion.button
                  key={item.id}
                  type="button"
                  whileTap={{ scale: 0.97 }}
                  onClick={() => setSelectedFormatId(item.id)}
                  className={`relative flex min-h-[50px] flex-col items-start justify-center rounded-xl border px-3 py-2 text-left transition-colors duration-150 ${
                    active
                      ? 'border-transparent text-[#121216] dark:text-[#F5F4F0]'
                      : 'border-[#E5E3DC] bg-white text-[#646470] hover:border-[#CFCBC0] hover:text-[#121216] dark:border-[#23232C] dark:bg-[#17171F] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                  }`}
                >
                  {active && (
                    <motion.span
                      layoutId="share-format-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-xl border border-[#E11D48] bg-[#E11D48]/10 shadow-[0_0_16px_rgba(225,29,72,0.18)] dark:bg-[#E11D48]/16"
                    />
                  )}
                  <span className="relative z-10 truncate text-xs font-semibold whitespace-nowrap">
                    {item.label}
                  </span>
                  <span className="font-code relative z-10 mt-0.5 text-[10px] opacity-75">
                    {item.ratioLabel} · {item.width}×{item.height}
                  </span>
                </motion.button>
              );
            })}
          </div>

          {/* Live visual framing preview synced with card aesthetics */}
          <div className="relative mt-5 flex flex-col items-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-4 h-44 w-44 rounded-full opacity-20 blur-3xl dark:opacity-30"
              style={{ background: artwork.accentHex }}
            />

            <motion.div
              layout
              transition={{ type: 'spring', stiffness: 320, damping: 28 }}
              className={`relative overflow-hidden rounded-xl border border-black/15 bg-[#0A0A0E] text-[#F5F4F0] shadow-2xl ring-1 ring-inset ring-white/10 dark:border-white/15 ${
                isSquare ? 'aspect-square w-60 sm:w-72' : 'aspect-[9/16] w-44 sm:w-52'
              }`}
              style={{ background: artwork.fallbackGradient }}
            >
              <img
                src={artwork.src}
                alt={artwork.title}
                referrerPolicy="no-referrer"
                className="absolute inset-0 h-full w-full object-cover"
              />
              <div
                className="absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(7,7,10,0.72) 0%, rgba(7,7,10,0.36) 46%, rgba(7,7,10,0.9) 100%)',
                }}
              />
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background: `radial-gradient(circle at 82% 16%, ${artwork.accentHex}28 0%, transparent 56%)`,
                }}
              />

              <div className="relative z-10 flex h-full flex-col justify-between p-4">
                <div className={`flex flex-1 flex-col ${previewPositionClass}`}>
                  <p
                    className={`${
                      isSerif ? 'font-editorial' : 'font-ui font-semibold'
                    } ${
                      quote.typographyStyle === 'italic-whisper' ? 'italic' : ''
                    } text-xs leading-snug text-[#F5F4F0] drop-shadow`}
                  >
                    <span style={{ color: artwork.accentHex }}>“</span>
                    {quote.text}
                    <span style={{ color: artwork.accentHex }}>”</span>
                  </p>
                  <div className="mt-2.5 flex items-center gap-1.5">
                    <span
                      aria-hidden="true"
                      className="inline-block h-[1.5px] w-3 rounded-full"
                      style={{ backgroundColor: artwork.accentHex }}
                    />
                    <span
                      className={`text-[#F5F4F0]/90 ${
                        isSharp
                          ? 'text-[9px] font-semibold uppercase tracking-[0.06em]'
                          : 'text-[10px] font-medium'
                      }`}
                    >
                      {quote.character}
                    </span>
                  </div>
                </div>

                <div className="flex items-end justify-between border-t border-white/15 pt-2">
                  <div className="min-w-0 pr-2">
                    <div className="truncate text-[9px] font-medium text-[#F5F4F0]/88">
                      {quote.show}
                    </div>
                    <div className="font-code text-[8px] text-[#F5F4F0]/62">
                      {quote.season} · {quote.episode} · {quote.timestamp}
                    </div>
                  </div>
                  <span className="font-editorial shrink-0 text-[10px] font-semibold text-[#F5F4F0]/85">
                    Lines
                  </span>
                </div>
              </div>
            </motion.div>

            <p className="font-code mt-2.5 text-xs text-[#646470] dark:text-[#9A9AA6]">
              {format.label} · {format.width} × {format.height} px · PNG
            </p>
          </div>

          {/* Primary export actions */}
          <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              disabled={isExporting}
              onClick={() => void handleExportPng(false)}
              className="flex min-h-[46px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(225,29,72,0.28)] transition-colors hover:bg-[#BE123C] disabled:opacity-60 whitespace-nowrap"
            >
              <Download className="h-4 w-4" />
              <span>{isExporting ? 'Rendering PNG...' : `Download ${format.platform} PNG`}</span>
            </motion.button>

            {canNativeShare && (
              <motion.button
                type="button"
                whileTap={{ scale: 0.98 }}
                disabled={isExporting}
                onClick={() => void handleExportPng(true)}
                className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2.5 text-sm font-medium text-[#121216] transition-colors hover:bg-black/5 whitespace-nowrap dark:border-[#2C2C38] dark:bg-[#191922] dark:text-[#F5F4F0] dark:hover:bg-white/10"
              >
                <Share2 className="h-4 w-4" />
                <span>Share</span>
              </motion.button>
            )}

            <motion.button
              type="button"
              whileTap={{ scale: 0.98 }}
              onClick={() => void handleCopyText()}
              className="flex min-h-[46px] items-center justify-center gap-2 rounded-xl border border-[#E5E3DC] bg-white px-4 py-2.5 text-sm font-medium text-[#121216] transition-colors hover:bg-black/5 whitespace-nowrap dark:border-[#2C2C38] dark:bg-[#191922] dark:text-[#F5F4F0] dark:hover:bg-white/10"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-500" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
              <span>{copied ? 'Copied' : 'Copy text'}</span>
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
