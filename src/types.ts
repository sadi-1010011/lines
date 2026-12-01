export type QuoteCategory =
  | 'anime'
  | 'movies'
  | 'series'
  | 'animated-films'
  | 'web-series';

export type CategoryFilter = 'all' | QuoteCategory;

export type MoodKey =
  | 'for-you'
  | 'motivated'
  | 'heartbroken'
  | 'petty'
  | 'cozy'
  | 'villain';

export type SpecificMood = Exclude<MoodKey, 'for-you'>;

export type AudioMood =
  | 'rain-rhodes'
  | 'midnight-piano'
  | 'cinematic-swell'
  | 'villain-pulse'
  | 'cozy-lofi';

export type TypographyStyle =
  | 'editorial-serif'
  | 'bold-sans'
  | 'italic-whisper'
  | 'sharp-villain';

export type TextPosition = 'upper' | 'center' | 'lower';

export type ReactionKey = 'cry' | 'fire' | 'skull';

export type ExportFormatId = 'ig-story' | 'whatsapp' | 'tiktok' | 'square';

export type AppView = 'feed' | 'daily-drop' | 'collections' | 'admin';

export interface AudioCustomization {
  volume?: number;
  rainLevel?: number;
  filterHz?: number;
  stepSeconds?: number;
}

export interface ArtworkAsset {
  id: string;
  title: string;
  src: string;
  fallbackGradient: string;
  scrimTop: string;
  scrimBottom: string;
  scrimCenter: string;
  accentHex: string;
}

export interface QuoteCard {
  id: string;
  text: string;
  character: string;
  show: string;
  season: string;
  episode: string;
  episodeTitle: string;
  timestamp: string;
  verified: boolean;
  category?: QuoteCategory;
  releaseYear?: string;
  moods: SpecificMood[];
  artworkId: string;
  typographyStyle: TypographyStyle;
  textPosition: TextPosition;
  audioMood: AudioMood;
  dropNote: string;
  baseReactions: Record<ReactionKey, number>;
  customArtworkUrl?: string;
  customArtworkTitle?: string;
  customAccentHex?: string;
  customAudioUrl?: string;
  customAudioTitle?: string;
  audioCustomization?: AudioCustomization;
  isCustom?: boolean;
  isHidden?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface Collection {
  id: string;
  name: string;
  description: string;
  quoteIds: string[];
  createdAt: string;
}

export interface StreakState {
  currentStreak: number;
  longestStreak: number;
  lastVisitDate: string | null;
  dailyDropClaimedDate: string | null;
  freezeUsedWeek: string | null;
  freezeProtectedDate: string | null;
  visitHistory: string[];
}

export interface SourceReport {
  id: string;
  quoteId: string;
  reason: string;
  note: string;
  createdAt: string;
}

export interface UserState {
  hasCompletedOnboarding: boolean;
  favoriteCategories: QuoteCategory[];
  favoriteShows: string[];
  favoriteMoods: SpecificMood[];
  collections: Collection[];
  userReactions: Record<string, ReactionKey[]>;
  reportedIssues: SourceReport[];
  streak: StreakState;
  theme: 'dark' | 'light';
  reduceMotion: boolean;
}

export interface ExportFormatSpec {
  id: ExportFormatId;
  label: string;
  platform: string;
  width: number;
  height: number;
  ratioLabel: string;
}
