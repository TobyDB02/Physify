

import { useMemo, useState } from "react";
import "../../styles/library.css";

const ALBUMS_PER_RING = 5;

function shuffleAlbums(albums) {
  return [...albums].sort(() => Math.random() - 0.5);
}

function GenreFlow({ albums = [], onAlbumSelect }) {
  const [selectedGenre, setSelectedGenre] = useState(null);
  const [visibleAlbums, setVisibleAlbums] = useState([]);
  const [usedAlbumIdsByGenre, setUsedAlbumIdsByGenre] = useState({});

  const genres = useMemo(() => {
    const genreMap = new Map();

    albums.forEach((album) => {
      if (!album.genre) return;

      if (!genreMap.has(album.genre)) {
        genreMap.set(album.genre, []);
      }

      genreMap.get(album.genre).push(album);
    });

    return Array.from(genreMap.entries()).map(([name, genreAlbums]) => ({
      name,
      albums: genreAlbums
    }));
  }, [albums]);

  function getRandomAlbumsForGenre(genreName, previousUsedIds = []) {
    const genreAlbums = albums.filter((album) => album.genre === genreName);
    const unusedAlbums = genreAlbums.filter((album) => !previousUsedIds.includes(album.id));

    const availableAlbums = unusedAlbums.length >= ALBUMS_PER_RING ? unusedAlbums : genreAlbums;
    const nextAlbums = shuffleAlbums(availableAlbums).slice(0, ALBUMS_PER_RING);

    return nextAlbums;
  }

  function handleGenreSelect(genreName) {
    if (selectedGenre === genreName) {
      setSelectedGenre(null);
      setVisibleAlbums([]);
      return;
    }

    const previousUsedIds = usedAlbumIdsByGenre[genreName] || [];
    const nextAlbums = getRandomAlbumsForGenre(genreName, previousUsedIds);

    setSelectedGenre(genreName);
    setVisibleAlbums(nextAlbums);
    setUsedAlbumIdsByGenre((previousValue) => ({
      ...previousValue,
      [genreName]: [...previousUsedIds, ...nextAlbums.map((album) => album.id)]
    }));
  }

  function refreshGenreRing() {
    if (!selectedGenre) return;

    const previousUsedIds = usedAlbumIdsByGenre[selectedGenre] || [];
    const nextAlbums = getRandomAlbumsForGenre(selectedGenre, previousUsedIds);

    setVisibleAlbums(nextAlbums);
    setUsedAlbumIdsByGenre((previousValue) => ({
      ...previousValue,
      [selectedGenre]: [...previousUsedIds, ...nextAlbums.map((album) => album.id)]
    }));
  }

  if (genres.length === 0) {
    return (
      <section className="genre-flow-empty">
        <p>No genres found in your library.</p>
      </section>
    );
  }

  return (
    <section className="genre-flow" aria-label="Genre flow">
      <div className="genre-bubble-field">
        {genres.map((genre) => {
          const isSelected = selectedGenre === genre.name;

          return (
            <div className={isSelected ? "genre-cluster selected" : "genre-cluster"} key={genre.name}>
              <button
                className={isSelected ? "genre-bubble selected" : "genre-bubble"}
                type="button"
                onClick={() => handleGenreSelect(genre.name)}
              >
                <span>{genre.name}</span>
                <small>{genre.albums.length} albums</small>
              </button>

              {isSelected && (
                <div className="genre-ring" aria-label={`${genre.name} album ring`}>
                  {visibleAlbums.map((album, index) => (
                    <button
                      className="genre-ring-album"
                      type="button"
                      style={{ "--ring-index": index }}
                      onClick={() => onAlbumSelect?.(album)}
                      key={album.id}
                    >
                      <div className="genre-ring-cover">
                        {album.coverImage ? (
                          <img src={album.coverImage} alt={`${album.title} cover`} />
                        ) : (
                          <span>{album.title.slice(0, 2).toUpperCase()}</span>
                        )}
                      </div>

                      <div className="genre-ring-label">
                        <strong>{album.title}</strong>
                        <span>{album.artistName}</span>
                      </div>
                    </button>
                  ))}

                  <button
                    className="genre-ring-refresh"
                    type="button"
                    style={{ "--ring-index": visibleAlbums.length }}
                    onClick={refreshGenreRing}
                    aria-label={`Show more ${genre.name} albums`}
                  >
                    +
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default GenreFlow;