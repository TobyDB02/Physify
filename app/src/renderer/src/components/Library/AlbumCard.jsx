import { useNavigate } from "react-router-dom";
import "../../styles/library.css";

function AlbumCard({
  album,
  showAlbumName = true,
  showArtistName = true,
  onSelect
}) {
  const navigate = useNavigate();

  if (!album) return null;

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
            {album.genre} · {album.completionPercentage}% listened
          </p>
        </div>
      </button>
    </article>
  );
}

export default AlbumCard;
