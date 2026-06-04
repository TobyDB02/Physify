import { useEffect } from "react";
import AlbumCard from "./AlbumCard";
import { useProgression } from "../../context/ProgressionContext";
import "../../styles/library.css";

function normaliseAlbumText(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function getAlbumId(album = {}) {
  return album.id || album.albumId || "";
}

function getAlbumTitle(album = {}) {
  return album.title || album.name || "";
}

function getAlbumArtist(album = {}) {
  return album.firstBilledArtistName || album.artistName || album.artist || "";
}

function getAlbumTrackCount(album = {}) {
  return Number(album.totalTracks || album.total_tracks || album.trackCount || album.tracks?.total || 0);
}

function getAlbumReleaseDate(album = {}) {
  return album.releaseDate || album.release_date || "";
}

function getAlbumCoverImage(album = {}) {
  return album.coverImage || album.imageUrl || album.images?.[0]?.url || "";
}

function getAlbumProgressScore(album = {}, albumProgress = {}) {
  const albumId = getAlbumId(album);
  const storedProgress = albumId ? albumProgress[albumId] : null;

  return Number(
    storedProgress?.playCount ||
    storedProgress?.plays ||
    storedProgress?.songsListened ||
    album.playCount ||
    album.plays ||
    album.songsListened ||
    0
  );
}

function getDisplayDuplicateKey(album = {}) {
  return [
    normaliseAlbumText(getAlbumTitle(album)),
    normaliseAlbumText(getAlbumArtist(album)),
    getAlbumTrackCount(album),
    getAlbumReleaseDate(album)
  ].join("::");
}

function chooseBestAlbumForDisplay(currentAlbum, nextAlbum, albumProgress = {}) {
  const currentScore = getAlbumProgressScore(currentAlbum, albumProgress);
  const nextScore = getAlbumProgressScore(nextAlbum, albumProgress);

  if (nextScore > currentScore) {
    return nextAlbum;
  }

  if (currentScore > nextScore) {
    return currentAlbum;
  }

  const currentCoverImage = getAlbumCoverImage(currentAlbum);
  const nextCoverImage = getAlbumCoverImage(nextAlbum);

  if (!currentCoverImage && nextCoverImage) {
    return nextAlbum;
  }

  return currentAlbum;
}

function getAlbumsForDisplay(albums = [], albumProgress = {}) {
  const albumGroups = new Map();

  albums.forEach((album) => {
    const duplicateKey = getDisplayDuplicateKey(album);
    const existingAlbum = albumGroups.get(duplicateKey);

    if (!existingAlbum) {
      albumGroups.set(duplicateKey, album);
      return;
    }

    albumGroups.set(duplicateKey, chooseBestAlbumForDisplay(existingAlbum, album, albumProgress));
  });

  return Array.from(albumGroups.values());
}

function AlbumGrid({
  albums = [],
  albumsPerRow = 4,
  showAlbumNames = true,
  showArtistNames = true,
  onAlbumSelect,
  onVisibleAlbumCountChange
}) {
  const { albumProgress = {} } = useProgression();
  const visibleAlbums = getAlbumsForDisplay(albums, albumProgress);

  useEffect(() => {
    if (onVisibleAlbumCountChange) {
      onVisibleAlbumCountChange(visibleAlbums.length);
    }
  }, [onVisibleAlbumCountChange, visibleAlbums.length]);

  if (albums.length === 0) {
    return (
      <div className="album-grid-empty">
        <p>No albums to display.</p>
      </div>
    );
  }

  return (
    <div
      className="album-grid"
      style={{ gridTemplateColumns: `repeat(${albumsPerRow}, minmax(0, 1fr))` }}
    >
      {visibleAlbums.map((album) => (
        <AlbumCard
          album={album}
          showAlbumName={showAlbumNames}
          showArtistName={showArtistNames}
          onSelect={onAlbumSelect}
          key={album.id}
        />
      ))}
    </div>
  );
}

export default AlbumGrid;
