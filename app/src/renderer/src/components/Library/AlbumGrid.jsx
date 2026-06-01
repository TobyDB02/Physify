import AlbumCard from "./AlbumCard";
import "../../styles/library.css";

function AlbumGrid({
  albums = [],
  albumsPerRow = 4,
  showAlbumNames = true,
  showArtistNames = true,
  onAlbumSelect
}) {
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
      {albums.map((album) => (
        <AlbumCard
          album={album}
          showAlbumName={showAlbumNames}
          showArtistName={showArtistNames}
          onSelect={onAlbumSelect}
          key={album.id}
        />
      ))}
    </div>
  );
}

export default AlbumGrid;
