import "../../styles/library.css";

function CoverFlow({ albums = [], selectedAlbumId = null, onAlbumSelect }) {
  if (albums.length === 0) {
    return (
      <section className="cover-flow-empty">
        <p>No albums available for cover flow.</p>
      </section>
    );
  }

  return (
    <section className="cover-flow" aria-label="Album cover flow">
      {albums.map((album, index) => {
        const isSelected = selectedAlbumId === album.id;
        const centreIndex = Math.floor(albums.length / 2);
        const offset = index - centreIndex;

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
                <img src={album.coverImage} alt={`${album.title} cover`} />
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
    </section>
  );
}

export default CoverFlow;