import { useEffect, useMemo, useRef, useState } from "react";
import AlbumCard from "./AlbumCard";
import { useProgression } from "../../context/ProgressionContext";
import { getAlbumsForDisplay, getAlbumId } from "../../utils/albumUtils.js";
import "../../styles/library.css";

const INITIAL_RENDERED_ALBUMS = 60;
const RENDERED_ALBUM_BATCH_SIZE = 40;

function AlbumGrid({
  albums = [],
  albumsPerRow = 4,
  showAlbumNames = true,
  showArtistNames = true,
  onAlbumSelect,
  onVisibleAlbumCountChange
}) {
  const { albumProgress = {} } = useProgression();
  const loadMoreRef = useRef(null);
  const [renderedAlbumCount, setRenderedAlbumCount] = useState(INITIAL_RENDERED_ALBUMS);
  const visibleAlbums = useMemo(() => {
    return getAlbumsForDisplay(albums, albumProgress);
  }, [albums, albumProgress]);
  const renderedAlbums = useMemo(() => {
    return visibleAlbums.slice(0, renderedAlbumCount);
  }, [renderedAlbumCount, visibleAlbums]);

  useEffect(() => {
    if (onVisibleAlbumCountChange) {
      onVisibleAlbumCountChange(visibleAlbums.length);
    }
  }, [onVisibleAlbumCountChange, visibleAlbums.length]);

  useEffect(() => {
    setRenderedAlbumCount(INITIAL_RENDERED_ALBUMS);
  }, [albums, albumProgress]);

  useEffect(() => {
    const loadMoreElement = loadMoreRef.current;

    if (!loadMoreElement || renderedAlbumCount >= visibleAlbums.length) {
      return undefined;
    }

    const observer = new IntersectionObserver((entries) => {
      const [entry] = entries;

      if (!entry.isIntersecting) {
        return;
      }

      setRenderedAlbumCount((currentCount) => {
        return Math.min(currentCount + RENDERED_ALBUM_BATCH_SIZE, visibleAlbums.length);
      });
    }, {
      root: null,
      rootMargin: "600px 0px",
      threshold: 0
    });

    observer.observe(loadMoreElement);

    return () => {
      observer.disconnect();
    };
  }, [renderedAlbumCount, visibleAlbums.length]);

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
      {renderedAlbums.map((album) => (
        <AlbumCard
          album={album}
          showAlbumName={showAlbumNames}
          showArtistName={showArtistNames}
          onSelect={onAlbumSelect}
          key={getAlbumId(album)}
        />
      ))}
      {renderedAlbumCount < visibleAlbums.length && (
        <div className="album-grid-load-more" ref={loadMoreRef} aria-hidden="true" />
      )}
    </div>
  );
}

export default AlbumGrid;
