
import React, { useEffect, useState } from "react";
import { usePlayer } from "../context/PlayerContext.jsx";
import { getThemeTextColor } from "../utils/themeUtils.js";
import "../styles/home.css";
import "../styles/elements.css";

const DEFAULT_THEME_COLOR = "#1db954";
const THEME_COLOR_STORAGE_KEY = "physify-theme-color";

const featureExplanationPages = [
  {
    page: "Search",
    features: [
      {
        title: "Search Spotify",
        description:
          "Use the Search page to look for albums, artists and tracks through Spotify. Open Search from the sidebar, enter a search term, and Physify will display matching Spotify results.",
      },
      {
        title: "Open results",
        description:
          "Select a search result to view more detail. Album results can be opened into an album page where track listings and listening progress are shown.",
      },
    ],
  },
  {
    page: "Library",
    features: [
      {
        title: "Load Full Library",
        description:
          "Use Load Full Library on the Library page to retrieve saved Spotify albums. Once loaded, albums are shown with artwork, artist details and listening progress.",
      },
      {
        title: "Library views",
        description:
          "Use the Grid, GenreFlow and CoverFlow tabs at the top of the Library album area to change how saved albums are displayed.",
      },
      {
        title: "Genre sync and filters",
        description:
          "Genre syncing adds genre information to saved albums. Library filters can then narrow albums by genre, artist, listening status and synced status.",
      },
      {
        title: "Album heatmap",
        description:
          "Open an album from the Library, then use the heatmap option on the album page to view listening activity across the track list.",
      },
    ],
  },
  {
    page: "Following",
    features: [
      {
        title: "Artist overview",
        description:
          "Use the Following page to view artist-related information connected to the user's Spotify activity and music library.",
      },
      {
        title: "Artist navigation",
        description:
          "Artist cards and related controls help users move from a general artist overview toward more detailed artist information.",
      },
    ],
  },
  {
    page: "Stats",
    features: [
      {
        title: "Listening totals",
        description:
          "Use the Stats page to view overall listening-time totals based on listening data collected by Physify.",
      },
      {
        title: "Breakdown views",
        description:
          "Stats breakdowns show how listening time is distributed across artists, albums and tracks using clear totals and visual summaries.",
      },
    ],
  },
  {
    page: "Progression",
    features: [
      {
        title: "XP and levels",
        description:
          "Use the Progression page to view level, XP and progression information calculated from listening activity.",
      },
      {
        title: "Discography progress",
        description:
          "Sync Discography on the Progression page retrieves an artist's wider discography and compares it with local listening data to show completion progress.",
      },
    ],
  },
  {
    page: "Simplified Mode",
    features: [
      {
        title: "Reduced interface",
        description:
          "Simplified Mode provides a reduced interface for users who want fewer on-screen distractions while still keeping core Physify controls available.",
      },
      {
        title: "How to open it",
        description:
          "Select the Simplified Mode button in the sidebar to open the reduced interface. Use the return control to go back to the previous page.",
      },
    ],
  },
];

