import { useMemo, useState } from "react";
import { useLibrary } from "../../context/LibraryContext.jsx";
import "../../styles/library.css";

const ALBUMS_PER_RING = 5;
const CHILD_BUBBLES_PER_TIER = 18;

function shuffleAlbums(albums) {
  return [...albums].sort(() => Math.random() - 0.5);
}

function normaliseGenreKey(value = "") {
  return String(value).toLowerCase().replace(/[^a-z]/g, "");
}

function getAlbumGenres(album = {}) {
  return Array.isArray(album.genres) && album.genres.length > 0
    ? album.genres.map(normaliseGenreKey).filter(Boolean)
    : [album.genre].map(normaliseGenreKey).filter(Boolean);
}

function getGenreChildren(genreNode = {}) {
  return genreNode?.children || {};
}

function collectGenreAndDescendantKeys(genreKey, genreNode = {}) {
  const genreKeys = new Set([normaliseGenreKey(genreKey)]);

  Object.entries(getGenreChildren(genreNode)).forEach(([childKey, childNode]) => {
    collectGenreAndDescendantKeys(childKey, childNode).forEach((descendantKey) => {
      genreKeys.add(descendantKey);
    });
  });

  return genreKeys;
}

function buildGenreNodeList(tree = {}, tier = 1, parentPathKey = null) {
  return Object.entries(tree).flatMap(([genreKey, genreNode]) => {
    const normalisedKey = normaliseGenreKey(genreKey);
    const children = getGenreChildren(genreNode);
    const pathKey = parentPathKey ? `${parentPathKey}__${normalisedKey}` : normalisedKey;
    const currentNode = {
      key: genreKey,
      normalisedKey,
      pathKey,
      parentPathKey,
      tier,
      name: genreNode.name || genreKey,
      node: genreNode,
      hasChildren: Object.keys(children).length > 0
    };

    return [currentNode, ...buildGenreNodeList(children, tier + 1, pathKey)];
  });
}

function getSelectedGenreLabel(genreNodes = [], selectedPathKey = "") {
  const selectedGenre = genreNodes.find((genre) => genre.pathKey === selectedPathKey);

  return selectedGenre?.name || selectedPathKey;
}

function getAlbumCountForGenre(albums = [], genreKey = "", genreNode = {}) {
  const acceptedGenreKeys = collectGenreAndDescendantKeys(genreKey, genreNode);

  return albums.filter((album) => {
    return getAlbumGenres(album).some((albumGenre) => acceptedGenreKeys.has(albumGenre));
  }).length;
}

function getChildBubblePosition(index, totalChildren, tier) {
  const angle = totalChildren <= 1
    ? -90
    : -135 + ((270 / Math.max(totalChildren - 1, 1)) * index);
  const radius = 280 + ((index % 3) * 18);

  return {
    "--bubble-angle": `${angle}deg`,
    "--bubble-radius": `${radius}px`,
    "--bubble-delay": `${index * 45}ms`
  };
}

function getAlbumPosition(index, totalAlbums) {
  const safeTotalAlbums = Math.max(totalAlbums, 1);
  const angle = -90 + ((360 / safeTotalAlbums) * index);
  const radius = safeTotalAlbums <= 3 ? 135 : 150;

  return {
    "--album-angle": `${angle}deg`,
    "--album-radius": `${radius}px`,
    "--album-delay": `${index * 55}ms`
  };
}

