import { useEffect, useMemo, useState } from "react";
import { useLibrary } from "../context/LibraryContext.jsx";
import { usePlayer } from "../context/PlayerContext.jsx";
import "../styles/library.css";
import "../styles/artistDiscography.css";

function getFirstBilledArtistName(artistName = "") {
  return String(artistName)
    .split(/,| & | feat\.? | ft\.? | featuring /i)[0]
    .trim();
}

function getArtistImageUrl(artist = {}) {
  return artist.imageUrl ||
    artist.artistImageUrl ||
    artist.images?.[0]?.url ||
    artist.images?.[1]?.url ||
    "";
}

function ArtistDiscography() {
  const { artists, albums } = useLibrary();
  const { currentTrack } = usePlayer();
  const [selectedArtistId, setSelectedArtistId] = useState(artists[0]?.id || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [listenFilter, setListenFilter] = useState("all");
  const [releaseTypeFilter, setReleaseTypeFilter] = useState("all");

  const currentlyPlayingArtistName = getFirstBilledArtistName(
    currentTrack?.firstBilledArtistName || currentTrack?.primaryArtistName || currentTrack?.artist || currentTrack?.artistName
  );

  useEffect(() => {
    if (!currentlyPlayingArtistName || artists.length === 0) return;

    const matchingArtist = artists.find((artist) => {
      return artist.name === currentlyPlayingArtistName ||
        artist.id === currentTrack?.firstBilledArtistId ||
        artist.id === currentTrack?.artistId;
    });

    if (matchingArtist) {
      setSelectedArtistId(matchingArtist.id);
    }
  }, [artists, currentlyPlayingArtistName, currentTrack?.firstBilledArtistId, currentTrack?.artistId]);

  useEffect(() => {
    if (selectedArtistId || artists.length === 0) return;
    setSelectedArtistId(artists[0].id);
  }, [artists, selectedArtistId]);

  const selectedArtist = artists.find((artist) => artist.id === selectedArtistId) || null;
  const selectedArtistImageUrl = getArtistImageUrl(selectedArtist);

  const artistAlbums = useMemo(() => {
    if (!selectedArtist) return [];

    const normalisedQuery = searchQuery.trim().toLowerCase();

    return albums.filter((album) => {
      const albumArtistId = album.firstBilledArtistId || album.artistId;
      const albumArtistName = album.firstBilledArtistName || album.artistName;
      const matchesArtist = albumArtistId === selectedArtist.id || albumArtistName === selectedArtist.name;
      const matchesSearch =
        !normalisedQuery ||
        (album.title || "").toLowerCase().includes(normalisedQuery) ||
        (album.songs || []).some((song) => (song.title || "").toLowerCase().includes(normalisedQuery));
      const matchesListenFilter =
        listenFilter === "all" ||
        (listenFilter === "listened" && album.listened) ||
        (listenFilter === "unlistened" && !album.listened);
      const albumType = String(album.type || album.albumType || album.album_group || "album").toLowerCase();
      const matchesReleaseType =
        releaseTypeFilter === "all" ||
        (releaseTypeFilter === "albums" && albumType === "album") ||
        (releaseTypeFilter === "eps" && (albumType === "ep" || albumType === "single" && Number(album.totalTracks) > 3)) ||
        (releaseTypeFilter === "singles" && albumType === "single" && Number(album.totalTracks) <= 3);

      return matchesArtist && matchesSearch && matchesListenFilter && matchesReleaseType;
    });
  }, [albums, selectedArtist, searchQuery, listenFilter, releaseTypeFilter]);

  const totalSongs = artistAlbums.reduce((total, album) => total + (Number(album.totalTracks) || album.songs?.length || 0), 0);
  const listenedSongs = artistAlbums.reduce(
    (total, album) => total + (album.songs || []).filter((song) => Number(song.playCount) > 0).length,
    0
  );
  const completedAlbums = artistAlbums.filter((album) => Number(album.completionPercentage) === 100).length;

  return (
    <main className="page artist-discography-page">
      <section className="page-header">
        <p className="eyebrow-text">Discography completion</p>
        <h1>Artist Discography</h1>
        <p>
          View the currently playing artist's Spotify discography, track what you have listened to and filter out completed releases.
        </p>
      </section>

      <section className="library-controls" aria-label="Artist selector">
        <p className="library-helper-text">
          Currently showing: {selectedArtist?.name || currentlyPlayingArtistName || "No artist selected"}
        </p>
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

      <section
        className={`artist-discography-hero${selectedArtistImageUrl ? " artist-discography-hero--has-image" : ""}`}
        style={selectedArtistImageUrl ? { backgroundImage: `url(${selectedArtistImageUrl})` } : undefined}
        aria-label="Artist progress summary"
      >
        <div className="artist-discography-hero__overlay">
          <div className="artist-discography-hero__content">
            <p className="eyebrow-text">Current artist</p>
            <h2>{selectedArtist?.name || "No artist selected"}</h2>
            <p>
              {selectedArtistImageUrl
                ? "Artist image loaded from stored artist metadata."
                : "No artist image is saved for this artist yet."}
            </p>
          </div>

          <div className="artist-discography-hero__stats">
            <article>
              <h3>Discography Listened</h3>
              <p>{selectedArtist?.discographyCompletion || 0}%</p>
            </article>

            <article>
              <h3>Albums Completed</h3>
              <p>{completedAlbums} / {artistAlbums.length}</p>
            </article>

            <article>
              <h3>Songs Heard</h3>
              <p>{listenedSongs} / {totalSongs}</p>
            </article>
          </div>
        </div>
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