function Home({ isSpotifyOnboardingComplete = false }) {
  const { isSpotifyConnected, connectSpotify, disconnectSpotify, activeDevice, isPlaying } = usePlayer();

  const [spotifyProfile, setSpotifyProfile] = useState(null);
  const [spotifyDevices, setSpotifyDevices] = useState([]);
  const [connectionLoading, setConnectionLoading] = useState(false);
  const [connectionError, setConnectionError] = useState("");
  const [hasOpenedSpotifyThisSession, setHasOpenedSpotifyThisSession] = useState(false);
  const [showSpotifyPlayPauseStep, setShowSpotifyPlayPauseStep] = useState(false);
  const [expandedFeaturePage, setExpandedFeaturePage] = useState(null);
  const [expandedFeatureToggle, setExpandedFeatureToggle] = useState(null);
  const [themeColor, setThemeColor] = useState(() => {
    return window.localStorage.getItem(THEME_COLOR_STORAGE_KEY) || DEFAULT_THEME_COLOR;
  });

  const spotifyConnected = Boolean(spotifyProfile) || isSpotifyConnected;
  const connectedDevice = spotifyDevices.find((device) => device.is_active) || spotifyDevices[0] || activeDevice;

  function handleConnectSpotify() {
    window.open(
      "http://127.0.0.1:5050/api/spotify/login",
      "spotify-login",
      "width=500,height=700"
    );
  }

  async function refreshSpotifyConnection() {
    setConnectionLoading(true);
    setConnectionError("");

    try {
      const statusResponse = await fetch("http://127.0.0.1:5050/api/spotify/status", {
        cache: "no-store"
      });

      if (statusResponse.ok) {
        const statusData = await statusResponse.json();

        if (!statusData.connected) {
          setSpotifyProfile(null);
          setSpotifyDevices([]);
          disconnectSpotify();
          return;
        }
      }

      const profileResponse = await fetch("http://127.0.0.1:5050/api/spotify/me", {
        cache: "no-store"
      });

      if (!profileResponse.ok) {
        setSpotifyProfile(null);
        setSpotifyDevices([]);
        disconnectSpotify();
        return;
      }

      const profileData = await profileResponse.json();
      setSpotifyProfile(profileData);
      connectSpotify();

      const devicesResponse = await fetch("http://127.0.0.1:5050/api/spotify/devices", {
        cache: "no-store"
      });

      if (devicesResponse.ok) {
        const devicesData = await devicesResponse.json();
        setSpotifyDevices(devicesData.devices || []);
      }
    } catch (err) {
      setConnectionError(err.message);
      setSpotifyProfile(null);
      setSpotifyDevices([]);
      disconnectSpotify();
    } finally {
      setConnectionLoading(false);
    }
  }

  useEffect(() => {
    function handleSpotifyMessage(event) {
      if (event.data?.type === "SPOTIFY_CONNECTED") {
        refreshSpotifyConnection();
      }
    }

    window.addEventListener("message", handleSpotifyMessage);

    return () => {
      window.removeEventListener("message", handleSpotifyMessage);
    };
  }, []);

  useEffect(() => {
    refreshSpotifyConnection();

    function handleWindowFocus() {
      refreshSpotifyConnection();
    }

    function handleVisibilityChange() {
      if (!document.hidden) {
        refreshSpotifyConnection();
      }
    }

    window.addEventListener("focus", handleWindowFocus);
    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      window.removeEventListener("focus", handleWindowFocus);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  useEffect(() => {
    const themeTextColor = getThemeTextColor(themeColor);

    document.documentElement.style.setProperty("--theme-color", themeColor);
    document.documentElement.style.setProperty("--theme-text-color", themeTextColor);
    window.localStorage.setItem(THEME_COLOR_STORAGE_KEY, themeColor);
  }, [themeColor]);

  async function handleDisconnectSpotify() {
    try {
      await fetch("http://127.0.0.1:5050/api/spotify/disconnect", {
        method: "POST"
      });
    } catch (err) {
      setConnectionError(err.message);
    }

    setSpotifyProfile(null);
    setSpotifyDevices([]);
    disconnectSpotify();
  }

  function handleOpenSpotify() {
    const spotifyWebPlayerUrl = "https://open.spotify.com/";

    setHasOpenedSpotifyThisSession(true);
    setShowSpotifyPlayPauseStep(true);

    if (window.electronAPI?.openExternal) {
      window.electronAPI.openExternal(spotifyWebPlayerUrl);
      return;
    }

    window.open(spotifyWebPlayerUrl, "_blank", "noopener,noreferrer");
  }

  function handleSpotifyPlayPauseContinue() {
    setShowSpotifyPlayPauseStep(false);
    window.dispatchEvent(new Event("physify:spotify-onboarding-complete"));
  }

  function handleFeatureCardSelect(pageName) {
    setExpandedFeaturePage((currentPage) => {
      const nextPage = currentPage === pageName ? null : pageName;
      setExpandedFeatureToggle(null);
      return nextPage;
    });
  }

  function handleFeatureToggleSelect(toggleTitle) {
    setExpandedFeatureToggle((currentToggle) => (currentToggle === toggleTitle ? null : toggleTitle));
  }

  function handleThemeColorChange(event) {
    setThemeColor(event.target.value);
  }

  function handleThemeColorReset() {
    setThemeColor(DEFAULT_THEME_COLOR);
  }

  return (
    <main className="home-page">
      <section className="home-hero">
        <div className="home-hero-content">
          <p className="eyebrow-text">Spotify companion dashboard</p>
          <h1>Physify</h1>

          {!isSpotifyOnboardingComplete ? (
            <>
              {showSpotifyPlayPauseStep ? (
                <div className="home-actions home-actions-centered">
                  <p className="home-tagline">
                    On Spotify press "Play" then "Pause" on any song. Once done press "Continue".
                  </p>
                  <button className="primary-button" type="button" onClick={handleSpotifyPlayPauseContinue}>
                    Continue
                  </button>
                </div>
              ) : !spotifyConnected ? (
                <div className="home-actions home-actions-centered">
                  <button
                    className="primary-button"
                    type="button"
                    onClick={handleConnectSpotify}
                    disabled={connectionLoading}
                  >
                    {connectionLoading ? "Checking Spotify..." : "Connect to Spotify"}
                  </button>
                </div>
              ) : (
                <div className="home-actions home-actions-centered">
                  <button className="primary-button" type="button" onClick={handleOpenSpotify}>
                    Open Spotify
                  </button>
                </div>
              )}

              {connectionError && <p className="home-connection-error">{connectionError}</p>}
            </>
          ) : (
            <>
              <section
                className={`home-feature-grid${expandedFeaturePage ? " has-expanded-card" : ""}`}
                aria-label="Physify feature explanations"
              >
                {featureExplanationPages.map((featurePage) => {
                  const isExpanded = expandedFeaturePage === featurePage.page;
                  const isHidden = expandedFeaturePage && !isExpanded;

                  return (
                    <article
                      className={`home-feature-card${isExpanded ? " expanded" : ""}${isHidden ? " hidden" : ""}`}
                      data-expanded={isExpanded}
                      key={featurePage.page}
                    >
                      {!isExpanded && (
                        <button
                          className="home-feature-card-button"
                          type="button"
                          aria-expanded={isExpanded}
                          onClick={() => handleFeatureCardSelect(featurePage.page)}
                        >
                          <span className="home-feature-card-title">{featurePage.page}</span>
                        </button>
                      )}

                      {isExpanded && (
                        <div className="home-feature-card-expanded-content">
                          <div className="home-feature-card-expanded-header">
                            <h2>{featurePage.page}</h2>
                            <button
                              className="home-feature-card-close"
                              type="button"
                              aria-label={`Close ${featurePage.page} feature explanation`}
                              onClick={() => handleFeatureCardSelect(featurePage.page)}
                            >
                              ×
                            </button>
                          </div>

                          <div className="home-feature-toggle-list">
                            {featurePage.features.map((feature) => {
                              const isToggleOpen = expandedFeatureToggle === feature.title;

                              return (
                                <div className="home-feature-toggle" key={feature.title}>
                                  <button
                                    className="home-feature-toggle-button"
                                    type="button"
                                    aria-expanded={isToggleOpen}
                                    onClick={() => handleFeatureToggleSelect(feature.title)}
                                  >
                                    {feature.title}
                                  </button>
                                  {isToggleOpen && (
                                    <p className="home-feature-toggle-description">{feature.description}</p>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </article>
                  );
                })}
              </section>

              <div className="home-actions">
                <button className="primary-button" type="button" onClick={handleOpenSpotify}>
                  Open Spotify
                </button>

                <button
                  className="secondary-button"
                  type="button"
                  onClick={spotifyConnected ? handleDisconnectSpotify : handleConnectSpotify}
                  disabled={connectionLoading}
                >
                  {connectionLoading ? "Checking Spotify..." : spotifyConnected ? "Disconnect?" : "Connect to Spotify"}
                </button>
              </div>

              <div className="home-connection-summary">
                <p>
                  Status: <strong>{spotifyConnected ? "Connected" : "Not connected"}</strong>
                </p>
                {spotifyProfile && (
                  <p>
                    Account: <strong>{spotifyProfile.display_name || spotifyProfile.email || "Spotify user"}</strong>
                  </p>
                )}
                <p>
                  Device: <strong>{connectedDevice?.name || "No active Spotify device"}</strong>
                </p>
                {connectedDevice?.type && (
                  <p>
                    Device type: <strong>{connectedDevice.type}</strong>
                  </p>
                )}
                <p>
                  Playback: <strong>{isPlaying ? "Playing" : "Paused"}</strong>
                </p>
                {hasOpenedSpotifyThisSession && <p>Spotify has been opened from Physify this session.</p>}
                {connectionLoading && <p>Checking Spotify connection...</p>}
                {connectionError && <p className="home-connection-error">{connectionError}</p>}
              </div>

              <div className="home-app-styling-panel">
                <label className="home-app-styling-control">
                  <span>App Styling</span>
                  <input
                    aria-label="Choose app theme colour"
                    className="home-app-styling-colour-input"
                    type="color"
                    value={themeColor}
                    onChange={handleThemeColorChange}
                  />
                </label>

                {themeColor.toLowerCase() !== DEFAULT_THEME_COLOR && (
                  <button className="home-app-styling-reset" type="button" onClick={handleThemeColorReset}>
                    Reset to default
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </main>
  );
}

export default Home;
