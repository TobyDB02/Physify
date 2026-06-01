function SearchBar({ value, onChange, placeholder = "Search Spotify" }) {
    return (
        <div className="search-bar">
            <input
                type="search"
                value={value}
                onChange={(event) => onChange(event.target.value)}
                placeholder={placeholder}
                aria-label="Search"
            />
        </div>
    );
}

export default SearchBar;