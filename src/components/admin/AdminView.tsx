import { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Database,
  Lock,
  Plus,
  Sparkles,
} from 'lucide-react';
import { isFirebaseConfigured } from '../../lib/firebase';
import type { QuoteCard, ReactionKey, SourceReport } from '../../types';
import {
  clearSessionAdminPasscode,
  getSessionAdminPasscode,
  setSessionAdminPasscode,
} from '../../utils/uploadMedia';
import { AdminLockScreen } from './AdminLockScreen';
import { AdminPostComposer } from './AdminPostComposer';
import { AdminPostList } from './AdminPostList';

type AdminTab = 'list' | 'compose';

interface AdminViewProps {
  allQuotes: QuoteCard[];
  remoteIdSet: Set<string>;
  reportedIssues: SourceReport[];
  availableShows: string[];
  reduceMotion: boolean;
  audioEnabled: boolean;
  userReactions: Record<string, ReactionKey[]>;
  onToggleAudio: () => void;
  onToggleReaction: (quoteId: string, key: ReactionKey) => void;
  onSavePost: (quote: QuoteCard) => Promise<void>;
  onToggleHidePost: (quote: QuoteCard) => Promise<void>;
  onDeleteOrResetPost: (quote: QuoteCard) => Promise<void>;
  onExitToFeed: (targetQuoteId?: string) => void;
  onOpenSave: (quote: QuoteCard) => void;
  onOpenShare: (quote: QuoteCard) => void;
  onOpenSource: (quote: QuoteCard) => void;
  onNotify: (message: string) => void;
}

