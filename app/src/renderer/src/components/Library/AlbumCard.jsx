import { useNavigate } from "react-router-dom";
import { useLibrary } from "../../context/LibraryContext.jsx";
import "../../styles/library.css";

function normaliseGenreKey(value = "") {
  return String(value).toLowerCase().replace(/[^a-z]/g, "");
}

function findGenreLabel(genreTree = {}, targetGenreKey = "") {
  const normalisedTargetGenreKey = normaliseGenreKey(targetGenreKey);

  for (const [genreKey, genreNode] of Object.entries(genreTree || {})) {
    if (normaliseGenreKey(genreKey) === normalisedTargetGenreKey) {
      return genreNode?.name || genreKey;
    }

    const childLabel = findGenreLabel(genreNode?.children || {}, normalisedTargetGenreKey);

    if (childLabel) {
      return childLabel;
    }
  }

  return null;
}

function formatGenreFallback(genreKey = "") {
  if (!genreKey || genreKey === "Unknown") return "Unknown";

  return String(genreKey)
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replace(/^./, (letter) => letter.toUpperCase());
}

function AlbumCard({
  album,
  showAlbumName = true,
  showArtistName = true,
  onSelect
}) {
  const navigate = useNavigate();
  const { genreTree = {} } = useLibrary();

  if (!album) return null;

  const albumGenres = Array.isArray(album.genres) && album.genres.length > 0
    ? album.genres.map(normaliseGenreKey).filter(Boolean)
    : [album.genre].map(normaliseGenreKey).filter(Boolean);
  const displayedGenreKey = albumGenres[0] || "Unknown";
  const displayedGenre = findGenreLabel(genreTree, displayedGenreKey) || formatGenreFallback(displayedGenreKey);

  function handleSelect() {
    if (onSelect) {
      onSelect(album);
      return;
    }

    navigate(`/albums/${album.id}`);
  }

  return (
    <article
      className={album.listened ? "album-card" : "album-card unlistened"}
      onClick={handleSelect}
      role="button"
      tabIndex={0}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleSelect();
        }
      }}
    >
      <button className="album-card-button" type="button">
        <div className="album-card-cover">
          {album.coverImage ? (
            <img src={album.coverImage} alt={`${album.title} cover`} />
          ) : (
            <span>Cover</span>
          )}
        </div>

        <div className="album-card-body">
          {showAlbumName && <h3>{album.title}</h3>}
          {showArtistName && <p>{album.artistName}</p>}
          <p className="album-card-meta">
            {displayedGenre} · {album.completionPercentage}% listened
          </p>
        </div>
      </button>
    </article>
  );
}

export default AlbumCard;
