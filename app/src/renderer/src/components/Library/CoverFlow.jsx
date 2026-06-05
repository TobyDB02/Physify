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
  const dragStateRef = useRef({
    isDragging: false,
    hasDragged: false,
    startX: 0,
    startScrollLeft: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
    momentumFrame: null
  });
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

  function stopMomentum() {
    const dragState = dragStateRef.current;

    if (dragState.momentumFrame) {
      window.cancelAnimationFrame(dragState.momentumFrame);
      dragState.momentumFrame = null;
    }

    flowRef.current?.classList.remove("dragging");
  }

  function startMomentum(initialVelocity) {
    const flowElement = flowRef.current;

    if (!flowElement || Math.abs(initialVelocity) < 0.08) {
      flowElement?.classList.remove("dragging");
      return;
    }

    const dragState = dragStateRef.current;
    let velocity = initialVelocity * 24;
    let lastFrameTime = performance.now();
    let settledFrameCount = 0;

    flowElement.classList.add("dragging");

    function step(currentFrameTime) {
      const currentFlowElement = flowRef.current;

      if (!currentFlowElement) {
        dragState.momentumFrame = null;
        return;
      }

      const frameDelta = Math.min(Math.max(currentFrameTime - lastFrameTime, 12), 32) / 16.67;
      lastFrameTime = currentFrameTime;

      currentFlowElement.scrollLeft -= velocity * frameDelta;
      velocity *= Math.pow(0.965, frameDelta);

      if (Math.abs(velocity) < 0.08) {
        settledFrameCount += 1;
      } else {
        settledFrameCount = 0;
      }

      if (settledFrameCount >= 8) {
        currentFlowElement.classList.remove("dragging");
        dragState.momentumFrame = null;
        return;
      }

      dragState.momentumFrame = window.requestAnimationFrame(step);
    }

    dragState.momentumFrame = window.requestAnimationFrame(step);
  }

  function handlePointerDown(event) {
    if (event.button !== undefined && event.button !== 0) {
      return;
    }

    const flowElement = flowRef.current;

    if (!flowElement) {
      return;
    }

    stopMomentum();

    dragStateRef.current = {
      isDragging: true,
      hasDragged: false,
      startX: event.clientX,
      startScrollLeft: flowElement.scrollLeft,
      lastX: event.clientX,
      lastTime: performance.now(),
      velocity: 0,
      momentumFrame: null
    };

    flowElement.setPointerCapture?.(event.pointerId);
    flowElement.classList.add("dragging");
  }

  function handlePointerMove(event) {
    const dragState = dragStateRef.current;
    const flowElement = flowRef.current;

    if (!dragState.isDragging || !flowElement) {
      return;
    }

    const deltaX = event.clientX - dragState.startX;
    const nextScrollLeft = dragState.startScrollLeft - deltaX;
    const currentTime = performance.now();
    const elapsedTime = Math.max(currentTime - dragState.lastTime, 1);
    const movedSinceLastFrame = event.clientX - dragState.lastX;

    if (Math.abs(deltaX) > 4) {
      dragState.hasDragged = true;
    }

    dragState.velocity = movedSinceLastFrame / elapsedTime;
    dragState.lastX = event.clientX;
    dragState.lastTime = currentTime;

    flowElement.scrollLeft = nextScrollLeft;
  }

  function handlePointerUp(event) {
    const dragState = dragStateRef.current;
    const flowElement = flowRef.current;

    if (!dragState.isDragging) {
      return;
    }

    dragState.isDragging = false;
    flowElement?.releasePointerCapture?.(event.pointerId);

    if (dragState.hasDragged) {
      startMomentum(dragState.velocity);
      return;
    }

    flowElement?.classList.remove("dragging");
  }

  function handlePointerLeave(event) {
    if (!dragStateRef.current.isDragging) {
      return;
    }

    handlePointerUp(event);
  }

  function handleAlbumSelect(album) {
    if (dragStateRef.current.hasDragged) {
      dragStateRef.current.hasDragged = false;
      return;
    }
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
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      onPointerLeave={handlePointerLeave}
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