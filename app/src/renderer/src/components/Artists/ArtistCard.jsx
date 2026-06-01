

import "../../styles/artists.css";

function ArtistCard({ artist, onFollow, onUnfollow }) {
  if (!artist) return null;

  function handleFollowToggle() {
    if (artist.followed) {
      onUnfollow?.(artist.id);
      return;
    }

    onFollow?.(artist.id);
  }

  return (
    <article className="artist-card">
      <div className="artist-card-artwork" aria-hidden="true">
        Artist
      </div>

      <div className="artist-card-content">
        <div className="artist-card-header">
          <h3>{artist.name}</h3>
          <span className={artist.followed ? "artist-status followed" : "artist-status"}>
            {artist.followed ? "Followed" : "Not followed"}
          </span>
        </div>

        <p>Genres: {artist.genres.join(", ")}</p>
        <p>Discography listened: {artist.discographyCompletion}%</p>

        <button
          className={artist.followed ? "secondary-button" : "primary-button"}
          type="button"
          onClick={handleFollowToggle}
        >
          {artist.followed ? "Unfollow" : "Follow Artist"}
        </button>
      </div>
    </article>
  );
}

export default ArtistCard;