function GenreFlow({ albums = [], onAlbumSelect }) {
  const { genreTree = {} } = useLibrary();
  const [selectedPath, setSelectedPath] = useState([]);
  const [visibleAlbumsByGenre, setVisibleAlbumsByGenre] = useState({});
  const [usedAlbumIdsByGenre, setUsedAlbumIdsByGenre] = useState({});

  const hasGenreTree = Object.keys(genreTree || {}).length > 0;
  const currentPathKey = selectedPath[selectedPath.length - 1] || null;

  const genreNodes = useMemo(() => {
    return buildGenreNodeList(genreTree);
  }, [genreTree]);

  const genreNodesWithAlbumCounts = useMemo(() => {
    return genreNodes.map((genre) => ({
      ...genre,
      albumCount: getAlbumCountForGenre(albums, genre.key, genre.node)
    }));
  }, [albums, genreNodes]);

  const visibleGenreNodes = useMemo(() => {
    if (selectedPath.length === 0) {
      return genreNodesWithAlbumCounts
        .filter((genre) => genre.tier === 1)
        .filter((genre) => genre.albumCount > 0);
    }

    return selectedPath
      .map((pathKey) => {
        return genreNodesWithAlbumCounts.find((genre) => genre.pathKey === pathKey);
      })
      .filter(Boolean)
      .filter((genre) => genre.albumCount > 0);
  }, [genreNodesWithAlbumCounts, selectedPath]);

  function getAlbumsForGenre(genre, previousUsedIds = []) {
    if (!genre) {
      return [];
    }

    const acceptedGenreKeys = collectGenreAndDescendantKeys(genre.key, genre.node);
    const matchingAlbums = albums.filter((album) => {
      return getAlbumGenres(album).some((albumGenre) => acceptedGenreKeys.has(albumGenre));
    });
    let unusedAlbums = matchingAlbums.filter((album) => !previousUsedIds.includes(album.id));

    if (unusedAlbums.length === 0) {
      unusedAlbums = matchingAlbums;
    }

    return shuffleAlbums(unusedAlbums).slice(0, ALBUMS_PER_RING);
  }

  function keepAlbumsForPath(previousValue, nextPath, nextPathKey, nextAlbums = []) {
    const nextValue = {};

    nextPath.forEach((pathKey) => {
      if (previousValue[pathKey]) {
        nextValue[pathKey] = previousValue[pathKey];
      }
    });

    if (nextPathKey) {
      nextValue[nextPathKey] = nextAlbums;
    }

    return nextValue;
  }

  function handleGenreSelect(pathKey) {
    const selectedIndex = selectedPath.indexOf(pathKey);
    const isAlreadyCurrentGenre = currentPathKey === pathKey;
    const selectedGenreNode = genreNodesWithAlbumCounts.find((genre) => {
      return genre.pathKey === pathKey;
    });

    if (isAlreadyCurrentGenre) {
      setSelectedPath(selectedPath.slice(0, -1));
      setVisibleAlbumsByGenre({});
      return;
    }

    const previousUsedIds = usedAlbumIdsByGenre[pathKey] || [];
    const nextAlbums = getAlbumsForGenre(selectedGenreNode, previousUsedIds);
    const parentPathKey = selectedGenreNode?.parentPathKey || null;
    const parentIndex = parentPathKey ? selectedPath.indexOf(parentPathKey) : -1;
    const nextPath = selectedIndex >= 0
      ? selectedPath.slice(0, selectedIndex + 1)
      : parentIndex >= 0
        ? [...selectedPath.slice(0, parentIndex + 1), pathKey]
        : [pathKey];

    setSelectedPath(nextPath);
    setVisibleAlbumsByGenre({
      [pathKey]: nextAlbums
    });
    setUsedAlbumIdsByGenre((previousValue) => ({
      ...previousValue,
      [pathKey]: [...previousUsedIds, ...nextAlbums.map((album) => album.id)]
    }));
  }


  function resetGenreFlow() {
    setSelectedPath([]);
    setVisibleAlbumsByGenre({});
  }

  function refreshGenreRing(pathKey) {
    const selectedGenreNode = genreNodesWithAlbumCounts.find((genre) => {
      return genre.pathKey === pathKey;
    });
    const previousUsedIds = usedAlbumIdsByGenre[pathKey] || [];
    const nextAlbums = getAlbumsForGenre(selectedGenreNode, previousUsedIds);

    setVisibleAlbumsByGenre((previousValue) => ({
      ...previousValue,
      [pathKey]: nextAlbums
    }));
    setUsedAlbumIdsByGenre((previousValue) => ({
      ...previousValue,
      [pathKey]: [...previousUsedIds, ...nextAlbums.map((album) => album.id)]
    }));
  }

  if (!hasGenreTree) {
    return (
      <section className="genre-flow-empty">
        <p>Genre tree is not loaded yet.</p>
      </section>
    );
  }

  if (visibleGenreNodes.length === 0) {
    return (
      <section className="genre-flow-empty">
        <p>No genres found in your library.</p>
      </section>
    );
  }

  return (
    <section className="genre-flow" aria-label="Genre flow">
      {selectedPath.length > 0 && (
        <div className="genre-flow-path" aria-label="Selected genre path">
          <button type="button" onClick={resetGenreFlow}>All genres</button>

          {selectedPath.map((pathKey) => (
            <span key={pathKey}>/ {getSelectedGenreLabel(genreNodesWithAlbumCounts, pathKey)}</span>
          ))}

        </div>
      )}

      <div className="genre-bubble-field genre-bubble-field--map">
        {visibleGenreNodes.map((genre, pathIndex) => {
          const isInSelectedPath = selectedPath.includes(genre.pathKey);
          const isCurrent = currentPathKey === genre.pathKey;
          const childGenreNodes = genreNodesWithAlbumCounts.filter((childGenre) => {
            return childGenre.parentPathKey === genre.pathKey &&
              childGenre.albumCount > 0 &&
              !selectedPath.includes(childGenre.pathKey);
          });
          const visibleAlbums = visibleAlbumsByGenre[genre.pathKey] || [];
          const childRenderLimit = Math.min(childGenreNodes.length, CHILD_BUBBLES_PER_TIER);

          return (
            <div
              className={`genre-cluster genre-cluster--tier-${Math.min(genre.tier, 4)}${isInSelectedPath ? " in-path" : ""}${isCurrent ? " selected current" : ""}`}
              style={{ "--path-index": pathIndex }}
              key={genre.pathKey}
            >
              <button
                className={`genre-bubble genre-bubble--tier-${Math.min(genre.tier, 4)}${isInSelectedPath ? " in-path" : ""}${isCurrent ? " selected" : ""}`}
                type="button"
                onClick={() => handleGenreSelect(genre.pathKey)}
              >
                <span>{genre.name}</span>
                <small>{genre.albumCount} albums{genre.hasChildren ? " · has subgenres" : ""}</small>
              </button>

              {isCurrent && visibleAlbums.length > 0 && (
                <div className="genre-ring genre-ring--albums" aria-label={`${genre.name} album ring`}>
                  {visibleAlbums.map((album, index) => (
                    <button
                      className="genre-ring-album"
                      type="button"
                      style={getAlbumPosition(index, visibleAlbums.length + 1)}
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
                    style={getAlbumPosition(visibleAlbums.length, visibleAlbums.length + 1)}
                    onClick={() => refreshGenreRing(genre.pathKey)}
                    aria-label={`Show more ${genre.name} albums`}
                  >
                    +
                  </button>
                </div>
              )}

              {isCurrent && childGenreNodes.slice(0, childRenderLimit).map((childGenre, index) => (
                <button
                  className={`genre-child-bubble genre-child-bubble--tier-${Math.min(childGenre.tier, 4)}`}
                  type="button"
                  style={getChildBubblePosition(index, childRenderLimit, childGenre.tier)}
                  onClick={() => handleGenreSelect(childGenre.pathKey)}
                  key={childGenre.pathKey}
                >
                  <span>{childGenre.name}</span>
                  <small>{childGenre.albumCount} albums</small>
                </button>
              ))}
            </div>
          );
        })}
      </div>
    </section>
  );
}

export default GenreFlow;