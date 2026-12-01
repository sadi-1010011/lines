import { useEffect, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Flag, X } from 'lucide-react';
import type { QuoteCard, SourceReport } from '../types';
import { formatQuoteProvenance } from '../utils/quoteMeta';

interface SourceReportSheetProps {
  quote: QuoteCard | null;
  existingReports: SourceReport[];
  onClose: () => void;
  onSubmitReport: (quoteId: string, reason: string, note: string) => void;
}

const REPORT_REASONS = [
  'Wrong episode or timestamp',
  'Misattributed character',
  'Wording or translation nuance',
  'Missing scene context',
];

export function SourceReportSheet({
  quote,
  existingReports,
  onClose,
  onSubmitReport,
}: SourceReportSheetProps) {
  const [selectedReason, setSelectedReason] = useState(REPORT_REASONS[0]);
  const [note, setNote] = useState('');
  const [justSubmitted, setJustSubmitted] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);

  if (!quote) return null;

  const priorReport = existingReports.find((r) => r.quoteId === quote.id);
  const provenance = formatQuoteProvenance(quote);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmitReport(quote.id, selectedReason, note.trim());
    setNote('');
    setJustSubmitted(true);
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
      aria-labelledby="source-sheet-title"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, y: 40, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 32, scale: 0.98 }}
        transition={{ type: 'spring', damping: 28, stiffness: 340 }}
        className="flex max-h-[92dvh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl border border-[#E5E3DC] bg-[#F8F7F4] text-[#121216] shadow-2xl sm:rounded-2xl dark:border-[#23232C] dark:bg-[#111116] dark:text-[#F5F4F0]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-black/15 sm:hidden dark:bg-white/15" />

        <div className="flex items-start justify-between gap-4 border-b border-[#E5E3DC] px-5 py-4 dark:border-[#22222B]">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{provenance.isFilm ? 'Scene provenance' : 'Episode provenance'}</span>
            </div>
            <h2 id="source-sheet-title" className="mt-0.5 text-base font-semibold">
              Verified source
            </h2>
            <p className="mt-0.5 text-xs text-[#646470] dark:text-[#9A9AA6]">
              {provenance.isFilm
                ? 'Every line is checked against the released film. Spot an error? Flag it in one tap.'
                : 'Every line is checked against the aired episode. Spot an error? Flag it in one tap.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close source inspector"
            className="flex min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-xl text-[#646470] transition-colors hover:bg-black/5 hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:bg-white/10 dark:hover:text-[#F5F4F0]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] sm:pb-5">
          {/* Source provenance summary card */}
          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 rounded-2xl border border-[#E5E3DC] bg-white p-4 text-sm dark:border-[#22222B] dark:bg-[#16161E]">
            <div>
              <dt className="text-xs text-[#646470] dark:text-[#9A9AA6]">
                {provenance.isFilm ? 'Title' : 'Show'}
              </dt>
              <dd className="mt-0.5 font-medium">{quote.show}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#646470] dark:text-[#9A9AA6]">Character</dt>
              <dd className="mt-0.5 font-medium">{quote.character}</dd>
            </div>
            <div>
              <dt className="text-xs text-[#646470] dark:text-[#9A9AA6]">
                {provenance.isFilm ? 'Release & Scene' : 'Episode'}
              </dt>
              <dd className="font-code mt-0.5 text-xs">
                {provenance.shortCode}
                {quote.episodeTitle ? ` (${quote.episodeTitle})` : ''}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-[#646470] dark:text-[#9A9AA6]">Timestamp</dt>
              <dd className="font-code mt-0.5 text-xs">{quote.timestamp}</dd>
            </div>
            <div className="col-span-2 flex items-center gap-1.5 border-t border-[#E5E3DC] pt-2.5 text-xs text-emerald-700 dark:border-[#22222B] dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>Verified against official English subtitles &amp; episode timecode</span>
            </div>
          </dl>

          {justSubmitted || priorReport ? (
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm"
            >
              <div className="flex items-center gap-2 font-medium text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4" />
                <span>Source note logged</span>
              </div>
              <p className="mt-1 text-xs text-[#646470] dark:text-[#9A9AA6]">
                Reason: {(priorReport && priorReport.reason) || selectedReason}. Thank you for helping keep Lines accurate.
              </p>
              <button
                type="button"
                onClick={onClose}
                className="mt-3 min-h-[40px] rounded-lg bg-[#121216] px-4 py-2 text-xs font-medium text-white dark:bg-[#F5F4F0] dark:text-[#121216]"
              >
                Back to feed
              </button>
            </motion.div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold">
                <Flag className="h-3.5 w-3.5 text-[#E11D48]" />
                <span>Report an inaccuracy</span>
              </div>

              <div className="space-y-1.5">
                {REPORT_REASONS.map((reason) => {
                  const active = selectedReason === reason;
                  return (
                    <motion.button
                      key={reason}
                      type="button"
                      whileTap={{ scale: 0.985 }}
                      onClick={() => setSelectedReason(reason)}
                      className={`relative flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3.5 py-2 text-left text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#121216] dark:text-[#F5F4F0]'
                          : 'border-[#E5E3DC] bg-white text-[#646470] hover:text-[#121216] dark:border-[#23232C] dark:bg-[#17171F] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                      }`}
                    >
                      <span>{reason}</span>
                      <span className="relative flex h-4 w-4 items-center justify-center rounded-full border border-[#CFCBC0] dark:border-[#3A3A48]">
                        {active && (
                          <motion.span
                            layoutId="report-reason-dot"
                            transition={{ type: 'spring', stiffness: 460, damping: 30 }}
                            className="h-2.5 w-2.5 rounded-full bg-[#E11D48] shadow-[0_0_8px_rgba(225,29,72,0.65)]"
                          />
                        )}
                      </span>
                    </motion.button>
                  );
                })}
              </div>

              <div>
                <label
                  htmlFor="source-note"
                  className="block text-xs text-[#646470] dark:text-[#9A9AA6]"
                >
                  Correction detail (optional)
                </label>
                <input
                  id="source-note"
                  type="text"
                  maxLength={140}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="e.g. Happens at 14:18 in the subbed release"
                  className="mt-1.5 w-full rounded-xl border border-[#E5E3DC] bg-white px-3.5 py-2.5 text-[16px] sm:text-sm text-[#121216] placeholder:text-[#8E8E98] focus:border-[#E11D48] focus:outline-none dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
                />
              </div>

              <motion.button
                type="submit"
                whileTap={{ scale: 0.98 }}
                className="min-h-[44px] w-full rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#BE123C]"
              >
                Submit correction
              </motion.button>
            </form>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
