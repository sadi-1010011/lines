import { useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import { ArrowLeft, Eye, EyeOff, Lock, Sparkles } from 'lucide-react';

interface AdminLockScreenProps {
  expectedPasscode: string;
  onUnlock: (passcode: string) => void;
  onExitToFeed: () => void;
}

export function AdminLockScreen({
  expectedPasscode,
  onUnlock,
  onExitToFeed,
}: AdminLockScreenProps) {
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [shakeKey, setShakeKey] = useState(0);

  const isConfigured = Boolean(expectedPasscode.trim());

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!isConfigured) {
      setError('VITE_ADMIN_PASSCODE is not set in .env.local.');
      setShakeKey((k) => k + 1);
      return;
    }

    if (passcode.trim() === expectedPasscode.trim()) {
      setError(null);
      onUnlock(passcode.trim());
    } else {
      setError('Incorrect studio passcode.');
      setShakeKey((k) => k + 1);
    }
  };

  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-[#F8F7F4] px-4 py-10 text-[#121216] dark:bg-[#070709] dark:text-[#F5F4F0]">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute h-80 w-80 rounded-full bg-[#E11D48]/14 blur-3xl dark:bg-[#E11D48]/22"
      />

      <motion.div
        key={shakeKey}
        initial={{ opacity: 0, y: 14, scale: 0.98 }}
        animate={{
          opacity: 1,
          y: 0,
          scale: 1,
          x: error ? [0, -8, 8, -5, 5, 0] : 0,
        }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="relative w-full max-w-md rounded-3xl border border-[#E5E3DC] bg-white p-6 shadow-2xl sm:p-8 dark:border-[#23232C] dark:bg-[#111116]"
      >
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#E11D48]/10 px-3 py-1 text-xs font-semibold text-[#BE123C] dark:text-[#FB7185]">
            <Sparkles className="h-3.5 w-3.5" />
            <span>Lines Studio</span>
          </span>
          <button
            type="button"
            onClick={onExitToFeed}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#646470] transition-colors hover:bg-black/5 hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:bg-white/10 dark:hover:text-[#F5F4F0]"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Feed</span>
          </button>
        </div>

        <div className="mt-6 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E11D48]/12 text-[#E11D48] ring-1 ring-[#E11D48]/25">
          <Lock className="h-5 w-5" />
        </div>

        <h1 className="font-editorial mt-4 text-2xl font-semibold tracking-tight sm:text-3xl">
          Admin Access
        </h1>
        <p className="mt-1.5 text-xs leading-relaxed text-[#646470] sm:text-sm dark:text-[#9A9AA6]">
          Enter your studio passcode to create, edit, and manage quote cards, custom artwork, and ambient music.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label
              htmlFor="admin-passcode-input"
              className="block text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
            >
              Studio Passcode
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-passcode-input"
                type={showPasscode ? 'text' : 'password'}
                autoFocus
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  if (error) setError(null);
                }}
                placeholder="Enter passcode"
                className="w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] py-2.5 pr-11 pl-3.5 text-[16px] text-[#121216] placeholder:text-[#8E8E98] focus:border-[#E11D48] focus:outline-none sm:text-sm dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label={showPasscode ? 'Hide passcode' : 'Show passcode'}
                className="absolute inset-y-0 right-1 flex w-10 items-center justify-center rounded-lg text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]"
              >
                {showPasscode ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {error && (
              <p className="mt-2 text-xs font-medium text-[#E11D48] dark:text-[#FB7185]">
                {error}
              </p>
            )}
          </div>

          <motion.button
            type="submit"
            whileTap={{ scale: 0.98 }}
            className="min-h-[44px] w-full rounded-xl bg-[#E11D48] px-4 py-2.5 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(225,29,72,0.28)] transition-colors hover:bg-[#BE123C]"
          >
            Unlock Studio
          </motion.button>
        </form>
      </motion.div>
    </div>
  );
}
