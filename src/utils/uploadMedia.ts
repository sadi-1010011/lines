export type UploadMediaKind = 'artwork' | 'audio';

export interface UploadedMediaResult {
  url: string;
  name: string;
}

const ADMIN_SESSION_PASSCODE_KEY = 'lines_admin_passcode_session';

export function setSessionAdminPasscode(passcode: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(ADMIN_SESSION_PASSCODE_KEY, passcode);
  } catch {
    // Ignore storage errors
  }
}

export function getSessionAdminPasscode(): string {
  if (typeof window === 'undefined') return '';
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_PASSCODE_KEY) || '';
  } catch {
    return '';
  }
}

export function clearSessionAdminPasscode(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(ADMIN_SESSION_PASSCODE_KEY);
  } catch {
    // Ignore
  }
}

export async function uploadMediaFile(
  file: File,
  kind: UploadMediaKind
): Promise<UploadedMediaResult> {
  const maxBytes = kind === 'artwork' ? 6 * 1024 * 1024 : 16 * 1024 * 1024;
  if (file.size > maxBytes) {
    throw new Error(
      kind === 'artwork'
        ? 'Image must be 6 MB or smaller.'
        : 'Audio track must be 16 MB or smaller.'
    );
  }

  const passcode =
    getSessionAdminPasscode() || import.meta.env.VITE_ADMIN_PASSCODE || '';

  const response = await fetch('/api/upload', {
    method: 'POST',
    headers: {
      'Content-Type': file.type || 'application/octet-stream',
      'x-file-name': encodeURIComponent(file.name),
      'x-file-type': file.type || 'application/octet-stream',
      'x-media-kind': kind,
      'x-admin-passcode': passcode,
    },
    body: file,
  });

  const data = (await response.json().catch(() => ({}))) as {
    url?: string;
    name?: string;
    error?: string;
  };

  if (!response.ok || !data.url) {
    throw new Error(data.error || `Upload failed (${response.status}).`);
  }

  return {
    url: data.url,
    name: data.name || file.name,
  };
}

export function isUploadThingUrl(url: string): boolean {
  return /\/f\/[^/?#]+/.test(url) && (url.includes('ufs.sh') || url.includes('utfs.io'));
}

export async function deleteUploadedMedia(url: string): Promise<void> {
  if (!url || !isUploadThingUrl(url)) return;

  const passcode =
    getSessionAdminPasscode() || import.meta.env.VITE_ADMIN_PASSCODE || '';

  const response = await fetch('/api/upload', {
    method: 'DELETE',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-passcode': passcode,
    },
    body: JSON.stringify({ url }),
  });

  const data = (await response.json().catch(() => ({}))) as {
    deleted?: boolean;
    error?: string;
  };

  if (!response.ok || !data.deleted) {
    throw new Error(data.error || `Delete failed (${response.status}).`);
  }
}
