const crypto = require("crypto");
const express = require("express");
const router = express.Router();
const { saveTokens, getValidAccessToken, clearTokens } = require("../services/tokenService");
const {
  getCurrentPlayback,
  getAvailableDevices,
  getCurrentlyPlayingTrack,
  startPlayback,
  pausePlayback,
  skipToNextTrack,
  skipToPreviousTrack
} = require("../services/spotifyApiService");

let storedState = null;
let storedCodeVerifier = null;

function generateRandomString(length) {
  return crypto.randomBytes(length).toString("hex").slice(0, length);
}

function base64UrlEncode(buffer) {
  return buffer
    .toString("base64")
    .replace(/=/g, "")
    .replace(/\+/g, "-")
    .replace(/\//g, "_");
}

function generateCodeChallenge(codeVerifier) {
  return base64UrlEncode(crypto.createHash("sha256").update(codeVerifier).digest());
}

router.get("/login", (req, res) => {
  const clientId = process.env.SPOTIFY_CLIENT_ID;
  const redirectUri = process.env.SPOTIFY_REDIRECT_URI;

  if (!clientId || !redirectUri) {
    return res.status(500).json({
      error: "Missing Spotify environment variables"
    });
  }

  const state = generateRandomString(16);
  const codeVerifier = generateRandomString(64);
  const codeChallenge = generateCodeChallenge(codeVerifier);

  storedState = state;
  storedCodeVerifier = codeVerifier;

  const scopes = [
    "user-read-private",
    "user-read-email",
    "user-library-read",
    "user-read-playback-state",
    "user-read-currently-playing",
    "user-read-recently-played",
    "user-modify-playback-state",
    "streaming"
  ];

  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    scope: scopes.join(" "),
    redirect_uri: redirectUri,
    state,
    code_challenge_method: "S256",
    code_challenge: codeChallenge
  });

  return res.redirect(`https://accounts.spotify.com/authorize?${params.toString()}`);
});

router.get("/callback", async (req, res) => {
  const { code, state, error } = req.query;

  if (error) {
    return res.status(400).json({ error });
  }

  if (!code) {
    return res.status(400).json({
      error: "Missing Spotify authorization code"
    });
  }

  if (!state || state !== storedState) {
    return res.status(400).json({
      error: "Spotify state mismatch"
    });
  }

  try {
    const tokenResponse = await fetch("https://accounts.spotify.com/api/token", {
      method: "POST",
      headers: {
        "Content-Type": "application/x-www-form-urlencoded"
      },
      body: new URLSearchParams({
        grant_type: "authorization_code",
        code,
        redirect_uri: process.env.SPOTIFY_REDIRECT_URI,
        client_id: process.env.SPOTIFY_CLIENT_ID,
        code_verifier: storedCodeVerifier
      })
    });

    const tokenData = await tokenResponse.json();

    if (!tokenResponse.ok) {
      return res.status(400).json({
        error: "Failed to get Spotify access token",
        details: tokenData
      });
    }
    saveTokens(tokenData);
    storedState = null;
    storedCodeVerifier = null;
    return res.send(`
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="UTF-8" />
          <title>Spotify Connected</title>
        </head>
        <body style="font-family: system-ui, sans-serif; background: #121212; color: #fff; display: grid; place-items: center; min-height: 100vh; margin: 0;">
          <main style="text-align: center; max-width: 420px; padding: 24px;">
            <h1>Spotify connected</h1>
            <p>You can return to Physify now.</p>
            <p style="color: #aaa; font-size: 0.95rem;">If this window does not close automatically, you can close it manually.</p>
          </main>

          <script>
            if (window.opener) {
              window.opener.postMessage({ type: "SPOTIFY_CONNECTED" }, "*");
            }

            setTimeout(() => {
              window.close();
            }, 1200);
          </script>
        </body>
      </html>
    `);
  } catch (err) {
    return res.status(500).json({
      error: "Spotify token request failed",
      details: err.message
    });
  }
});

router.get("/status", async (req, res) => {
  try {
    const accessToken = await getValidAccessToken();

    return res.json({
      connected: Boolean(accessToken)
    });
  } catch (err) {
    return res.json({
      connected: false,
      details: err.message
    });
  }
});

router.get("/me", async (req, res) => {
  try {
    const accessToken = await getValidAccessToken();

    const spotifyResponse = await fetch("https://api.spotify.com/v1/me", {
      headers: {
        Authorization: `Bearer ${accessToken}`
      }
    });

    const spotifyData = await spotifyResponse.json();

    if (!spotifyResponse.ok) {
      return res.status(spotifyResponse.status).json({
        error: "Failed to fetch Spotify profile",
        details: spotifyData
      });
    }

    return res.json(spotifyData);
  } catch (err) {
    return res.status(500).json({
      error: "Spotify profile request failed",
      details: err.message
    });
  }
});

router.get("/playback", async (req, res) => {
  try {
    const playback = await getCurrentPlayback();
    return res.json(playback);
  } catch (err) {
    return res.status(500).json({
      error: "Failed to fetch Spotify playback",
      details: err.message
    });
  }
});

router.get("/devices", async (req, res) => {
  try {
    const devices = await getAvailableDevices();
    return res.json(devices);
  } catch (err) {
    return res.status(500).json({
      error: "Failed to fetch Spotify devices",
      details: err.message
    });
  }
});

router.get("/current-track", async (req, res) => {
  try {
    const currentTrack = await getCurrentlyPlayingTrack();
    return res.json(currentTrack);
  } catch (err) {
    return res.status(500).json({
      error: "Failed to fetch current Spotify track",
      details: err.message
    });
  }
});

router.post("/play", async (req, res) => {
  const { uri, uris, contextUri, deviceId } = req.body;

  try {
    await startPlayback({ uri, uris, contextUri, deviceId });

    return res.json({
      message: "Spotify playback started"
    });
  } catch (err) {
    return res.status(500).json({
      error: "Failed to start Spotify playback",
      details: err.message
    });
  }
});

router.post("/pause", async (req, res) => {
  const { deviceId } = req.body;

  try {
    await pausePlayback(deviceId);

    return res.json({
      message: "Spotify playback paused"
    });
  } catch (err) {
    return res.status(500).json({
      error: "Failed to pause Spotify playback",
      details: err.message
    });
  }
});

router.post("/next", async (req, res) => {
  const { deviceId } = req.body;

  try {
    await skipToNextTrack(deviceId);

    return res.json({
      message: "Skipped to next Spotify track"
    });
  } catch (err) {
    return res.status(500).json({
      error: "Failed to skip to next Spotify track",
      details: err.message
    });
  }
});

router.post("/previous", async (req, res) => {
  const { deviceId } = req.body;

  try {
    await skipToPreviousTrack(deviceId);

    return res.json({
      message: "Skipped to previous Spotify track"
    });
  } catch (err) {
    return res.status(500).json({
      error: "Failed to skip to previous Spotify track",
      details: err.message
    });
  }
});

router.post("/disconnect", (req, res) => {
  clearTokens();

  return res.json({
    message: "Spotify disconnected successfully"
  });
});

module.exports = router;