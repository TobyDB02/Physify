import "../../styles/artists.css";

function ArtistCard({ artist, onFollow, onUnfollow }) {
  const artistImageUrl = artist?.imageUrl || artist?.artistImageUrl || artist?.images?.[0]?.url || "";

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
      <div
        className={`artist-card-artwork${artistImageUrl ? " artist-card-artwork--has-image" : ""}`}
        style={artistImageUrl ? { backgroundImage: `url(${artistImageUrl})` } : undefined}
        aria-hidden="true"
      >
        {!artistImageUrl && "Artist"}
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

        <div className="artist-card-actions">
          <button
            className={artist.followed ? "secondary-button" : "primary-button"}
            type="button"
            onClick={handleFollowToggle}
          >
            {artist.followed ? "Unfollow" : "Follow Artist"}
          </button>
        </div>
      </div>
    </article>
  );
}

export default ArtistCard;