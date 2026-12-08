export type RecordStatus = 'rotation' | 'archive' | 'to_listen';

export interface RecordEntry {
  id: string;
  title: string;
  artist: string;
  releaseYear: number | null;
  genre: string;
  status: RecordStatus;
  coverUrl: string;
  spotifyUrl: string;
  moods: string[];
  favoriteTracks: string;
  notes: string;
  vinyl: boolean;
  vinylWishlist: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export const RECORD_STATUS_LABELS: Record<RecordStatus, string> = {
  rotation: 'On Rotation',
  archive: 'Listened',
  to_listen: 'To Listen',
};

export const MOOD_PRESETS: string[] = [
  'Morning',
  'Driving',
  'Dinner Party',
  'Rainy',
  'Late Night',
  'Summer',
  'Focus',
  'Cozy',
];

export function getSpotifyUrl(
  entry: Pick<RecordEntry, 'spotifyUrl' | 'artist' | 'title'>
): string {
  const explicit = entry.spotifyUrl?.trim();
  if (explicit) return explicit;
  const q = `${entry.artist} ${entry.title}`.trim();
  return `https://open.spotify.com/search/${encodeURIComponent(q)}`;
}
