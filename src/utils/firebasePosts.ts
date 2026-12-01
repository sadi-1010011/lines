import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  setDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { CURATED_QUOTES } from '../data/catalog';
import { db } from '../lib/firebase';
import type { QuoteCard } from '../types';
import { normalizeQuoteCategory } from './quoteMeta';

const QUOTES_COLLECTION = 'quotes';
const CURATED_ID_SET = new Set(CURATED_QUOTES.map((q) => q.id));

export function isSeededQuoteId(id: string): boolean {
  return CURATED_ID_SET.has(id);
}

/**
 * Merges remote Firestore quote documents with the local CURATED_QUOTES catalog.
 * - Custom posts (ids not in CURATED_QUOTES) appear first, newest-first.
 * - Seeded posts with a matching Firestore doc use the Firestore doc as an override
 *   (allowing edits and soft-hiding via `isHidden: true`).
 */
export function mergeCatalogWithRemote(remoteQuotes: QuoteCard[]): QuoteCard[] {
  const remoteMap = new Map<string, QuoteCard>();
  for (const q of remoteQuotes) {
    if (q && typeof q.id === 'string') {
      remoteMap.set(q.id, q);
    }
  }

  const customPosts: QuoteCard[] = [];
  remoteMap.forEach((q, id) => {
    if (!CURATED_ID_SET.has(id)) {
      customPosts.push({
        ...q,
        category: normalizeQuoteCategory(q.category),
        isCustom: true,
      });
    }
  });

  customPosts.sort((a, b) => {
    const tA = a.createdAt ? Date.parse(a.createdAt) : 0;
    const tB = b.createdAt ? Date.parse(b.createdAt) : 0;
    return tB - tA;
  });

  const mergedSeeded = CURATED_QUOTES.map((seeded) => {
    const override = remoteMap.get(seeded.id);
    if (!override) return seeded;
    return {
      ...seeded,
      ...override,
      category: normalizeQuoteCategory(override.category ?? seeded.category),
      isCustom: false,
    };
  });

  return [...customPosts, ...mergedSeeded];
}

export function subscribeQuotes(
  onData: (remoteQuotes: QuoteCard[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (!db) {
    onData([]);
    return () => {};
  }

  return onSnapshot(
    collection(db, QUOTES_COLLECTION),
    (snapshot) => {
      const items: QuoteCard[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as QuoteCard;
        if (data && data.text && data.character && data.show) {
          items.push({ ...data, id: data.id || docSnap.id });
        }
      });
      onData(items);
    },
    (error) => {
      if (onError) onError(error);
    }
  );
}

function sanitizeQuoteForFirestore(quote: QuoteCard): Record<string, unknown> {
  const payload: Record<string, unknown> = {
    id: quote.id,
    text: quote.text.trim(),
    character: quote.character.trim(),
    show: quote.show.trim(),
    season: quote.season.trim(),
    episode: quote.episode.trim(),
    episodeTitle: quote.episodeTitle.trim(),
    timestamp: quote.timestamp.trim(),
    verified: Boolean(quote.verified),
    category: normalizeQuoteCategory(quote.category),
    moods: quote.moods,
    artworkId: quote.artworkId,
    typographyStyle: quote.typographyStyle,
    textPosition: quote.textPosition,
    audioMood: quote.audioMood,
    dropNote: quote.dropNote.trim(),
    baseReactions: {
      fire: Number(quote.baseReactions?.fire ?? 0),
      cry: Number(quote.baseReactions?.cry ?? 0),
      skull: Number(quote.baseReactions?.skull ?? 0),
    },
  };

  if (quote.releaseYear?.trim()) payload.releaseYear = quote.releaseYear.trim();
  if (quote.customArtworkUrl) payload.customArtworkUrl = quote.customArtworkUrl;
  if (quote.customArtworkTitle) payload.customArtworkTitle = quote.customArtworkTitle;
  if (quote.customAccentHex) payload.customAccentHex = quote.customAccentHex;
  if (quote.customAudioUrl) payload.customAudioUrl = quote.customAudioUrl;
  if (quote.customAudioTitle) payload.customAudioTitle = quote.customAudioTitle;

  if (quote.audioCustomization) {
    const customAudio: Record<string, number> = {};
    if (typeof quote.audioCustomization.volume === 'number') {
      customAudio.volume = quote.audioCustomization.volume;
    }
    if (typeof quote.audioCustomization.rainLevel === 'number') {
      customAudio.rainLevel = quote.audioCustomization.rainLevel;
    }
    if (typeof quote.audioCustomization.filterHz === 'number') {
      customAudio.filterHz = quote.audioCustomization.filterHz;
    }
    if (typeof quote.audioCustomization.stepSeconds === 'number') {
      customAudio.stepSeconds = quote.audioCustomization.stepSeconds;
    }
    if (Object.keys(customAudio).length > 0) {
      payload.audioCustomization = customAudio;
    }
  }

  if (typeof quote.isCustom === 'boolean') payload.isCustom = quote.isCustom;
  if (typeof quote.isHidden === 'boolean') payload.isHidden = quote.isHidden;
  if (quote.createdAt) payload.createdAt = quote.createdAt;
  if (quote.updatedAt) payload.updatedAt = quote.updatedAt;

  return payload;
}

export async function upsertQuote(quote: QuoteCard): Promise<void> {
  if (!db) {
    throw new Error('Firebase Firestore is not configured.');
  }
  const now = new Date().toISOString();
  const toSave: QuoteCard = {
    ...quote,
    createdAt: quote.createdAt || now,
    updatedAt: now,
  };
  await setDoc(doc(db, QUOTES_COLLECTION, toSave.id), sanitizeQuoteForFirestore(toSave));
}

export async function deleteQuoteDoc(quoteId: string): Promise<void> {
  if (!db) {
    throw new Error('Firebase Firestore is not configured.');
  }
  await deleteDoc(doc(db, QUOTES_COLLECTION, quoteId));
}

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 18);
}

export function generateQuoteId(
  show: string,
  character: string,
  existingIds: Set<string>
): string {
  const base = `${slugify(show) || 'line'}-${slugify(character) || 'quote'}`;
  const suffix = Math.random().toString(36).slice(2, 6);
  let candidate = `${base}-${suffix}`;
  while (existingIds.has(candidate)) {
    candidate = `${base}-${Math.random().toString(36).slice(2, 7)}`;
  }
  return candidate;
}
