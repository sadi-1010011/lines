import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  ImagePlus,
  Loader2,
  Music,
  Play,
  Sliders,
  Square,
  Trash2,
  Upload,
} from 'lucide-react';
import { ARTWORKS, AUDIO_MOODS, FEATURED_SHOWS, MOODS } from '../../data/catalog';
import type {
  AudioCustomization,
  AudioMood,
  QuoteCard,
  QuoteCategory,
  SpecificMood,
  TextPosition,
  TypographyStyle,
} from '../../types';
import { resolveQuoteArtwork } from '../../utils/artworkResolver';
import { ambientAudio } from '../../utils/audioEngine';
import { generateQuoteId } from '../../utils/firebasePosts';
import { MOOD_ACCENTS } from '../../utils/moodStyles';
import {
  isFilmCategory,
  normalizeQuoteCategory,
  QUOTE_CATEGORIES,
} from '../../utils/quoteMeta';
import { deleteUploadedMedia, uploadMediaFile } from '../../utils/uploadMedia';
import { QuoteCardFrame } from '../QuoteCardFrame';

interface AdminPostComposerProps {
  editingQuote: QuoteCard | null;
  existingIds: Set<string>;
  availableShows: string[];
  reduceMotion: boolean;
  onSavePost: (quote: QuoteCard) => Promise<void>;
  onCancelEdit: () => void;
  onNotify: (message: string) => void;
}

const SELECTABLE_MOODS = MOODS.filter(
  (m): m is { key: SpecificMood; label: string; shortLabel: string; tagline: string } =>
    m.key !== 'for-you'
);

const TYPOGRAPHY_OPTIONS: {
  id: TypographyStyle;
  label: string;
  sampleClass: string;
}[] = [
  { id: 'editorial-serif', label: 'Editorial Serif', sampleClass: 'font-editorial font-normal' },
  { id: 'bold-sans', label: 'Bold Sans', sampleClass: 'font-ui font-semibold' },
  { id: 'italic-whisper', label: 'Italic Whisper', sampleClass: 'font-editorial italic' },
  { id: 'sharp-villain', label: 'Sharp Villain', sampleClass: 'font-ui font-bold tracking-tight' },
];

const TEXT_POSITIONS: { id: TextPosition; label: string }[] = [
  { id: 'upper', label: 'Upper' },
  { id: 'center', label: 'Center' },
  { id: 'lower', label: 'Lower' },
];

