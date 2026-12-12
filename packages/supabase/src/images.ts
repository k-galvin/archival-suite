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
