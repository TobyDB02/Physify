import { useMemo, useState } from "react";
import { useLibrary } from "../context/LibraryContext.jsx";
import "../styles/library.css";
import "../styles/artistDiscography.css";

function ArtistDiscography() {
  const { artists, albums } = useLibrary();
  const [selectedArtistId, setSelectedArtistId] = useState(artists[0]?.id || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [listenFilter, setListenFilter] = useState("all");
  const [releaseTypeFilter, setReleaseTypeFilter] = useState("all");

  const selectedArtist = artists.find((artist) => artist.id === selectedArtistId) || null;

  const artistAlbums = useMemo(() => {
    if (!selectedArtist) return [];

    const normalisedQuery = searchQuery.trim().toLowerCase();

    return albums.filter((album) => {
      const matchesArtist = album.artistName === selectedArtist.name;
      const matchesSearch =
        !normalisedQuery ||
        album.title.toLowerCase().includes(normalisedQuery) ||
        album.songs.some((song) => song.title.toLowerCase().includes(normalisedQuery));
      const matchesListenFilter =
        listenFilter === "all" ||
        (listenFilter === "listened" && album.listened) ||
        (listenFilter === "unlistened" && !album.listened);

      return matchesArtist && matchesSearch && matchesListenFilter;
    });
  }, [albums, selectedArtist, searchQuery, listenFilter]);

  const totalSongs = artistAlbums.reduce((total, album) => total + album.songs.length, 0);
  const listenedSongs = artistAlbums.reduce(
    (total, album) => total + album.songs.filter((song) => song.playCount > 0).length,
    0
  );
  const completedAlbums = artistAlbums.filter((album) => album.completionPercentage === 100).length;

  return (
    <main className="page artist-discography-page">
      <section className="page-header">
        <p className="eyebrow-text">Discography completion</p>
        <h1>Artist Discography</h1>
        <p>
          View an artist's Spotify discography, track what you have listened to and filter out completed releases.
        </p>
      </section>

      <section className="library-controls" aria-label="Artist selector">
        <select
          className="library-select"
          aria-label="Choose artist"
          value={selectedArtistId}
          onChange={(event) => setSelectedArtistId(event.target.value)}
        >
          {artists.map((artist) => (
            <option value={artist.id} key={artist.id}>
              {artist.name}
            </option>
          ))}
        </select>
      </section>

      <section className="artist-progress-summary" aria-label="Artist progress summary">
        <article className="feature-card">
          <h3>Artist</h3>
          <p>{selectedArtist?.name || "No artist selected"}</p>
        </article>

        <article className="feature-card">
          <h3>Discography Listened</h3>
          <p>{selectedArtist?.discographyCompletion || 0}%</p>
        </article>

        <article className="feature-card">
          <h3>Albums Completed</h3>
          <p>{completedAlbums} / {artistAlbums.length}</p>
        </article>

        <article className="feature-card">
          <h3>Songs Heard</h3>
          <p>{listenedSongs} / {totalSongs}</p>
        </article>
      </section>

      <section className="library-controls" aria-label="Discography filters">
        <input
          className="library-search"
          type="search"
          placeholder="Search this discography"
          aria-label="Search artist discography"
          value={searchQuery}
          onChange={(event) => setSearchQuery(event.target.value)}
        />

        <select
          className="library-select"
          aria-label="Filter discography"
          value={listenFilter}
          onChange={(event) => setListenFilter(event.target.value)}
        >
          <option value="all">Show all releases</option>
          <option value="listened">Only listened</option>
          <option value="unlistened">Only unlistened</option>
        </select>

        <select
          className="library-select"
          aria-label="Release type filter"
          value={releaseTypeFilter}
          onChange={(event) => setReleaseTypeFilter(event.target.value)}
        >
          <option value="all">Albums, EPs and singles</option>
          <option value="albums">Albums only</option>
          <option value="eps">EPs only</option>
          <option value="singles">Singles only</option>
        </select>
      </section>

      <section className="artist-discography-section">
        <h2>Releases</h2>

        {artistAlbums.length === 0 ? (
          <p>No releases match these filters.</p>
        ) : (
          <div className="album-placeholder-grid">
            {artistAlbums.map((album) => (
              <article
                className={album.listened ? "album-placeholder-card" : "album-placeholder-card unlistened"}
                key={album.id}
              >
                <div className="album-cover-placeholder">
                  {album.coverImage ? (
                    <img src={album.coverImage} alt={`${album.title} cover`} />
                  ) : (
                    "Cover"
                  )}
                </div>
                <h3>{album.title}</h3>
                <p>{album.genre}</p>
                <p>Completion: {album.completionPercentage}%</p>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

export default ArtistDiscography;