export function AdminView({
  allQuotes,
  remoteIdSet,
  reportedIssues,
  availableShows,
  reduceMotion,
  audioEnabled,
  userReactions,
  onToggleAudio,
  onToggleReaction,
  onSavePost,
  onToggleHidePost,
  onDeleteOrResetPost,
  onExitToFeed,
  onOpenSave,
  onOpenShare,
  onOpenSource,
  onNotify,
}: AdminViewProps) {
  const expectedPasscode = import.meta.env.VITE_ADMIN_PASSCODE || '';
  const [isUnlocked, setIsUnlocked] = useState<boolean>(() => {
    if (!expectedPasscode) return false;
    return getSessionAdminPasscode() === expectedPasscode;
  });

  const [activeTab, setActiveTab] = useState<AdminTab>('list');
  const [editingQuote, setEditingQuote] = useState<QuoteCard | null>(null);

  const existingIds = useMemo(
    () => new Set(allQuotes.map((q) => q.id)),
    [allQuotes]
  );

  const stats = useMemo(() => {
    let customCount = 0;
    let hiddenCount = 0;
    let activeCount = 0;
    allQuotes.forEach((q) => {
      if (q.isCustom) customCount += 1;
      if (q.isHidden) hiddenCount += 1;
      else activeCount += 1;
    });
    return {
      activeCount,
      customCount,
      hiddenCount,
      flaggedCount: reportedIssues.length,
    };
  }, [allQuotes, reportedIssues.length]);

  if (!isUnlocked) {
    return (
      <AdminLockScreen
        expectedPasscode={expectedPasscode}
        onUnlock={(code) => {
          setSessionAdminPasscode(code);
          setIsUnlocked(true);
        }}
        onExitToFeed={() => onExitToFeed()}
      />
    );
  }

  const handleLock = () => {
    clearSessionAdminPasscode();
    setIsUnlocked(false);
    onNotify('Admin studio locked.');
  };

  const handleStartCreate = () => {
    setEditingQuote(null);
    setActiveTab('compose');
  };

  const handleEditPost = (quote: QuoteCard) => {
    setEditingQuote(quote);
    setActiveTab('compose');
  };

  const handleSaveAndReturn = async (quote: QuoteCard) => {
    await onSavePost(quote);
    setEditingQuote(null);
    setActiveTab('list');
  };

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 pb-[calc(4rem+env(safe-area-inset-bottom,0px))] sm:px-6 lg:px-8 lg:py-8">
      {/* Studio Header */}
      <div className="flex flex-col justify-between gap-4 border-b border-[#E5E3DC] pb-6 sm:flex-row sm:items-end dark:border-[#1A1A22]">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => onExitToFeed()}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#E5E3DC] bg-white px-2.5 text-xs font-medium text-[#646470] transition-colors hover:text-[#121216] dark:border-[#23232C] dark:bg-[#111116] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Feed</span>
            </button>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-1 text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
              <Database className="h-3 w-3" />
              <span>
                {isFirebaseConfigured()
                  ? 'Firestore + UploadThing'
                  : 'Firebase env missing'}
              </span>
            </span>
          </div>

          <h1 className="font-editorial mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">
            Lines Admin Studio
          </h1>
          <p className="mt-1 text-xs text-[#646470] sm:text-sm dark:text-[#9A9AA6]">
            Create, edit, hide, and manage quote cards, custom background images, and ambient audio.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={handleLock}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3.5 text-xs font-medium text-[#646470] transition-colors hover:text-[#121216] dark:border-[#23232C] dark:bg-[#111116] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]"
          >
            <Lock className="h-3.5 w-3.5" />
            <span>Lock</span>
          </button>

          <motion.button
            type="button"
            whileTap={{ scale: 0.97 }}
            onClick={handleStartCreate}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#E11D48] px-4 text-xs font-semibold text-white shadow-[0_6px_20px_rgba(225,29,72,0.28)] transition-colors hover:bg-[#BE123C]"
          >
            <Plus className="h-4 w-4" />
            <span>New Post</span>
          </motion.button>
        </div>
      </div>

      {/* KPI Summary Strip */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4 dark:border-[#23232C] dark:bg-[#111116]">
          <div className="text-xs text-[#646470] dark:text-[#9A9AA6]">Active posts</div>
          <div className="font-code mt-1 text-2xl font-medium">{stats.activeCount}</div>
        </div>
        <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4 dark:border-[#23232C] dark:bg-[#111116]">
          <div className="text-xs text-[#646470] dark:text-[#9A9AA6]">Custom posts</div>
          <div className="font-code mt-1 text-2xl font-medium text-[#BE123C] dark:text-[#FB7185]">
            {stats.customCount}
          </div>
        </div>
        <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4 dark:border-[#23232C] dark:bg-[#111116]">
          <div className="text-xs text-[#646470] dark:text-[#9A9AA6]">Hidden</div>
          <div className="font-code mt-1 text-2xl font-medium">{stats.hiddenCount}</div>
        </div>
        <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4 dark:border-[#23232C] dark:bg-[#111116]">
          <div className="text-xs text-[#646470] dark:text-[#9A9AA6]">Flagged reports</div>
          <div className="font-code mt-1 flex items-center gap-1.5 text-2xl font-medium">
            <span>{stats.flaggedCount}</span>
            {stats.flaggedCount === 0 && (
              <CheckCircle2 className="h-4 w-4 text-emerald-500" />
            )}
          </div>
        </div>
      </div>

      {/* Mode Switcher Tabs */}
      <div className="mt-6 inline-flex items-center gap-1 rounded-2xl border border-[#E5E3DC] bg-black/[0.03] p-1 dark:border-white/[0.07] dark:bg-white/[0.03]">
        <button
          type="button"
          onClick={() => setActiveTab('list')}
          className={`relative flex min-h-[38px] items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors ${
            activeTab === 'list'
              ? 'text-[#121216] dark:text-[#F5F4F0]'
              : 'text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
          }`}
        >
          {activeTab === 'list' && (
            <motion.span
              layoutId="admin-subtab-pill"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 rounded-xl bg-white shadow-sm ring-1 ring-black/[0.06] dark:bg-[#16161F] dark:ring-white/[0.1]"
            />
          )}
          <span className="relative z-10">All Posts ({allQuotes.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('compose')}
          className={`relative flex min-h-[38px] items-center gap-2 rounded-xl px-4 text-xs font-semibold transition-colors ${
            activeTab === 'compose'
              ? 'text-[#121216] dark:text-[#F5F4F0]'
              : 'text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
          }`}
        >
          {activeTab === 'compose' && (
            <motion.span
              layoutId="admin-subtab-pill"
              transition={{ type: 'spring', stiffness: 420, damping: 32 }}
              className="absolute inset-0 rounded-xl bg-white shadow-sm ring-1 ring-black/[0.06] dark:bg-[#16161F] dark:ring-white/[0.1]"
            />
          )}
          <Sparkles className="relative z-10 h-3.5 w-3.5 text-[#E11D48]" />
          <span className="relative z-10">
            {editingQuote ? 'Edit Post' : 'Create Post'}
          </span>
        </button>
      </div>

      {/* Active Tab Content */}
      <div className="mt-6">
        {activeTab === 'list' ? (
          <AdminPostList
            quotes={allQuotes}
            remoteIdSet={remoteIdSet}
            reportedIssues={reportedIssues}
            reduceMotion={reduceMotion}
            audioEnabled={audioEnabled}
            userReactions={userReactions}
            onToggleAudio={onToggleAudio}
            onToggleReaction={onToggleReaction}
            onEditPost={handleEditPost}
            onToggleHidePost={onToggleHidePost}
            onDeleteOrResetPost={onDeleteOrResetPost}
            onCreateNewClick={handleStartCreate}
            onJumpToFeed={(id) => onExitToFeed(id)}
            onOpenSave={onOpenSave}
            onOpenShare={onOpenShare}
            onOpenSource={onOpenSource}
          />
        ) : (
          <AdminPostComposer
            key={editingQuote?.id || 'new-post'}
            editingQuote={editingQuote}
            existingIds={existingIds}
            availableShows={availableShows}
            reduceMotion={reduceMotion}
            onSavePost={handleSaveAndReturn}
            onCancelEdit={() => {
              setEditingQuote(null);
              setActiveTab('list');
            }}
            onNotify={onNotify}
          />
        )}
      </div>
    </div>
  );
}
