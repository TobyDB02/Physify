import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProgression } from "../../context/ProgressionContext";
import {
  getAlbumCompletionPercentage,
  getAlbumId,
  getAlbumsForDisplay
} from "../../utils/albumUtils.js";
import "../../styles/library.css";

const MAX_VISIBLE_COVERS = 21;
const COVER_ITEM_WIDTH = 204;
const OVERSCAN_COVERS = 4;

function clampIndex(value, min, max) {
  return Math.max(min, Math.min(value, max));
}

function CoverFlow({ albums = [], selectedAlbumId = null, onAlbumSelect }) {
  const flowRef = useRef(null);
  const navigate = useNavigate();

  const [windowStartIndex, setWindowStartIndex] = useState(0);
  const { albumProgress = {} } = useProgression();
  const visibleAlbums = useMemo(() => {
    return getAlbumsForDisplay(albums, albumProgress);
  }, [albums, albumProgress]);

  const maxWindowStartIndex = Math.max(visibleAlbums.length - MAX_VISIBLE_COVERS, 0);

  useEffect(() => {
    setWindowStartIndex((previousIndex) => {
      return clampIndex(previousIndex, 0, maxWindowStartIndex);
    });
  }, [maxWindowStartIndex]);

  useEffect(() => {
    if (!selectedAlbumId || visibleAlbums.length <= MAX_VISIBLE_COVERS) return;

    const selectedIndex = visibleAlbums.findIndex((album) => getAlbumId(album) === selectedAlbumId);
    if (selectedIndex < 0) return;

    const halfWindow = Math.floor(MAX_VISIBLE_COVERS / 2);
    const nextStartIndex = clampIndex(selectedIndex - halfWindow, 0, maxWindowStartIndex);

    setWindowStartIndex(nextStartIndex);

    requestAnimationFrame(() => {
      if (!flowRef.current) return;
      flowRef.current.scrollLeft = nextStartIndex * COVER_ITEM_WIDTH;
    });
  }, [visibleAlbums, maxWindowStartIndex, selectedAlbumId]);

  const visibleWindow = useMemo(() => {
    if (visibleAlbums.length <= MAX_VISIBLE_COVERS) {
      return {
        albums: visibleAlbums.map((album, index) => ({ album, realIndex: index })),
        startIndex: 0,
        endIndex: visibleAlbums.length,
        beforeWidth: 0,
        afterWidth: 0
      };
    }

    const startIndex = clampIndex(windowStartIndex - OVERSCAN_COVERS, 0, maxWindowStartIndex);
    const endIndex = Math.min(startIndex + MAX_VISIBLE_COVERS + OVERSCAN_COVERS * 2, visibleAlbums.length);

    return {
      albums: visibleAlbums.slice(startIndex, endIndex).map((album, index) => ({
        album,
        realIndex: startIndex + index
      })),
      startIndex,
      endIndex,
      beforeWidth: startIndex * COVER_ITEM_WIDTH,
      afterWidth: Math.max(visibleAlbums.length - endIndex, 0) * COVER_ITEM_WIDTH
    };
  }, [visibleAlbums, maxWindowStartIndex, windowStartIndex]);

  function handleScroll(event) {
    if (visibleAlbums.length <= MAX_VISIBLE_COVERS) return;

    const nextStartIndex = clampIndex(
      Math.floor(event.currentTarget.scrollLeft / COVER_ITEM_WIDTH),
      0,
      maxWindowStartIndex
    );

    setWindowStartIndex((previousIndex) => {
      return previousIndex === nextStartIndex ? previousIndex : nextStartIndex;
    });
  }

  function handleAlbumSelect(album) {
    if (onAlbumSelect) {
      onAlbumSelect(album);
    }

    const albumId = getAlbumId(album);

    if (!albumId) {
      return;
    }

    navigate(`/albums/${encodeURIComponent(albumId)}`);
  }

  if (visibleAlbums.length === 0) {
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
        const albumId = getAlbumId(album);
        const completionPercentage = getAlbumCompletionPercentage(album, albumProgress);
        const isSelected = selectedAlbumId === albumId;
        const centreIndex = windowStartIndex + Math.floor(MAX_VISIBLE_COVERS / 2);
        const offset = realIndex - centreIndex;

        return (
          <button
            className={isSelected ? "cover-flow-item selected" : "cover-flow-item"}
            type="button"
            style={{ "--cover-offset": offset, "--album-listened-percentage": `${completionPercentage}%` }}
            onClick={() => handleAlbumSelect(album)}
            key={albumId}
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
              <span className="album-card-percentage-badge">{completionPercentage}%</span>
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