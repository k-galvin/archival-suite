import React, { useEffect, useMemo, useState } from 'react';
import {
  Disc3,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import {
  MOOD_PRESETS,
  RECORD_STATUS_LABELS,
  getSpotifyUrl,
  type RecordEntry,
  type RecordStatus,
} from './types';
import {
  deleteRecordCloud,
  fetchRecordsCloud,
  readRecordsLocal,
  upsertRecordCloud,
  writeRecordsLocal,
} from './db';
import { searchAlbums, type AlbumSearchResult } from './itunesSearch';
import './records.scss';

export interface RecordsAppProps {
  embedded?: boolean;
}

type StatusFilter = 'all' | 'listened' | 'rotation' | 'to_listen';

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'listened', label: 'Listened' },
  { key: 'rotation', label: 'On Rotation' },
  { key: 'to_listen', label: 'To Listen' },
];

export const RecordsApp: React.FC<RecordsAppProps> = ({ embedded = false }) => {
  const [records, setRecords] = useState<RecordEntry[]>(() => readRecordsLocal());
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [moodFilter, setMoodFilter] = useState<string>('all');
  const [vinylFilter, setVinylFilter] = useState<'all' | 'owned' | 'wishlist'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedRecord, setSelectedRecord] = useState<RecordEntry | null>(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<RecordEntry | null>(null);

  useEffect(() => {
    let active = true;
    fetchRecordsCloud().then((cloud) => {
      if (!active || !cloud) return;
      setRecords(cloud);
      writeRecordsLocal(cloud);
    });
    return () => {
      active = false;
    };
  }, []);

  const availableMoods = useMemo(() => {
    const counts = new Map<string, number>();
    for (const r of records) {
      for (const m of r.moods) {
        const clean = m.trim();
        if (clean) counts.set(clean, (counts.get(clean) || 0) + 1);
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .map(([mood]) => mood);
  }, [records]);

  const filteredRecords = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = records.filter((r) => {
      if (statusFilter === 'listened' && r.status === 'to_listen') return false;
      if (statusFilter === 'rotation' && r.status !== 'rotation') return false;
      if (statusFilter === 'to_listen' && r.status !== 'to_listen') return false;
      if (moodFilter !== 'all' && !r.moods.includes(moodFilter)) return false;
      if (vinylFilter === 'owned' && !r.vinyl) return false;
      if (vinylFilter === 'wishlist' && !r.vinylWishlist) return false;
      if (q) {
        const hay = `${r.title} ${r.artist} ${r.genre} ${r.notes} ${r.favoriteTracks} ${r.moods.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    // On Rotation first, then chronological by release year (newest first), then artist
    return [...list].sort((a, b) => {
      const aRot = a.status === 'rotation' ? 0 : 1;
      const bRot = b.status === 'rotation' ? 0 : 1;
      if (aRot !== bRot) return aRot - bRot;
      const yA = a.releaseYear ?? 0;
      const yB = b.releaseYear ?? 0;
      if (yB !== yA) return yB - yA;
      return a.artist.localeCompare(b.artist) || a.title.localeCompare(b.title);
    });
  }, [records, statusFilter, moodFilter, vinylFilter, searchQuery]);

  const counts = useMemo(
    () => ({
      all: records.length,
      listened: records.filter((r) => r.status !== 'to_listen').length,
      rotation: records.filter((r) => r.status === 'rotation').length,
      to_listen: records.filter((r) => r.status === 'to_listen').length,
    }),
    [records]
  );

  const handleSave = (entry: RecordEntry) => {
    setRecords((prev) => {
      const exists = prev.some((r) => r.id === entry.id);
      const next = exists
        ? prev.map((r) => (r.id === entry.id ? entry : r))
        : [entry, ...prev];
      writeRecordsLocal(next);
      return next;
    });
    upsertRecordCloud(entry);
    if (selectedRecord?.id === entry.id) {
      setSelectedRecord(entry);
    }
    setIsFormOpen(false);
    setEditingRecord(null);
  };

  const handleDelete = (id: string) => {
    setRecords((prev) => {
      const next = prev.filter((r) => r.id !== id);
      writeRecordsLocal(next);
      return next;
    });
    deleteRecordCloud(id);
    if (selectedRecord?.id === id) setSelectedRecord(null);
  };

  return (
    <div className={`records-app ${embedded ? 'is-embedded' : ''}`}>
      {/* Sticky Sub-Nav */}
      <header className="rec-nav">
        <div className="rec-nav__inner">
          <div className="rec-nav__brand">
            <span className="rec-nav__dot" aria-hidden="true" />
            <span className="rec-nav__name">ARCHIVAL</span>
            <span className="rec-nav__sep" aria-hidden="true">//</span>
            <span className="rec-nav__sub">RECORDS</span>
          </div>

          <nav className="rec-nav__tabs" aria-label="Record shelves">
            {STATUS_FILTERS.map((t) => (
              <button
                key={t.key}
                type="button"
                className={`rec-nav__tab ${statusFilter === t.key ? 'is-active' : ''}`}
                onClick={() => setStatusFilter(t.key)}
              >
                <span>{t.label}</span>
                <span className="rec-nav__count">{counts[t.key]}</span>
              </button>
            ))}
          </nav>

          <button
            type="button"
            className="rec-btn rec-btn--primary"
            onClick={() => {
              setEditingRecord(null);
              setIsFormOpen(true);
            }}
          >
            <Plus size={13} /> Add Record
          </button>
        </div>
      </header>

      <main className="rec-main">
        {/* Search & Filters */}
        <div className="rec-toolbar">
          <div className="rec-search">
            <Search size={14} className="rec-search__icon" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search artist, album, track, or note…"
            />
            {searchQuery && (
              <button
                type="button"
                className="rec-search__clear"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
              >
                <X size={13} />
              </button>
            )}
          </div>

          <div className="rec-pill-row">
            <button
              type="button"
              className={`rec-pill ${vinylFilter === 'owned' ? 'is-active' : ''}`}
              onClick={() =>
                setVinylFilter((prev) => (prev === 'owned' ? 'all' : 'owned'))
              }
            >
              <Disc3 size={11} /> Vinyl
            </button>
            <button
              type="button"
              className={`rec-pill ${vinylFilter === 'wishlist' ? 'is-active' : ''}`}
              onClick={() =>
                setVinylFilter((prev) => (prev === 'wishlist' ? 'all' : 'wishlist'))
              }
            >
              Vinyl Wishlist
            </button>

            {availableMoods.length > 0 && <span className="rec-pill-sep" />}

            {availableMoods.map((mood) => (
              <button
                key={mood}
                type="button"
                className={`rec-pill ${moodFilter === mood ? 'is-active' : ''}`}
                onClick={() => setMoodFilter((prev) => (prev === mood ? 'all' : mood))}
              >
                {mood}
              </button>
            ))}
          </div>
        </div>

        {/* Grid */}
        {filteredRecords.length === 0 ? (
          <div className="rec-empty">
            <Disc3 size={28} strokeWidth={1.25} className="rec-empty__icon" />
            <h2 className="rec-empty__title">
              {records.length === 0 ? 'Your record shelf is empty.' : 'No matching records.'}
            </h2>
            <p className="rec-empty__copy">
              {records.length === 0
                ? 'Search by artist or album to start your curated archive.'
                : 'Try clearing a filter or searching for another artist.'}
            </p>
            {records.length === 0 && (
              <button
                type="button"
                className="rec-btn rec-btn--primary"
                onClick={() => {
                  setEditingRecord(null);
                  setIsFormOpen(true);
                }}
              >
                <Plus size={13} /> Add First Record
              </button>
            )}
          </div>
        ) : (
          <div className="rec-grid">
            {filteredRecords.map((rec) => (
              <article
                key={rec.id}
                className={`rec-card ${rec.status === 'rotation' ? 'is-rotation' : ''}`}
                onClick={() => setSelectedRecord(rec)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    setSelectedRecord(rec);
                  }
                }}
              >
                <div className="rec-card__cover-wrap">
                  {rec.coverUrl ? (
                    <img
                      src={rec.coverUrl}
                      alt={`${rec.title} by ${rec.artist}`}
                      className="rec-card__cover"
                      loading="lazy"
                    />
                  ) : (
                    <div className="rec-card__placeholder">
                      <Disc3 size={32} strokeWidth={1.2} />
                    </div>
                  )}

                  {rec.status === 'rotation' && (
                    <span className="rec-card__badge rec-card__badge--cobalt">
                      ON ROTATION
                    </span>
                  )}
                  {rec.status === 'to_listen' && (
                    <span className="rec-card__badge">TO LISTEN</span>
                  )}
                  {rec.vinyl && (
                    <span className="rec-card__vinyl" title="Owned on Vinyl">
                      <Disc3 size={12} />
                    </span>
                  )}
                </div>

                <div className="rec-card__info">
                  <h3 className="rec-card__title">{rec.title}</h3>
                  <div className="rec-card__meta">
                    <span className="rec-card__artist">{rec.artist}</span>
                    {rec.releaseYear && (
                      <span className="rec-card__year">{rec.releaseYear}</span>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      {/* Detail Modal */}
      {selectedRecord && (
        <div
          className="rec-modal-backdrop"
          onClick={() => setSelectedRecord(null)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="rec-detail"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              className="rec-detail__close"
              onClick={() => setSelectedRecord(null)}
              aria-label="Close"
            >
              <X size={18} />
            </button>

            <div className="rec-detail__layout">
              <div className="rec-detail__art">
                {selectedRecord.coverUrl ? (
                  <img
                    src={selectedRecord.coverUrl}
                    alt={`${selectedRecord.title} by ${selectedRecord.artist}`}
                  />
                ) : (
                  <div className="rec-card__placeholder">
                    <Disc3 size={48} strokeWidth={1.1} />
                  </div>
                )}
              </div>

              <div className="rec-detail__body">
                <div className="rec-detail__overline">
                  {selectedRecord.artist}
                  {selectedRecord.releaseYear ? ` · ${selectedRecord.releaseYear}` : ''}
                  {selectedRecord.genre ? ` · ${selectedRecord.genre}` : ''}
                </div>
                <h2 className="rec-detail__title">{selectedRecord.title}</h2>

                {/* Quick Status Switcher */}
                <div className="rec-detail__status-row">
                  {(['rotation', 'archive', 'to_listen'] as RecordStatus[]).map((st) => (
                    <button
                      key={st}
                      type="button"
                      className={`rec-pill ${selectedRecord.status === st ? 'is-active' : ''}`}
                      onClick={() => handleSave({ ...selectedRecord, status: st })}
                    >
                      {RECORD_STATUS_LABELS[st]}
                    </button>
                  ))}
                  <button
                    type="button"
                    className={`rec-pill ${selectedRecord.vinyl ? 'is-active' : ''}`}
                    onClick={() =>
                      handleSave({
                        ...selectedRecord,
                        vinyl: !selectedRecord.vinyl,
                        vinylWishlist: !selectedRecord.vinyl
                          ? false
                          : selectedRecord.vinylWishlist,
                      })
                    }
                  >
                    <Disc3 size={11} /> Vinyl
                  </button>
                </div>

                {selectedRecord.moods.length > 0 && (
                  <div className="rec-detail__moods">
                    {selectedRecord.moods.map((m) => (
                      <span key={m} className="rec-tag">
                        {m}
                      </span>
                    ))}
                  </div>
                )}

                {selectedRecord.favoriteTracks && (
                  <div className="rec-detail__section">
                    <span className="rec-label">KEY TRACKS</span>
                    <p>{selectedRecord.favoriteTracks}</p>
                  </div>
                )}

                {selectedRecord.notes && (
                  <div className="rec-detail__section">
                    <span className="rec-label">NOTES</span>
                    <p>{selectedRecord.notes}</p>
                  </div>
                )}

                <div className="rec-detail__actions">
                  <a
                    href={getSpotifyUrl(selectedRecord)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rec-btn rec-btn--primary"
                  >
                    Open in Spotify <ExternalLink size={12} />
                  </a>

                  <div className="rec-detail__icon-actions">
                    <button
                      type="button"
                      className="rec-btn rec-btn--ghost"
                      onClick={() => {
                        setEditingRecord(selectedRecord);
                        setIsFormOpen(true);
                      }}
                    >
                      <Pencil size={12} /> Edit
                    </button>
                    <button
                      type="button"
                      className="rec-icon-btn rec-icon-btn--danger"
                      onClick={() => handleDelete(selectedRecord.id)}
                      aria-label="Delete record"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add / Edit Modal */}
      {isFormOpen && (
        <RecordFormModal
          initial={editingRecord}
          onClose={() => {
            setIsFormOpen(false);
            setEditingRecord(null);
          }}
          onSave={handleSave}
        />
      )}
    </div>
  );
};

const RecordFormModal: React.FC<{
  initial: RecordEntry | null;
  onClose: () => void;
  onSave: (entry: RecordEntry) => void;
}> = ({ initial, onClose, onSave }) => {
  const [lookupQuery, setLookupQuery] = useState('');
  const [lookupResults, setLookupResults] = useState<AlbumSearchResult[]>([]);
  const [searching, setSearching] = useState(false);

  const [title, setTitle] = useState(initial?.title || '');
  const [artist, setArtist] = useState(initial?.artist || '');
  const [releaseYear, setReleaseYear] = useState(
    initial?.releaseYear != null ? String(initial.releaseYear) : ''
  );
  const [genre, setGenre] = useState(initial?.genre || '');
  const [status, setStatus] = useState<RecordStatus>(initial?.status || 'archive');
  const [coverUrl, setCoverUrl] = useState(initial?.coverUrl || '');
  const [spotifyUrl, setSpotifyUrl] = useState(initial?.spotifyUrl || '');
  const [moods, setMoods] = useState<string[]>(initial?.moods || []);
  const [customMood, setCustomMood] = useState('');
  const [favoriteTracks, setFavoriteTracks] = useState(initial?.favoriteTracks || '');
  const [notes, setNotes] = useState(initial?.notes || '');
  const [vinyl, setVinyl] = useState(initial?.vinyl || false);
  const [vinylWishlist, setVinylWishlist] = useState(initial?.vinylWishlist || false);

  const handleLookup = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!lookupQuery.trim()) return;
    setSearching(true);
    try {
      const results = await searchAlbums(lookupQuery);
      setLookupResults(results);
    } finally {
      setSearching(false);
    }
  };

  const applySearchResult = (res: AlbumSearchResult) => {
    setTitle(res.title);
    setArtist(res.artist);
    setReleaseYear(res.releaseYear ? String(res.releaseYear) : '');
    setGenre(res.genre);
    setCoverUrl(res.coverUrl);
    setLookupResults([]);
  };

  const toggleMood = (m: string) => {
    setMoods((prev) => (prev.includes(m) ? prev.filter((x) => x !== m) : [...prev, m]));
  };

  const addCustomMood = () => {
    const clean = customMood.trim();
    if (!clean) return;
    if (!moods.includes(clean)) setMoods((prev) => [...prev, clean]);
    setCustomMood('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !artist.trim()) return;
    const parsedYear = releaseYear.trim() ? Number(releaseYear.trim()) : null;
    onSave({
      id: initial?.id || `rec-${Date.now()}`,
      title: title.trim(),
      artist: artist.trim(),
      releaseYear: parsedYear && !Number.isNaN(parsedYear) ? parsedYear : null,
      genre: genre.trim(),
      status,
      coverUrl: coverUrl.trim(),
      spotifyUrl: spotifyUrl.trim(),
      moods,
      favoriteTracks: favoriteTracks.trim(),
      notes: notes.trim(),
      vinyl,
      vinylWishlist,
    });
  };

  const allMoodOptions = Array.from(new Set([...MOOD_PRESETS, ...moods]));

  return (
    <div
      className="rec-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div className="rec-modal" onClick={(e) => e.stopPropagation()}>
        <div className="rec-modal__head">
          <h2 className="rec-modal__title">
            {initial ? 'Edit Record' : 'Add Record'}
          </h2>
          <button type="button" className="rec-icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        {/* Album Lookup */}
        {!initial && (
          <div className="rec-lookup">
            <label className="rec-label">SEARCH ALBUM TO AUTO-FILL</label>
            <div className="rec-lookup__row">
              <input
                type="text"
                value={lookupQuery}
                onChange={(e) => setLookupQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleLookup();
                  }
                }}
                placeholder="e.g. Fontaines D.C. Romance, Broadcast Tender Buttons…"
              />
              <button
                type="button"
                className="rec-btn rec-btn--ghost"
                onClick={() => handleLookup()}
                disabled={searching}
              >
                {searching ? <Loader2 size={13} className="spin" /> : 'Search'}
              </button>
            </div>

            {lookupResults.length > 0 && (
              <div className="rec-lookup__results">
                {lookupResults.map((res) => (
                  <button
                    key={res.collectionId}
                    type="button"
                    className="rec-lookup__item"
                    onClick={() => applySearchResult(res)}
                  >
                    {res.coverUrl && (
                      <img src={res.coverUrl} alt="" className="rec-lookup__thumb" />
                    )}
                    <div className="rec-lookup__meta">
                      <strong>{res.title}</strong>
                      <span>
                        {res.artist}
                        {res.releaseYear ? ` · ${res.releaseYear}` : ''}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        <form className="rec-form" onSubmit={handleSubmit}>
          <div className="rec-form__top">
            {coverUrl ? (
              <img src={coverUrl} alt="" className="rec-form__preview" />
            ) : (
              <div className="rec-form__preview rec-form__preview--empty">
                <Disc3 size={24} strokeWidth={1.2} />
              </div>
            )}
            <div className="rec-form__top-fields">
              <div className="rec-field">
                <label>Album Title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  required
                  placeholder="Album title"
                />
              </div>
              <div className="rec-field">
                <label>Artist</label>
                <input
                  value={artist}
                  onChange={(e) => setArtist(e.target.value)}
                  required
                  placeholder="Artist name"
                />
              </div>
            </div>
          </div>

          <div className="rec-field-row rec-field-row--3">
            <div className="rec-field">
              <label>Shelf</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as RecordStatus)}
              >
                <option value="rotation">On Rotation</option>
                <option value="archive">Listened</option>
                <option value="to_listen">To Listen</option>
              </select>
            </div>
            <div className="rec-field">
              <label>Year</label>
              <input
                type="number"
                value={releaseYear}
                onChange={(e) => setReleaseYear(e.target.value)}
                placeholder="2024"
              />
            </div>
            <div className="rec-field">
              <label>Genre</label>
              <input
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                placeholder="Post-Punk, Dream Pop…"
              />
            </div>
          </div>

          <div className="rec-field">
            <label>Mood / Occasion</label>
            <div className="rec-pill-row">
              {allMoodOptions.map((m) => (
                <button
                  key={m}
                  type="button"
                  className={`rec-pill ${moods.includes(m) ? 'is-active' : ''}`}
                  onClick={() => toggleMood(m)}
                >
                  {m}
                </button>
              ))}
            </div>
            <div className="rec-custom-mood">
              <input
                value={customMood}
                onChange={(e) => setCustomMood(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addCustomMood();
                  }
                }}
                placeholder="Add custom tag…"
              />
              <button
                type="button"
                className="rec-btn rec-btn--ghost"
                onClick={addCustomMood}
              >
                Add
              </button>
            </div>
          </div>

          <div className="rec-field">
            <label>Key Tracks (optional)</label>
            <input
              value={favoriteTracks}
              onChange={(e) => setFavoriteTracks(e.target.value)}
              placeholder="e.g. Starburster, Favourite…"
            />
          </div>

          <div className="rec-field">
            <label>Notes (optional)</label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Where you heard it, what it reminds you of…"
            />
          </div>

          <div className="rec-field-row">
            <div className="rec-field">
              <label>Cover URL (optional)</label>
              <input
                value={coverUrl}
                onChange={(e) => setCoverUrl(e.target.value)}
                placeholder="https://…"
              />
            </div>
            <div className="rec-field">
              <label>Spotify URL (optional)</label>
              <input
                value={spotifyUrl}
                onChange={(e) => setSpotifyUrl(e.target.value)}
                placeholder="Auto-links if blank"
              />
            </div>
          </div>

          <div className="rec-checkbox-row">
            <label className="rec-checkbox">
              <input
                type="checkbox"
                checked={vinyl}
                onChange={(e) => {
                  setVinyl(e.target.checked);
                  if (e.target.checked) setVinylWishlist(false);
                }}
              />
              <span>Own on Vinyl</span>
            </label>
            <label className="rec-checkbox">
              <input
                type="checkbox"
                checked={vinylWishlist}
                onChange={(e) => {
                  setVinylWishlist(e.target.checked);
                  if (e.target.checked) setVinyl(false);
                }}
              />
              <span>Vinyl Wishlist</span>
            </label>
          </div>

          <div className="rec-modal__foot">
            <button type="button" className="rec-btn rec-btn--ghost" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="rec-btn rec-btn--primary">
              Save Record
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RecordsApp;
