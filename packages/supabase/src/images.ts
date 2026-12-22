import { getAuthenticatedClient } from './client';

/**
 * Resize and compress an image File in the browser before uploading to Supabase Storage.
 * Prevents multi-megabyte uploads and guarantees base64 data URLs are never stored in Postgres.
 */
export const compressImageFile = async (
  file: File,
  options: { maxDimension?: number; quality?: number; preserveTransparency?: boolean } = {}
): Promise<File> => {
  const { maxDimension = 1400, quality = 0.82, preserveTransparency = false } = options;

  if (typeof window === 'undefined' || !file.type.startsWith('image/')) {
    return file;
  }

  // Keep transparent PNGs intact when requested (e.g. wardrobe garment cutouts)
  const outputMime =
    preserveTransparency && file.type === 'image/png' ? 'image/png' : 'image/jpeg';
  const outputExt = outputMime === 'image/png' ? 'png' : 'jpg';

  const bitmapUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Failed to decode image'));
      el.src = bitmapUrl;
    });

    const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
    const targetW = Math.max(1, Math.round(img.width * scale));
    const targetH = Math.max(1, Math.round(img.height * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return file;

    if (outputMime === 'image/jpeg') {
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, targetW, targetH);
    }
    ctx.drawImage(img, 0, 0, targetW, targetH);

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, outputMime, quality)
    );
    if (!blob) return file;

    const baseName = file.name.replace(/\.[^.]+$/, '') || 'image';
    return new File([blob], `${baseName}.${outputExt}`, { type: outputMime });
  } finally {
    URL.revokeObjectURL(bitmapUrl);
  }
};

export interface StorageUploadResult {
  success: boolean;
  url: string;
  error?: string;
}

export const uploadCompressedImage = async (
  file: File,
  bucket:
    | 'closet-images'
    | 'beauty-images'
    | 'field-guide-photos'
    | 'mise-images'
    | 'item-photos'
    | 'media-covers',
  folder: string,
  options: { maxDimension?: number; quality?: number; preserveTransparency?: boolean } = {}
): Promise<StorageUploadResult> => {
  const client = await getAuthenticatedClient();
  if (!client) {
    return { success: false, url: '', error: 'Sign in to Archival Supabase to upload photos.' };
  }

  try {
    const compressed = await compressImageFile(file, options);
    const ext = compressed.name.split('.').pop() || 'jpg';
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2, 9)}.${ext}`;
    const path = `${folder}/${filename}`;

    const { error } = await client.storage.from(bucket).upload(path, compressed, {
      contentType: compressed.type || 'image/jpeg',
      upsert: true,
    });
    if (error) {
      return { success: false, url: '', error: error.message };
    }

    const { data } = client.storage.from(bucket).getPublicUrl(path);
    return { success: true, url: data.publicUrl };
  } catch (err) {
    return {
      success: false,
      url: '',
      error: err instanceof Error ? err.message : 'Image upload failed',
    };
  }
};


// ── Private Storage Signed-URL Resolution ────────────────────────────────────

const PRIVATE_BUCKETS = new Set([
  'closet-images',
  'item-photos',
  'mise-images',
  'beauty-images',
  'media-covers',
  'beauty-private-logs',
]);

const STORAGE_PUBLIC_RE =
  /^https:\/\/[^/]+\/storage\/v1\/object\/public\/([^/]+)\/([^?#]+)/i;
const STORAGE_SIGN_RE =
  /^https:\/\/[^/]+\/storage\/v1\/object\/sign\/([^/]+)\/([^?#]+)/i;

const signedUrlCache = new Map<string, { url: string; expiresAt: number }>();

/**
 * Converts a temporary signed URL back into its canonical storage URL before saving to Postgres,
 * so expiring JWT tokens are never persisted in the database.
 */
export function toCanonicalStorageUrl(url: string | null | undefined): string {
  if (!url) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('data:')) return '';
  const m = trimmed.match(STORAGE_SIGN_RE);
  if (m) {
    const [, bucket, rawPath] = m;
    const origin = new URL(trimmed).origin;
    if (bucket === 'beauty-private-logs') {
      return `private:${decodeURIComponent(rawPath)}`;
    }
    return `${origin}/storage/v1/object/public/${bucket}/${rawPath}`;
  }
  return trimmed;
}

function parsePrivateRef(url: string): { bucket: string; path: string } | null {
  if (!url) return null;
  if (url.startsWith('private:')) {
    return { bucket: 'beauty-private-logs', path: url.slice('private:'.length) };
  }
  const pubMatch = url.match(STORAGE_PUBLIC_RE);
  if (pubMatch && PRIVATE_BUCKETS.has(pubMatch[1])) {
    return { bucket: pubMatch[1], path: decodeURIComponent(pubMatch[2]) };
  }
  return null;
}

/**
 * Batch-resolves any private Supabase Storage URLs into authenticated 1-hour signed URLs.
 * Non-private URLs (e.g. external posters, field-guide-photos) are returned unchanged.
 */
export async function signPrivateStorageUrls(
  urls: (string | null | undefined)[]
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const now = Date.now();
  const byBucket = new Map<string, { rawUrl: string; path: string }[]>();

  for (const raw of urls) {
    if (!raw || result.has(raw)) continue;
    const ref = parsePrivateRef(raw);
    if (!ref) {
      result.set(raw, raw);
      continue;
    }
    const cacheKey = `${ref.bucket}/${ref.path}`;
    const cached = signedUrlCache.get(cacheKey);
    if (cached && cached.expiresAt > now + 60_000) {
      result.set(raw, cached.url);
      continue;
    }
    const list = byBucket.get(ref.bucket) || [];
    list.push({ rawUrl: raw, path: ref.path });
    byBucket.set(ref.bucket, list);
  }

  if (byBucket.size === 0) return result;

  const client = await getAuthenticatedClient();
  if (!client) return result;

  await Promise.all(
    Array.from(byBucket.entries()).map(async ([bucket, entries]) => {
      // Deduplicate paths within this bucket
      const uniquePaths = Array.from(new Set(entries.map((e) => e.path)));
      // Chunk into batches of 100 to stay well within Supabase limits
      for (let i = 0; i < uniquePaths.length; i += 100) {
        const chunk = uniquePaths.slice(i, i + 100);
        const { data } = await client.storage.from(bucket).createSignedUrls(chunk, 3600);
        if (!Array.isArray(data)) continue;
        const pathToSigned = new Map<string, string>();
        for (const row of data) {
          if (row.path && row.signedUrl) {
            pathToSigned.set(row.path, row.signedUrl);
            signedUrlCache.set(`${bucket}/${row.path}`, {
              url: row.signedUrl,
              expiresAt: now + 3500_000,
            });
          }
        }
        for (const entry of entries) {
          const signed = pathToSigned.get(entry.path);
          if (signed) result.set(entry.rawUrl, signed);
        }
      }
    })
  );

  return result;
}

export async function signPrivateStorageUrl(url: string | null | undefined): Promise<string> {
  if (!url) return '';
  const map = await signPrivateStorageUrls([url]);
  return map.get(url) || url;
}
