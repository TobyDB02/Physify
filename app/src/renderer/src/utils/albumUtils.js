export function normaliseAlbumText(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[“”]/g, '"')
    .replace(/[‘’]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

export function getAlbumId(album = {}) {
  return album.id || album.albumId || "";
}

export function getAlbumTitle(album = {}) {
  return album.title || album.name || "";
}

export function getAlbumArtist(album = {}) {
  return album.firstBilledArtistName || album.artistName || album.artist || "";
}

export function getAlbumTrackCount(album = {}) {
  return Number(album.totalTracks || album.total_tracks || album.trackCount || album.tracks?.total || 0);
}

export function getAlbumReleaseDate(album = {}) {
  return album.releaseDate || album.release_date || "";
}

export function getAlbumCoverImage(album = {}) {
  return album.coverImage || album.imageUrl || album.images?.[0]?.url || "";
}

export function getAlbumProgressScore(album = {}, albumProgress = {}) {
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

export function getAlbumCompletionPercentage(album = {}, albumProgress = {}) {
  const totalTracks = getAlbumTrackCount(album);
  const progressScore = getAlbumProgressScore(album, albumProgress);

  if (totalTracks <= 0) {
    return Number(album.completionPercentage) || 0;
  }

  return Math.min(Math.round((progressScore / totalTracks) * 100), 100);
}

export function getDisplayDuplicateKey(album = {}) {
  return [
    normaliseAlbumText(getAlbumTitle(album)),
    normaliseAlbumText(getAlbumArtist(album)),
    getAlbumTrackCount(album),
    getAlbumReleaseDate(album)
  ].join("::");
}

export function chooseBestAlbumForDisplay(currentAlbum, nextAlbum, albumProgress = {}) {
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

export function getAlbumsForDisplay(albums = [], albumProgress = {}) {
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
