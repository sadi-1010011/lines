import { ARTWORKS } from '../data/catalog';
import type { ArtworkAsset, QuoteCard } from '../types';

/**
 * Resolves the effective ArtworkAsset for any QuoteCard, layering custom
 * uploaded artwork URLs and accent colors onto the chosen base scrim preset.
 */
export function resolveQuoteArtwork(quote: Pick<
  QuoteCard,
  'artworkId' | 'customArtworkUrl' | 'customArtworkTitle' | 'customAccentHex'
>): ArtworkAsset {
  const base = ARTWORKS[quote.artworkId] || ARTWORKS.rainy_tokyo;
  if (!quote.customArtworkUrl && !quote.customAccentHex) {
    return base;
  }

  return {
    ...base,
    title: quote.customArtworkTitle || base.title,
    src: quote.customArtworkUrl || base.src,
    accentHex: quote.customAccentHex || base.accentHex,
  };
}
