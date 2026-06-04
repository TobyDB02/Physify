import { useEffect, useMemo, useRef, useState } from "react";
import "../../styles/library.css";

const MAX_VISIBLE_COVERS = 21;
const COVER_ITEM_WIDTH = 204;
const OVERSCAN_COVERS = 4;

function clampIndex(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function CoverFlow({ albums = [], selectedAlbumId = null, onAlbumSelect }) {
  const flowRef = useRef(null);
  const [windowStartIndex, setWindowStartIndex] = useState(0);

  const maxWindowStartIndex = Math.max(albums.length - MAX_VISIBLE_COVERS, 0);

  useEffect(() => {
    setWindowStartIndex((previousIndex) => {
      return clampIndex(previousIndex, 0, maxWindowStartIndex);
    });
  }, [maxWindowStartIndex]);

  useEffect(() => {
    if (!selectedAlbumId || albums.length <= MAX_VISIBLE_COVERS) return;

    const selectedIndex = albums.findIndex((album) => album.id === selectedAlbumId);
    if (selectedIndex < 0) return;

    const halfWindow = Math.floor(MAX_VISIBLE_COVERS / 2);
    const nextStartIndex = clampIndex(selectedIndex - halfWindow, 0, maxWindowStartIndex);

    setWindowStartIndex(nextStartIndex);

    requestAnimationFrame(() => {
      if (!flowRef.current) return;
      flowRef.current.scrollLeft = nextStartIndex * COVER_ITEM_WIDTH;
    });
  }, [albums, maxWindowStartIndex, selectedAlbumId]);

  const visibleWindow = useMemo(() => {
    if (albums.length <= MAX_VISIBLE_COVERS) {
      return {
        albums: albums.map((album, index) => ({ album, realIndex: index })),
        startIndex: 0,
        endIndex: albums.length,
        beforeWidth: 0,
        afterWidth: 0
      };
    }

    const startIndex = clampIndex(windowStartIndex - OVERSCAN_COVERS, 0, maxWindowStartIndex);
    const endIndex = Math.min(startIndex + MAX_VISIBLE_COVERS + OVERSCAN_COVERS * 2, albums.length);

    return {
      albums: albums.slice(startIndex, endIndex).map((album, index) => ({
        album,
        realIndex: startIndex + index
      })),
      startIndex,
      endIndex,
      beforeWidth: startIndex * COVER_ITEM_WIDTH,
      afterWidth: Math.max(albums.length - endIndex, 0) * COVER_ITEM_WIDTH
    };
  }, [albums, maxWindowStartIndex, windowStartIndex]);

  function handleScroll(event) {
    if (albums.length <= MAX_VISIBLE_COVERS) return;

    const nextStartIndex = clampIndex(
      Math.floor(event.currentTarget.scrollLeft / COVER_ITEM_WIDTH),
      0,
      maxWindowStartIndex
    );

    setWindowStartIndex((previousIndex) => {
      return previousIndex === nextStartIndex ? previousIndex : nextStartIndex;
    });
  }

  if (albums.length === 0) {
    return (
      <section className="cover-flow-empty">
        <p>No albums available for cover flow.</p>
      </section>
    );
  }

  return (
    <section
      className="cover-flow"
      aria-label="Album cover flow"
      onScroll={handleScroll}
      ref={flowRef}
    >
      {visibleWindow.beforeWidth > 0 && (
        <div
          className="cover-flow-spacer"
          style={{ flexBasis: `${visibleWindow.beforeWidth}px` }}
          aria-hidden="true"
        />
      )}

      {visibleWindow.albums.map(({ album, realIndex }) => {
        const isSelected = selectedAlbumId === album.id;
        const centreIndex = windowStartIndex + Math.floor(MAX_VISIBLE_COVERS / 2);
        const offset = realIndex - centreIndex;

        return (
          <button
            className={isSelected ? "cover-flow-item selected" : "cover-flow-item"}
            type="button"
            style={{ "--cover-offset": offset }}
            onClick={() => onAlbumSelect?.(album)}
            key={album.id}
          >
            <div className="cover-flow-cover">
              {album.coverImage ? (
                <img
                  src={album.coverImage}
                  alt={`${album.title} cover`}
                  loading="lazy"
                  decoding="async"
                />
              ) : (
                <span>{album.title.slice(0, 2).toUpperCase()}</span>
              )}
            </div>

            <div className="cover-flow-info">
              <h3>{album.title}</h3>
              <p>{album.artistName}</p>
            </div>
          </button>
        );
      })}

      {visibleWindow.afterWidth > 0 && (
        <div
          className="cover-flow-spacer"
          style={{ flexBasis: `${visibleWindow.afterWidth}px` }}
          aria-hidden="true"
        />
      )}
    </section>
  );
}

export default CoverFlow;