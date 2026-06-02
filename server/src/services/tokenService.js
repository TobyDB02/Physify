let accessToken = null;
let refreshToken = null;
let tokenExpiresAt = null;

function saveTokens(tokenData) {
    accessToken = tokenData.access_token;
    refreshToken = tokenData.refresh_token || refreshToken;
    tokenExpiresAt = Date.now() + tokenData.expires_in * 1000;
}

function hasAccessToken() {
    return Boolean(accessToken);
}

function isTokenExpired() {
    if (!tokenExpiresAt) return true;

    return Date.now() >= tokenExpiresAt - 60 * 1000;
}

async function refreshAccessToken() {
    if (!refreshToken) {
        throw new Error("No Spotify refresh token available");
    }

    const response = await fetch("https://accounts.spotify.com/api/token", {
        method: "POST",
        headers: {
            "Content-Type": "application/x-www-form-urlencoded"
        },
        body: new URLSearchParams({
            grant_type: "refresh_token",
            refresh_token: refreshToken,
            client_id: process.env.SPOTIFY_CLIENT_ID
        })
    });

    const tokenData = await response.json();

    if (!response.ok) {
        throw new Error(tokenData.error_description || "Failed to refresh Spotify token");
    }

    saveTokens(tokenData);

    return accessToken;
}

async function getValidAccessToken() {
    if (!accessToken) {
        throw new Error("Spotify is not connected yet");
    }

    if (isTokenExpired()) {
        return refreshAccessToken();
    }

    return accessToken;
}

function clearTokens() {
    accessToken = null;
    refreshToken = null;
    tokenExpiresAt = null;
}

module.exports = {
    saveTokens,
    hasAccessToken,
    getValidAccessToken,
    clearTokens
};