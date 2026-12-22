import {
  getAuthSession,
  getSupabaseClient,
  signPrivateStorageUrls,
  toCanonicalStorageUrl,
} from '@archival/supabase';
import type { RecordEntry, RecordStatus } from './types';

const LS_KEY = 'archival_records_entries_v1';

export function readRecordsLocal(): RecordEntry[] {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function writeRecordsLocal(entries: RecordEntry[]): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(entries));
  } catch {
    // ignore quota errors
  }
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapRecordRow(r: Record<string, any>): RecordEntry {
  const status: RecordStatus =
    r.status === 'rotation' || r.status === 'archive' || r.status === 'to_listen'
      ? r.status
      : 'archive';
  return {
    id: String(r.id),
    title: String(r.title || 'Untitled Album'),
    artist: String(r.artist || 'Unknown Artist'),
    releaseYear: r.release_year != null ? Number(r.release_year) : null,
    genre: String(r.genre || ''),
    status,
    coverUrl: String(r.cover_url || ''),
    spotifyUrl: String(r.spotify_url || ''),
    moods: Array.isArray(r.moods) ? r.moods.map(String) : [],
    favoriteTracks: String(r.favorite_tracks || ''),
    notes: String(r.notes || ''),
    vinyl: Boolean(r.vinyl),
    vinylWishlist: Boolean(r.vinyl_wishlist),
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  };
}

export async function fetchRecordsCloud(): Promise<RecordEntry[] | null> {
  const supabase = getSupabaseClient();
  if (!supabase) return null;
  const session = await getAuthSession();
  if (!session?.user) return null;

  try {
    const { data, error } = await supabase
      .from('record_entries')
      .select('*')
      .order('release_year', { ascending: false, nullsFirst: false });

    if (error || !data) return null;
    const entries = data.map(mapRecordRow);
    const signed = await signPrivateStorageUrls(entries.map((e) => e.coverUrl));
    return entries.map((e) => ({ ...e, coverUrl: signed.get(e.coverUrl) || e.coverUrl }));
  } catch {
    return null;
  }
}

export async function upsertRecordCloud(entry: RecordEntry): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const session = await getAuthSession();
  if (!session?.user) return false;

  const now = new Date().toISOString();
  const { error } = await supabase.from('record_entries').upsert({
    id: entry.id,
    user_id: session.user.id,
    title: entry.title.trim(),
    artist: entry.artist.trim(),
    release_year: entry.releaseYear,
    genre: entry.genre.trim(),
    status: entry.status,
    cover_url: toCanonicalStorageUrl(entry.coverUrl),
    spotify_url: entry.spotifyUrl.trim(),
    moods: entry.moods,
    favorite_tracks: entry.favoriteTracks.trim(),
    notes: entry.notes.trim(),
    vinyl: entry.vinyl,
    vinyl_wishlist: entry.vinylWishlist,
    updated_at: now,
  });
  return !error;
}

export async function deleteRecordCloud(id: string): Promise<boolean> {
  const supabase = getSupabaseClient();
  if (!supabase) return false;
  const session = await getAuthSession();
  if (!session?.user) return false;
  const { error } = await supabase.from('record_entries').delete().eq('id', id);
  return !error;
}