export function AdminPostComposer({
  editingQuote,
  existingIds,
  availableShows,
  reduceMotion,
  onSavePost,
  onCancelEdit,
  onNotify,
}: AdminPostComposerProps) {
  const [text, setText] = useState(editingQuote?.text || '');
  const [character, setCharacter] = useState(editingQuote?.character || '');
  const [show, setShow] = useState(editingQuote?.show || '');
  const [category, setCategory] = useState<QuoteCategory>(
    normalizeQuoteCategory(editingQuote?.category)
  );
  const [releaseYear, setReleaseYear] = useState(
    editingQuote?.releaseYear || ''
  );
  const [season, setSeason] = useState(editingQuote?.season || 'S01');
  const [episode, setEpisode] = useState(editingQuote?.episode || 'E01');
  const [episodeTitle, setEpisodeTitle] = useState(editingQuote?.episodeTitle || '');
  const [timestamp, setTimestamp] = useState(editingQuote?.timestamp || '00:00');
  const [verified, setVerified] = useState(editingQuote?.verified ?? true);
  const [dropNote, setDropNote] = useState(editingQuote?.dropNote || '');
  const [moods, setMoods] = useState<SpecificMood[]>(
    editingQuote?.moods?.length ? editingQuote.moods : ['motivated']
  );
  const [artworkId, setArtworkId] = useState(editingQuote?.artworkId || 'rainy_tokyo');
  const [customArtworkUrl, setCustomArtworkUrl] = useState(
    editingQuote?.customArtworkUrl || ''
  );
  const [customArtworkTitle, setCustomArtworkTitle] = useState(
    editingQuote?.customArtworkTitle || ''
  );
  const [customAccentHex, setCustomAccentHex] = useState(
    editingQuote?.customAccentHex || ''
  );
  const [typographyStyle, setTypographyStyle] = useState<TypographyStyle>(
    editingQuote?.typographyStyle || 'editorial-serif'
  );
  const [textPosition, setTextPosition] = useState<TextPosition>(
    editingQuote?.textPosition || 'upper'
  );
  const [audioMood, setAudioMood] = useState<AudioMood>(
    editingQuote?.audioMood || 'rain-rhodes'
  );
  const [customAudioUrl, setCustomAudioUrl] = useState(
    editingQuote?.customAudioUrl || ''
  );
  const [customAudioTitle, setCustomAudioTitle] = useState(
    editingQuote?.customAudioTitle || ''
  );
  const [audioCustomization, setAudioCustomization] = useState<AudioCustomization>({
    volume: editingQuote?.audioCustomization?.volume ?? 0.85,
    rainLevel: editingQuote?.audioCustomization?.rainLevel ?? 0.024,
    filterHz: editingQuote?.audioCustomization?.filterHz ?? 840,
    stepSeconds: editingQuote?.audioCustomization?.stepSeconds ?? 3.6,
  });

  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [isDeletingImage, setIsDeletingImage] = useState(false);
  const [isUploadingAudio, setIsUploadingAudio] = useState(false);
  const [isDeletingAudio, setIsDeletingAudio] = useState(false);
  const [isAuditioning, setIsAuditioning] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const imageInputRef = useRef<HTMLInputElement | null>(null);
  const audioInputRef = useRef<HTMLInputElement | null>(null);

  // Stop audition audio if user leaves composer
  useEffect(() => {
    return () => {
      if (isAuditioning) {
        ambientAudio.stop();
      }
    };
  }, [isAuditioning]);

  const showSuggestions = useMemo(() => {
    const merged = new Set([...FEATURED_SHOWS, ...availableShows]);
    return Array.from(merged).sort((a, b) => a.localeCompare(b));
  }, [availableShows]);

  const isFilm = isFilmCategory(category);

  const previewQuote: QuoteCard = useMemo(
    () => ({
      id: editingQuote?.id || 'preview-draft',
      text: text.trim() || 'Write your unforgettable line here to preview it live.',
      character: character.trim() || 'Character Name',
      show: show.trim() || (isFilm ? 'Film Title' : 'Show Title'),
      category,
      releaseYear: isFilm ? releaseYear.trim() || '2024' : undefined,
      season: isFilm ? '' : season.trim() || 'S01',
      episode: isFilm ? '' : episode.trim() || 'E01',
      episodeTitle:
        episodeTitle.trim() || (isFilm ? 'Scene Title' : 'Episode Title'),
      timestamp: timestamp.trim() || '00:00',
      verified,
      moods: moods.length ? moods : ['motivated'],
      artworkId,
      typographyStyle,
      textPosition,
      audioMood,
      dropNote:
        dropNote.trim() || `${character.trim() || 'Someone'} left this line for you.`,
      baseReactions: editingQuote?.baseReactions || { fire: 0, cry: 0, skull: 0 },
      customArtworkUrl: customArtworkUrl || undefined,
      customArtworkTitle: customArtworkTitle || undefined,
      customAccentHex: customAccentHex || undefined,
      customAudioUrl: customAudioUrl || undefined,
      customAudioTitle: customAudioTitle || undefined,
      audioCustomization,
    }),
    [
      editingQuote,
      text,
      character,
      show,
      category,
      releaseYear,
      season,
      episode,
      episodeTitle,
      timestamp,
      isFilm,
      verified,
      moods,
      artworkId,
      typographyStyle,
      textPosition,
      audioMood,
      dropNote,
      customArtworkUrl,
      customArtworkTitle,
      customAccentHex,
      customAudioUrl,
      customAudioTitle,
      audioCustomization,
    ]
  );

  const previewArtwork = resolveQuoteArtwork(previewQuote);

  const toggleMood = (key: SpecificMood) => {
    setMoods((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((m) => m !== key) : prev;
      }
      return [...prev, key];
    });
  };

  const handleImageUpload = async (file: File | undefined) => {
    if (!file) return;
    const previousUrl = customArtworkUrl;
    setIsUploadingImage(true);
    setErrorMsg(null);
    try {
      const uploaded = await uploadMediaFile(file, 'artwork');
      setCustomArtworkUrl(uploaded.url);
      setCustomArtworkTitle(uploaded.name);
      if (previousUrl && previousUrl !== uploaded.url) {
        void deleteUploadedMedia(previousUrl).catch(() => {});
      }
      onNotify('Custom artwork uploaded via UploadThing.');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Artwork upload failed.';
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setIsUploadingImage(false);
    }
  };

  const handleRemoveImage = async () => {
    if (!customArtworkUrl || isDeletingImage) return;
    const targetUrl = customArtworkUrl;
    setIsDeletingImage(true);
    try {
      await deleteUploadedMedia(targetUrl);
      setCustomArtworkUrl('');
      setCustomArtworkTitle('');
      onNotify('Uploaded artwork deleted from UploadThing.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not delete uploaded image.';
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setIsDeletingImage(false);
    }
  };

  const handleAudioUpload = async (file: File | undefined) => {
    if (!file) return;
    const previousUrl = customAudioUrl;
    setIsUploadingAudio(true);
    setErrorMsg(null);
    try {
      const uploaded = await uploadMediaFile(file, 'audio');
      setCustomAudioUrl(uploaded.url);
      setCustomAudioTitle(uploaded.name);
      if (previousUrl && previousUrl !== uploaded.url) {
        void deleteUploadedMedia(previousUrl).catch(() => {});
      }
      onNotify('Custom audio track uploaded via UploadThing.');
      if (isAuditioning) {
        void ambientAudio.play(audioMood, {
          customUrl: uploaded.url,
          customization: audioCustomization,
        });
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Audio upload failed.';
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setIsUploadingAudio(false);
    }
  };

  const handleRemoveAudio = async () => {
    if (!customAudioUrl || isDeletingAudio) return;
    const targetUrl = customAudioUrl;
    setIsDeletingAudio(true);
    try {
      await deleteUploadedMedia(targetUrl);
      setCustomAudioUrl('');
      setCustomAudioTitle('');
      onNotify('Uploaded audio deleted from UploadThing.');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Could not delete uploaded audio.';
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setIsDeletingAudio(false);
    }
  };

  const handleToggleAudition = async () => {
    if (isAuditioning) {
      ambientAudio.stop();
      setIsAuditioning(false);
    } else {
      const ok = await ambientAudio.play(audioMood, {
        customUrl: customAudioUrl || undefined,
        customization: audioCustomization,
      });
      if (ok) setIsAuditioning(true);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim() || !character.trim() || !show.trim()) {
      setErrorMsg('Quote text, character, and show are required.');
      return;
    }
    if (moods.length === 0) {
      setErrorMsg('Select at least one mood.');
      return;
    }

    setErrorMsg(null);
    setIsSaving(true);
    try {
      const quoteId =
        editingQuote?.id || generateQuoteId(show, character, existingIds);

      const newQuote: QuoteCard = {
        id: quoteId,
        text: text.trim(),
        character: character.trim(),
        show: show.trim(),
        category,
        releaseYear: isFilm ? releaseYear.trim() || undefined : undefined,
        season: isFilm ? '' : season.trim() || 'S01',
        episode: isFilm ? '' : episode.trim() || 'E01',
        episodeTitle: episodeTitle.trim() || show.trim(),
        timestamp: timestamp.trim() || '00:00',
        verified,
        moods,
        artworkId,
        typographyStyle,
        textPosition,
        audioMood,
        dropNote:
          dropNote.trim() || `${character.trim()} left this line for you.`,
        baseReactions: editingQuote?.baseReactions || {
          fire: 0,
          cry: 0,
          skull: 0,
        },
        customArtworkUrl: customArtworkUrl.trim() || undefined,
        customArtworkTitle: customArtworkTitle.trim() || undefined,
        customAccentHex: customAccentHex.trim() || undefined,
        customAudioUrl: customAudioUrl.trim() || undefined,
        customAudioTitle: customAudioTitle.trim() || undefined,
        audioCustomization,
        isCustom: editingQuote ? editingQuote.isCustom : true,
        isHidden: editingQuote?.isHidden ?? false,
        createdAt: editingQuote?.createdAt || new Date().toISOString(),
      };

      await onSavePost(newQuote);
      if (isAuditioning) {
        ambientAudio.stop();
        setIsAuditioning(false);
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'Failed to save post to Firestore.';
      setErrorMsg(msg);
      onNotify(msg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid grid-cols-1 gap-7 lg:grid-cols-12 lg:items-start"
    >
      {/* Left Column: Composer Form */}
      <div className="space-y-6 lg:col-span-7">
        {/* Section 1: Quote & Provenance */}
        <section className="rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6 dark:border-[#23232C] dark:bg-[#111116]">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-editorial text-lg font-semibold">
              {editingQuote ? 'Edit Quote & Source' : 'Quote & Source'}
            </h2>
            <button
              type="button"
              onClick={() => setVerified((v) => !v)}
              className={`inline-flex min-h-[34px] items-center gap-1.5 rounded-full border px-3 text-xs font-medium transition-colors ${
                verified
                  ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400'
                  : 'border-[#E5E3DC] bg-[#F8F7F4] text-[#646470] dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#9A9AA6]'
              }`}
            >
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>{verified ? 'Verified source' : 'Unverified'}</span>
            </button>
          </div>

          <div className="mt-4 space-y-4">
            <div>
              <div className="flex items-center justify-between">
                <label
                  htmlFor="quote-text"
                  className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
                >
                  Quote line *
                </label>
                <span className="font-code text-[11px] text-[#8E8E98]">
                  {text.length}/320 {text.length > 92 ? '· compact scale' : ''}
                </span>
              </div>
              <textarea
                id="quote-text"
                rows={3}
                maxLength={320}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Throughout Heaven and Earth, I alone am the honored one."
                className="mt-1.5 w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3.5 py-2.5 text-[16px] text-[#121216] placeholder:text-[#8E8E98] focus:border-[#E11D48] focus:outline-none sm:text-sm dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="quote-character"
                  className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
                >
                  Character *
                </label>
                <input
                  id="quote-character"
                  type="text"
                  maxLength={80}
                  value={character}
                  onChange={(e) => setCharacter(e.target.value)}
                  placeholder="Satoru Gojo"
                  className="mt-1.5 w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3.5 py-2.5 text-[16px] text-[#121216] placeholder:text-[#8E8E98] focus:border-[#E11D48] focus:outline-none sm:text-sm dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
                />
              </div>

              <div>
                <label
                  htmlFor="quote-show"
                  className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
                >
                  Show or Film *
                </label>
                <input
                  id="quote-show"
                  type="text"
                  list="lines-show-suggestions"
                  maxLength={90}
                  value={show}
                  onChange={(e) => setShow(e.target.value)}
                  placeholder="Jujutsu Kaisen"
                  className="mt-1.5 w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3.5 py-2.5 text-[16px] text-[#121216] placeholder:text-[#8E8E98] focus:border-[#E11D48] focus:outline-none sm:text-sm dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
                />
                <datalist id="lines-show-suggestions">
                  {showSuggestions.map((s) => (
                    <option key={s} value={s} />
                  ))}
                </datalist>
              </div>
            </div>

            <div>
              <span className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]">
                Format / Category
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {QUOTE_CATEGORIES.map((cat) => {
                  const active = category === cat.key;
                  return (
                    <button
                      key={cat.key}
                      type="button"
                      onClick={() => setCategory(cat.key)}
                      className={`inline-flex min-h-[36px] items-center rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#121216] dark:text-[#F5F4F0]'
                          : 'border-[#E5E3DC] bg-[#F8F7F4] text-[#646470] hover:text-[#121216] dark:border-[#252530] dark:bg-[#17171F] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                      }`}
                    >
                      {cat.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {isFilm ? (
                <div>
                  <label
                    htmlFor="quote-release-year"
                    className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
                  >
                    Release Year
                  </label>
                  <input
                    id="quote-release-year"
                    type="text"
                    maxLength={12}
                    value={releaseYear}
                    onChange={(e) => setReleaseYear(e.target.value)}
                    placeholder="2018"
                    className="font-code mt-1.5 w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3 py-2 text-[16px] text-[#121216] focus:border-[#E11D48] focus:outline-none sm:text-xs dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
                  />
                </div>
              ) : (
                <>
                  <div>
                    <label
                      htmlFor="quote-season"
                      className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
                    >
                      Season
                    </label>
                    <input
                      id="quote-season"
                      type="text"
                      maxLength={24}
                      value={season}
                      onChange={(e) => setSeason(e.target.value)}
                      placeholder="S02"
                      className="font-code mt-1.5 w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3 py-2 text-[16px] text-[#121216] focus:border-[#E11D48] focus:outline-none sm:text-xs dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="quote-episode"
                      className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
                    >
                      Episode
                    </label>
                    <input
                      id="quote-episode"
                      type="text"
                      maxLength={24}
                      value={episode}
                      onChange={(e) => setEpisode(e.target.value)}
                      placeholder="E04"
                      className="font-code mt-1.5 w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3 py-2 text-[16px] text-[#121216] focus:border-[#E11D48] focus:outline-none sm:text-xs dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
                    />
                  </div>
                </>
              )}
              <div className={isFilm ? 'col-span-1' : 'col-span-2 sm:col-span-1'}>
                <label
                  htmlFor="quote-timestamp"
                  className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
                >
                  Timestamp
                </label>
                <input
                  id="quote-timestamp"
                  type="text"
                  maxLength={20}
                  value={timestamp}
                  onChange={(e) => setTimestamp(e.target.value)}
                  placeholder={isFilm ? '1:24:11' : '16:48'}
                  className="font-code mt-1.5 w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3 py-2 text-[16px] text-[#121216] focus:border-[#E11D48] focus:outline-none sm:text-xs dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
                />
              </div>
              <div className={isFilm ? 'col-span-2' : 'col-span-2 sm:col-span-1'}>
                <label
                  htmlFor="quote-ep-title"
                  className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
                >
                  {isFilm ? 'Scene / Chapter' : 'Episode Title'}
                </label>
                <input
                  id="quote-ep-title"
                  type="text"
                  maxLength={100}
                  value={episodeTitle}
                  onChange={(e) => setEpisodeTitle(e.target.value)}
                  placeholder={isFilm ? 'Leap of Faith' : 'Hidden Inventory'}
                  className="mt-1.5 w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3 py-2 text-[16px] text-[#121216] focus:border-[#E11D48] focus:outline-none sm:text-xs dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="quote-drop-note"
                className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
              >
                Daily Drop voice note (optional)
              </label>
              <input
                id="quote-drop-note"
                type="text"
                maxLength={160}
                value={dropNote}
                onChange={(e) => setDropNote(e.target.value)}
                placeholder="Satoru Gojo left this on your lock screen."
                className="mt-1.5 w-full rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] px-3.5 py-2.5 text-[16px] text-[#121216] placeholder:text-[#8E8E98] focus:border-[#E11D48] focus:outline-none sm:text-sm dark:border-[#2C2C38] dark:bg-[#17171F] dark:text-[#F5F4F0]"
              />
            </div>
          </div>
        </section>

        {/* Section 2: Moods, Typography & Position */}
        <section className="rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6 dark:border-[#23232C] dark:bg-[#111116]">
          <h2 className="font-editorial text-lg font-semibold">
            Mood &amp; Typography
          </h2>

          <div className="mt-4 space-y-5">
            <div>
              <span className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]">
                Mood feeds (select 1 or more)
              </span>
              <div className="mt-2 flex flex-wrap gap-2">
                {SELECTABLE_MOODS.map((m) => {
                  const active = moods.includes(m.key);
                  const accent = MOOD_ACCENTS[m.key];
                  return (
                    <button
                      key={m.key}
                      type="button"
                      onClick={() => toggleMood(m.key)}
                      className={`inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#121216] dark:text-[#F5F4F0]'
                          : 'border-[#E5E3DC] bg-[#F8F7F4] text-[#646470] dark:border-[#252530] dark:bg-[#17171F] dark:text-[#9A9AA6]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className={`h-2 w-2 rounded-full ${accent.dotClass}`}
                      />
                      <span>{m.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
              {TYPOGRAPHY_OPTIONS.map((opt) => {
                const active = typographyStyle === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setTypographyStyle(opt.id)}
                    className={`rounded-xl border p-3 text-left transition-colors ${
                      active
                        ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#121216] dark:text-[#F5F4F0]'
                        : 'border-[#E5E3DC] bg-[#F8F7F4] text-[#646470] hover:text-[#121216] dark:border-[#252530] dark:bg-[#17171F] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                    }`}
                  >
                    <div className={`text-base ${opt.sampleClass}`}>Aa</div>
                    <div className="mt-1 text-[11px] font-medium">{opt.label}</div>
                  </button>
                );
              })}
            </div>

            <div>
              <span className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]">
                Text placement
              </span>
              <div className="mt-2 grid grid-cols-3 gap-2 rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] p-1 dark:border-[#252530] dark:bg-[#17171F]">
                {TEXT_POSITIONS.map((pos) => {
                  const active = textPosition === pos.id;
                  return (
                    <button
                      key={pos.id}
                      type="button"
                      onClick={() => setTextPosition(pos.id)}
                      className={`relative min-h-[36px] rounded-lg text-xs font-medium transition-colors ${
                        active
                          ? 'text-white'
                          : 'text-[#646470] hover:text-[#121216] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]'
                      }`}
                    >
                      {active && (
                        <motion.span
                          layoutId="composer-pos-pill"
                          transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                          className="absolute inset-0 rounded-lg bg-[#E11D48]"
                        />
                      )}
                      <span className="relative z-10">{pos.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        {/* Section 3: Artwork (Presets + UploadThing Image Upload) */}
        <section className="rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6 dark:border-[#23232C] dark:bg-[#111116]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-semibold">
                Background Artwork
              </h2>
              <p className="text-xs text-[#646470] dark:text-[#9A9AA6]">
                Choose a scrim preset or upload your own image via UploadThing.
              </p>
              <p className="font-code mt-1 text-[11px] text-[#8E8E98] dark:text-[#6E6E7C]">
                JPG, PNG, WebP, or AVIF · max 6 MB (4.5 MB on Vercel)
              </p>
            </div>
            <input
              ref={imageInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) => {
                void handleImageUpload(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              disabled={isUploadingImage}
              onClick={() => imageInputRef.current?.click()}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#121216] px-3.5 text-xs font-semibold text-[#F5F4F0] transition-colors hover:bg-[#2A2A34] disabled:opacity-50 dark:bg-[#F5F4F0] dark:text-[#0B0B0F] dark:hover:bg-white"
            >
              {isUploadingImage ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ImagePlus className="h-3.5 w-3.5" />
              )}
              <span>{isUploadingImage ? 'Uploading...' : 'Upload image'}</span>
            </button>
          </div>

          {customArtworkUrl && (
            <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#E11D48]/35 bg-[#E11D48]/8 p-3">
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={customArtworkUrl}
                  alt={customArtworkTitle || 'Uploaded artwork'}
                  className="h-12 w-9 shrink-0 rounded-lg object-cover ring-1 ring-black/15"
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">
                    {customArtworkTitle || 'Custom uploaded artwork'}
                  </div>
                  <div className="truncate text-[11px] text-[#646470] dark:text-[#9A9AA6]">
                    Hosted on UploadThing · using {ARTWORKS[artworkId]?.title} scrim
                  </div>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeletingImage}
                onClick={() => void handleRemoveImage()}
                aria-label="Remove uploaded image"
                className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#646470] hover:bg-black/5 hover:text-[#E11D48] disabled:opacity-50 dark:text-[#9A9AA6]"
              >
                {isDeletingImage ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
              </button>
            </div>
          )}

          <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
            {Object.values(ARTWORKS).map((art) => {
              const active = artworkId === art.id;
              return (
                <button
                  key={art.id}
                  type="button"
                  onClick={() => setArtworkId(art.id)}
                  className={`group flex items-center gap-2.5 rounded-xl border p-2 text-left transition-colors ${
                    active
                      ? 'border-[#E11D48] bg-[#E11D48]/10'
                      : 'border-[#E5E3DC] bg-[#F8F7F4] hover:border-[#CFCBC0] dark:border-[#252530] dark:bg-[#17171F]'
                  }`}
                >
                  <div
                    className="h-10 w-8 shrink-0 overflow-hidden rounded-lg"
                    style={{ background: art.fallbackGradient }}
                  >
                    <img
                      src={art.src}
                      alt={art.title}
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-xs font-medium">{art.title}</div>
                    <div className="mt-0.5 flex items-center gap-1 text-[10px] text-[#646470] dark:text-[#9A9AA6]">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: art.accentHex }}
                      />
                      <span className="font-code">{art.accentHex}</span>
                    </div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-[#E5E3DC] pt-4 dark:border-[#23232C]">
            <label
              htmlFor="custom-accent-color"
              className="text-xs font-medium text-[#646470] dark:text-[#9A9AA6]"
            >
              Custom accent halo (optional)
            </label>
            <input
              id="custom-accent-color"
              type="color"
              value={customAccentHex || previewArtwork.accentHex}
              onChange={(e) => setCustomAccentHex(e.target.value)}
              className="h-8 w-10 cursor-pointer rounded-lg border border-[#E5E3DC] bg-transparent p-0.5 dark:border-[#2C2C38]"
            />
            {customAccentHex && (
              <button
                type="button"
                onClick={() => setCustomAccentHex('')}
                className="text-xs text-[#BE123C] hover:underline dark:text-[#FB7185]"
              >
                Reset to preset
              </button>
            )}
          </div>
        </section>

        {/* Section 4: Music & Audio Customizations */}
        <section className="rounded-2xl border border-[#E5E3DC] bg-white p-5 sm:p-6 dark:border-[#23232C] dark:bg-[#111116]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-editorial text-lg font-semibold">
                Music &amp; Ambient Audio
              </h2>
              <p className="text-xs text-[#646470] dark:text-[#9A9AA6]">
                Upload a custom song via UploadThing or customize the Web Audio synth loop.
              </p>
            </div>
            <button
              type="button"
              onClick={() => void handleToggleAudition()}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold transition-colors ${
                isAuditioning
                  ? 'bg-[#E11D48] text-white'
                  : 'border border-[#E5E3DC] bg-[#F8F7F4] text-[#121216] dark:border-[#252530] dark:bg-[#17171F] dark:text-[#F5F4F0]'
              }`}
            >
              {isAuditioning ? (
                <>
                  <Square className="h-3.5 w-3.5" />
                  <span>Stop preview</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5" />
                  <span>Audition audio</span>
                </>
              )}
            </button>
          </div>

          <div className="mt-4 space-y-4">
            {/* UploadThing Audio Upload */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#CFCBC0] bg-[#F8F7F4] p-3.5 dark:border-[#323240] dark:bg-[#17171F]">
              <div className="flex min-w-0 items-center gap-2.5">
                <Music className="h-4 w-4 shrink-0 text-[#E11D48]" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-medium">
                    {customAudioTitle || 'No custom music uploaded (using synth preset)'}
                  </div>
                  <div className="font-code text-[11px] text-[#646470] dark:text-[#9A9AA6]">
                    MP3, WAV, OGG, M4A, or AAC · max 16 MB (4.5 MB on Vercel)
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <input
                  ref={audioInputRef}
                  type="file"
                  accept="audio/*"
                  className="hidden"
                  onChange={(e) => {
                    void handleAudioUpload(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                {customAudioUrl && (
                  <button
                    type="button"
                    disabled={isDeletingAudio}
                    onClick={() => void handleRemoveAudio()}
                    className="min-h-[34px] rounded-lg px-2.5 text-xs text-[#646470] hover:text-[#E11D48] disabled:opacity-50 dark:text-[#9A9AA6]"
                  >
                    {isDeletingAudio ? 'Deleting...' : 'Remove'}
                  </button>
                )}
                <button
                  type="button"
                  disabled={isUploadingAudio}
                  onClick={() => audioInputRef.current?.click()}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl border border-[#E5E3DC] bg-white px-3 text-xs font-medium text-[#121216] hover:border-[#E11D48] disabled:opacity-50 dark:border-[#2C2C38] dark:bg-[#111116] dark:text-[#F5F4F0]"
                >
                  {isUploadingAudio ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>{isUploadingAudio ? 'Uploading...' : 'Upload track'}</span>
                </button>
              </div>
            </div>

            {/* Fallback / Synth Mood Picker */}
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {AUDIO_MOODS.map((loop) => {
                const active = audioMood === loop.id;
                return (
                  <button
                    key={loop.id}
                    type="button"
                    onClick={() => {
                      setAudioMood(loop.id);
                      if (isAuditioning && !customAudioUrl) {
                        void ambientAudio.play(loop.id, {
                          customization: audioCustomization,
                        });
                      }
                    }}
                    className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                      active
                        ? 'border-[#E11D48] bg-[#E11D48]/10 text-[#121216] dark:text-[#F5F4F0]'
                        : 'border-[#E5E3DC] bg-[#F8F7F4] text-[#646470] dark:border-[#252530] dark:bg-[#17171F] dark:text-[#9A9AA6]'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-semibold">{loop.label}</div>
                      <div className="text-[11px] opacity-80">{loop.subtitle}</div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Synth & Volume Customization Sliders */}
            <div className="space-y-3 rounded-xl border border-[#E5E3DC] bg-[#F8F7F4] p-4 dark:border-[#252530] dark:bg-[#17171F]">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#646470] dark:text-[#9A9AA6]">
                <Sliders className="h-3.5 w-3.5" />
                <span>Audio fine-tuning</span>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <label className="block text-xs">
                  <div className="flex justify-between text-[#646470] dark:text-[#9A9AA6]">
                    <span>Master volume</span>
                    <span className="font-code">
                      {Math.round((audioCustomization.volume ?? 0.85) * 100)}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0.1}
                    max={1}
                    step={0.05}
                    value={audioCustomization.volume ?? 0.85}
                    onChange={(e) =>
                      setAudioCustomization((prev) => ({
                        ...prev,
                        volume: Number(e.target.value),
                      }))
                    }
                    className="mt-1.5 w-full accent-[#E11D48]"
                  />
                </label>

                {!customAudioUrl && (
                  <>
                    <label className="block text-xs">
                      <div className="flex justify-between text-[#646470] dark:text-[#9A9AA6]">
                        <span>Rain ambience</span>
                        <span className="font-code">
                          {Math.round(((audioCustomization.rainLevel ?? 0.024) / 0.06) * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0}
                        max={0.06}
                        step={0.004}
                        value={audioCustomization.rainLevel ?? 0.024}
                        onChange={(e) =>
                          setAudioCustomization((prev) => ({
                            ...prev,
                            rainLevel: Number(e.target.value),
                          }))
                        }
                        className="mt-1.5 w-full accent-[#E11D48]"
                      />
                    </label>

                    <label className="block text-xs">
                      <div className="flex justify-between text-[#646470] dark:text-[#9A9AA6]">
                        <span>Warmth (Filter Hz)</span>
                        <span className="font-code">
                          {audioCustomization.filterHz ?? 840} Hz
                        </span>
                      </div>
                      <input
                        type="range"
                        min={320}
                        max={1600}
                        step={40}
                        value={audioCustomization.filterHz ?? 840}
                        onChange={(e) =>
                          setAudioCustomization((prev) => ({
                            ...prev,
                            filterHz: Number(e.target.value),
                          }))
                        }
                        className="mt-1.5 w-full accent-[#E11D48]"
                      />
                    </label>

                    <label className="block text-xs">
                      <div className="flex justify-between text-[#646470] dark:text-[#9A9AA6]">
                        <span>Chord pacing</span>
                        <span className="font-code">
                          {(audioCustomization.stepSeconds ?? 3.6).toFixed(1)}s
                        </span>
                      </div>
                      <input
                        type="range"
                        min={2.2}
                        max={6.0}
                        step={0.2}
                        value={audioCustomization.stepSeconds ?? 3.6}
                        onChange={(e) =>
                          setAudioCustomization((prev) => ({
                            ...prev,
                            stepSeconds: Number(e.target.value),
                          }))
                        }
                        className="mt-1.5 w-full accent-[#E11D48]"
                      />
                    </label>
                  </>
                )}
              </div>
            </div>
          </div>
        </section>

        {errorMsg && (
          <div className="rounded-xl border border-[#E11D48]/35 bg-[#E11D48]/10 px-4 py-3 text-xs font-medium text-[#BE123C] dark:text-[#FB7185]">
            {errorMsg}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancelEdit}
            className="min-h-[44px] rounded-xl border border-[#E5E3DC] bg-white px-5 text-xs font-medium text-[#646470] hover:text-[#121216] dark:border-[#252530] dark:bg-[#111116] dark:text-[#9A9AA6] dark:hover:text-[#F5F4F0]"
          >
            Cancel
          </button>
          <motion.button
            type="submit"
            disabled={isSaving || isUploadingImage || isUploadingAudio}
            whileTap={{ scale: 0.98 }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#E11D48] px-6 text-sm font-semibold text-white shadow-[0_6px_20px_rgba(225,29,72,0.28)] transition-colors hover:bg-[#BE123C] disabled:opacity-50"
          >
            {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>
              {isSaving
                ? 'Saving...'
                : editingQuote
                  ? 'Save changes'
                  : 'Publish post'}
            </span>
          </motion.button>
        </div>
      </div>

      {/* Right Column: Sticky Live 9:16 Studio Preview */}
      <aside className="lg:sticky lg:top-24 lg:col-span-5">
        <div className="rounded-2xl border border-[#E5E3DC] bg-white p-4 sm:p-5 dark:border-[#23232C] dark:bg-[#111116]">
          <div className="mb-3 flex items-center justify-between text-xs text-[#646470] dark:text-[#9A9AA6]">
            <span className="font-semibold">Live 9:16 Card Preview</span>
            <span className="font-code">{typographyStyle}</span>
          </div>

          <div className="relative flex justify-center">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-10 top-8 h-64 rounded-full opacity-20 blur-3xl dark:opacity-28"
              style={{ background: previewArtwork.accentHex }}
            />
            <div className="relative aspect-[9/16] w-full max-w-[330px] overflow-hidden rounded-2xl border border-[#E5E3DC] shadow-2xl dark:border-[#23232C]">
              <QuoteCardFrame
                quote={previewQuote}
                isActive={true}
                reduceMotion={reduceMotion}
                isSaved={false}
                activeReactions={[]}
                audioEnabled={isAuditioning}
                onToggleAudio={() => void handleToggleAudition()}
                onToggleReaction={() => {}}
                onOpenSave={() => {}}
                onOpenShare={() => {}}
                onOpenSource={() => {}}
                compactControls={true}
              />
            </div>
          </div>
        </div>
      </aside>
    </form>
  );
}
