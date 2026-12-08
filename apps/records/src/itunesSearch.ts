export interface AlbumSearchResult {
  collectionId: number;
  title: string;
  artist: string;
  releaseYear: number | null;
  genre: string;
  coverUrl: string;
}

export async function searchAlbums(query: string): Promise<AlbumSearchResult[]> {
  const q = query.trim();
  if (!q) return [];
  const url = `https://itunes.apple.com/search?media=music&entity=album&limit=8&term=${encodeURIComponent(q)}`;
  const res = await fetch(url);
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data?.results)) return [];

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return data.results.map((r: any) => {
    const rawArt = String(r.artworkUrl100 || '');
    const coverUrl = rawArt ? rawArt.replace(/100x100bb\.jpg$/i, '600x600bb.jpg') : '';
    const yearMatch = String(r.releaseDate || '').match(/^(\d{4})/);
    return {
      collectionId: Number(r.collectionId),
      title: String(r.collectionName || ''),
      artist: String(r.artistName || ''),
      releaseYear: yearMatch ? Number(yearMatch[1]) : null,
      genre: String(r.primaryGenreName || ''),
      coverUrl,
    };
  });
}
