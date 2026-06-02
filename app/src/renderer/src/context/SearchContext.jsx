import { createContext, useContext, useMemo, useState } from "react";

const SearchContext = createContext(null);

const emptySearchResults = {
  albums: [],
  artists: [],
  songs: []
};

export function SearchProvider({ children }) {
  const [query, setQuery] = useState("");
  const [searchResults, setSearchResults] = useState(emptySearchResults);
  const [searchError, setSearchError] = useState("");
  const [searchLoading, setSearchLoading] = useState(false);
  const [lastSearchQuery, setLastSearchQuery] = useState("");
  const [lastSearchAt, setLastSearchAt] = useState(null);

  function clearSearch() {
    setQuery("");
    setSearchResults(emptySearchResults);
    setSearchError("");
    setSearchLoading(false);
    setLastSearchQuery("");
    setLastSearchAt(null);
  }

  function saveSearchResults(nextQuery, nextResults) {
    setSearchResults({
      albums: nextResults?.albums || [],
      artists: nextResults?.artists || [],
      songs: nextResults?.tracks || nextResults?.songs || []
    });
    setLastSearchQuery(nextQuery);
    setLastSearchAt(Date.now());
  }

  const value = useMemo(() => ({
    query,
    setQuery,
    searchResults,
    setSearchResults,
    searchError,
    setSearchError,
    searchLoading,
    setSearchLoading,
    lastSearchQuery,
    setLastSearchQuery,
    lastSearchAt,
    setLastSearchAt,
    clearSearch,
    saveSearchResults
  }), [
    query,
    searchResults,
    searchError,
    searchLoading,
    lastSearchQuery,
    lastSearchAt
  ]);

  return (
    <SearchContext.Provider value={value}>
      {children}
    </SearchContext.Provider>
  );
}

export function useSearch() {
  const context = useContext(SearchContext);

  if (!context) {
    throw new Error("useSearch must be used within a SearchProvider");
  }

  return context;
}
