import dotenv from 'dotenv';
import type { IncomingMessage, ServerResponse } from 'node:http';
import path from 'node:path';
import { UTApi } from 'uploadthing/server';

let envLoaded = false;

function ensureEnvLoaded(): void {
  if (envLoaded) return;
  envLoaded = true;
  dotenv.config({ path: path.resolve(process.cwd(), '.env.local') });
  dotenv.config({ path: path.resolve(process.cwd(), '.env') });
}

function sendJson(
  res: ServerResponse,
  status: number,
  body: Record<string, unknown>
): void {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify(body));
}

function readRequestBuffer(req: IncomingMessage, maxBytes: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    let total = 0;

    req.on('data', (chunk: Buffer) => {
      total += chunk.length;
      if (total > maxBytes) {
        reject(new Error('File exceeds maximum allowed upload size.'));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      resolve(Buffer.concat(chunks));
    });

    req.on('error', (err) => {
      reject(err);
    });
  });
}

export async function handleUploadThingRequest(
  req: IncomingMessage,
  res: ServerResponse
): Promise<void> {
  ensureEnvLoaded();

  if (req.method !== 'POST') {
    sendJson(res, 405, { error: 'Method not allowed.' });
    return;
  }

  const expectedPasscode = process.env.VITE_ADMIN_PASSCODE || '';
  const providedPasscode = String(req.headers['x-admin-passcode'] || '');
  if (expectedPasscode && providedPasscode !== expectedPasscode) {
    sendJson(res, 401, { error: 'Invalid admin passcode.' });
    return;
  }

  if (!process.env.UPLOADTHING_TOKEN) {
    sendJson(res, 500, {
      error: 'UPLOADTHING_TOKEN is not configured in .env.local.',
    });
    return;
  }

  const kind = String(req.headers['x-media-kind'] || 'artwork');
  const maxBytes = kind === 'audio' ? 16 * 1024 * 1024 : 6 * 1024 * 1024;
  const rawName = String(req.headers['x-file-name'] || 'upload');
  const fileName = decodeURIComponent(rawName).replace(/[^a-zA-Z0-9._-]/g, '_');
  const mimeType = String(
    req.headers['x-file-type'] ||
      req.headers['content-type'] ||
      'application/octet-stream'
  );

  if (kind === 'artwork' && !mimeType.startsWith('image/')) {
    sendJson(res, 400, { error: 'Only image files are allowed for artwork.' });
    return;
  }
  if (kind === 'audio' && !mimeType.startsWith('audio/')) {
    sendJson(res, 400, { error: 'Only audio files are allowed for music.' });
    return;
  }

  try {
    const buffer = await readRequestBuffer(req, maxBytes);
    if (buffer.length === 0) {
      sendJson(res, 400, { error: 'Empty file body.' });
      return;
    }

    const utapi = new UTApi();
    const file = new File([new Uint8Array(buffer)], fileName, { type: mimeType });
    const result = await utapi.uploadFiles(file);

    if (result.error || !result.data) {
      sendJson(res, 500, {
        error: result.error?.message || 'UploadThing upload failed.',
      });
      return;
    }

    sendJson(res, 200, {
      url: result.data.ufsUrl || result.data.url,
      key: result.data.key,
      name: result.data.name,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : 'Unexpected upload error.';
    sendJson(res, 500, { error: message });
  }
}
