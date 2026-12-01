import { resolveQuoteArtwork } from './artworkResolver';
import { formatQuoteProvenance } from './quoteMeta';
import type { ExportFormatSpec, QuoteCard } from '../types';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function wrapLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const words = text.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) lines.push(current);
      current = word;
    }
  }
  if (current) lines.push(current);
  return lines;
}

export async function renderQuoteCardToBlob(
  quote: QuoteCard,
  format: ExportFormatSpec
): Promise<Blob | null> {
  if (document.fonts && document.fonts.ready) {
    await document.fonts.ready;
  }

  const canvas = document.createElement('canvas');
  canvas.width = format.width;
  canvas.height = format.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const artwork = resolveQuoteArtwork(quote);
  const isSquare = format.width === format.height;

  // 1. Background illustration or graceful gradient fallback
  const img = await loadImage(artwork.src);
  if (img) {
    const imgRatio = img.width / img.height;
    const targetRatio = format.width / format.height;
    let drawW = format.width;
    let drawH = format.height;
    let offsetX = 0;
    let offsetY = 0;

    if (imgRatio > targetRatio) {
      drawH = format.height;
      drawW = drawH * imgRatio;
      offsetX = (format.width - drawW) / 2;
    } else {
      drawW = format.width;
      drawH = drawW / imgRatio;
      offsetY = (format.height - drawH) / 2;
    }
    ctx.drawImage(img, offsetX, offsetY, drawW, drawH);
  } else {
    const grad = ctx.createLinearGradient(0, 0, format.width, format.height);
    grad.addColorStop(0, '#090d19');
    grad.addColorStop(0.55, '#191a24');
    grad.addColorStop(1, '#070709');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, format.width, format.height);
  }

  // 2. Measured directional scrim + sampled accent glow + cinematic vignette
  const topScrim = ctx.createLinearGradient(0, 0, 0, format.height);
  topScrim.addColorStop(0, 'rgba(7, 7, 10, 0.72)');
  topScrim.addColorStop(0.45, 'rgba(7, 7, 10, 0.36)');
  topScrim.addColorStop(0.75, 'rgba(7, 7, 10, 0.56)');
  topScrim.addColorStop(1, 'rgba(7, 7, 10, 0.92)');
  ctx.fillStyle = topScrim;
  ctx.fillRect(0, 0, format.width, format.height);

  const accentGlow = ctx.createRadialGradient(
    format.width * 0.82,
    format.height * 0.16,
    0,
    format.width * 0.82,
    format.height * 0.16,
    format.width * 0.65
  );
  accentGlow.addColorStop(0, `${artwork.accentHex}29`);
  accentGlow.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = accentGlow;
  ctx.fillRect(0, 0, format.width, format.height);

  const vignette = ctx.createRadialGradient(
    format.width * 0.5,
    format.height * 0.5,
    format.width * 0.35,
    format.width * 0.5,
    format.height * 0.5,
    Math.max(format.width, format.height) * 0.75
  );
  vignette.addColorStop(0, 'rgba(0, 0, 0, 0)');
  vignette.addColorStop(1, 'rgba(4, 4, 8, 0.42)');
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, format.width, format.height);

  const padX = isSquare ? 88 : 96;
  const maxTextWidth = format.width - padX * 2;

  // 3. Typography posture matching character voice
  const isSerif =
    quote.typographyStyle === 'editorial-serif' ||
    quote.typographyStyle === 'italic-whisper';
  const isItalic = quote.typographyStyle === 'italic-whisper';
  const isSharp = quote.typographyStyle === 'sharp-villain';

  const baseSize = isSquare
    ? quote.text.length > 90
      ? 48
      : 58
    : quote.text.length > 90
      ? 56
      : 68;

  const fontWeight = isSharp ? '700' : isSerif ? '400' : '600';
  const fontStyle = isItalic ? 'italic' : 'normal';
  const fontFamily = isSerif
    ? '"Fraunces", Georgia, serif'
    : '"Plus Jakarta Sans", system-ui, sans-serif';

  ctx.font = `${fontStyle} ${fontWeight} ${baseSize}px ${fontFamily}`;
  ctx.fillStyle = '#F5F4F0';
  ctx.textBaseline = 'top';

  const displayQuote = `“${quote.text}”`;
  const lines = wrapLines(ctx, displayQuote, maxTextWidth);
  const lineHeight = Math.round(baseSize * 1.24);
  const blockHeight = lines.length * lineHeight;

  let startY: number;
  if (isSquare) {
    startY = Math.round((format.height - blockHeight) * 0.43);
  } else if (quote.textPosition === 'upper') {
    startY = Math.round(format.height * 0.2);
  } else if (quote.textPosition === 'lower') {
    startY = Math.round(format.height * 0.64 - blockHeight);
  } else {
    startY = Math.round((format.height - blockHeight) * 0.45);
  }

  ctx.shadowColor = 'rgba(0, 0, 0, 0.48)';
  ctx.shadowBlur = 24;
  ctx.shadowOffsetY = 6;

  lines.forEach((line, idx) => {
    ctx.fillText(line, padX, startY + idx * lineHeight);
  });

  ctx.shadowColor = 'transparent';
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;

  // 4. Character Attribution with artwork-sampled accent rule
  const attrY = startY + blockHeight + (isSquare ? 44 : 56);
  const ruleW = 44;
  const ruleH = 4;
  ctx.fillStyle = artwork.accentHex;
  ctx.fillRect(padX, attrY + 15, ruleW, ruleH);

  ctx.font = isSharp
    ? '700 28px "Plus Jakarta Sans", system-ui, sans-serif'
    : '600 32px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(245, 244, 240, 0.94)';
  const attrText = isSharp ? quote.character.toUpperCase() : quote.character;
  ctx.fillText(attrText, padX + ruleW + 18, attrY);

  // 5. Bottom verified source metadata & tasteful corner brand mark
  const footerY = format.height - (isSquare ? 104 : 132);

  ctx.fillStyle = 'rgba(245, 244, 240, 0.18)';
  ctx.fillRect(padX, footerY - 30, format.width - padX * 2, 1.5);

  ctx.font = '500 24px "Plus Jakarta Sans", system-ui, sans-serif';
  ctx.fillStyle = 'rgba(245, 244, 240, 0.88)';
  ctx.fillText(quote.show, padX, footerY);

  const provenance = formatQuoteProvenance(quote);
  ctx.font = '400 21px "JetBrains Mono", monospace';
  ctx.fillStyle = 'rgba(245, 244, 240, 0.66)';
  ctx.fillText(
    `${provenance.compactLine} · Verified`,
    padX,
    footerY + 36
  );

  // Tasteful corner Lines mark (no intrusive watermark)
  ctx.textAlign = 'right';
  ctx.font = '600 34px "Fraunces", Georgia, serif';
  ctx.fillStyle = 'rgba(245, 244, 240, 0.9)';
  ctx.fillText('Lines', format.width - padX, footerY + 14);
  ctx.textAlign = 'left';

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/png', 0.96);
  });
}

export function formatQuoteClipboardText(quote: QuoteCard): string {
  const provenance = formatQuoteProvenance(quote);
  return `“${quote.text}”\n— ${quote.character}, ${quote.show} (${provenance.shareParen})\nvia Lines`;
}
